import {
  type AccessTier,
  type ActivityProgressRecord,
  type ActivityProgressStatus,
  type AgeStageKey,
  CURRICULUM_CATALOG,
  canAccessTier,
  getActivity,
  getProgram,
  getUnit,
  type ProgramBlueprint,
  type ProgramPatch,
  type ResolvedPlanUnit,
  resolveChildPlan,
  stripResolvedPlanUnitForAccessTier,
} from "@mindkid/curriculum";
import {
  CHILD_STATUS,
  type ChildActivityProgressEntity,
  type ChildProfileEntity,
  type ChildProgramPlanEntity,
  type UserProgramEntity,
} from "@mindkid/db";
import { TierLockedError } from "@mindkid/errors/billing";
import { NoActiveChildError } from "@mindkid/errors/child";
import { NotFoundError, ValidationError } from "@mindkid/errors/common";
import type { H3Event } from "h3";
import { getActiveChildUuid } from "#server/utils/auth-runtime";
import {
  parseUserProgramPatch,
  resolveAccessTierFromEntitlements,
  toChildSummaryDto,
} from "#server/utils/curriculum-v2-helpers";
import { resolveUserActiveEntitlements } from "#server/utils/entitlements-runtime";
import { useRepositories } from "#server/utils/repositories";
import type {
  ActivityProgressItemDto,
  AssignChildProgramPlanResponse,
  AssignedProgramPlanDto,
  ChildProgramPlanOverviewResponse,
  ChildTodayPlayResponse,
  RecordChildProgressResponse,
  ScorelessProgressSummaryDto,
  TodayPlayUnitDto,
  UnitProgressItemDto,
} from "#shared/types/curriculum-v2";

export interface AssertActiveChildParams {
  readonly event: H3Event;
  readonly userId: number;
  readonly childUuid: string;
  readonly requireActiveCookieMatch: boolean;
}

export interface GetChildProgramPlanOverviewParams {
  readonly userId: number;
  readonly childUuid: string;
}

export interface AssignChildStaticProgramPlanParams {
  readonly event: H3Event;
  readonly userId: number;
  readonly childUuid: string;
  readonly programKey: string;
}

export interface AssignChildUserProgramPlanParams {
  readonly event: H3Event;
  readonly userId: number;
  readonly childUuid: string;
  readonly userProgramUuid: string;
}

export interface ActiveChildPlanContext {
  readonly plan: ChildProgramPlanEntity;
  readonly blueprint: ProgramBlueprint;
  readonly patch: ProgramPatch | null;
  readonly userProgram: UserProgramEntity | null;
}

export interface GetChildTodayPlayParams {
  readonly event: H3Event;
  readonly userId: number;
  readonly childUuid: string;
  readonly todayLimit?: number;
}

export interface RecordChildActivityProgressParams {
  readonly event: H3Event;
  readonly userId: number;
  readonly childUuid: string;
  readonly unitKey: string;
  readonly activityKey: string;
  readonly status: Exclude<ActivityProgressStatus, "not_started">;
}

export async function resolveActiveChildPlanContext(
  childId: number
): Promise<ActiveChildPlanContext | null> {
  const repos = useRepositories();
  const activePlan = await repos.curriculumV2.findActivePlanForChild(childId);
  if (!activePlan) {
    return null;
  }

  if (activePlan.sourceType === "user_program") {
    if (activePlan.userProgramId === null) {
      return null;
    }
    const userProgram = await repos.curriculumV2.findUserProgramById(
      activePlan.userProgramId
    );
    if (!userProgram) {
      return null;
    }
    const blueprint = getProgram(userProgram.baseProgramKey);
    if (!blueprint) {
      return null;
    }
    return {
      plan: activePlan,
      blueprint,
      patch: parseUserProgramPatch(userProgram.patchJson),
      userProgram,
    };
  }

  const blueprint = activePlan.programKey
    ? getProgram(activePlan.programKey)
    : undefined;
  if (!blueprint) {
    return null;
  }

  return {
    plan: activePlan,
    blueprint,
    patch: null,
    userProgram: null,
  };
}

function toAssignedProgramPlanDto(
  plan: ChildProgramPlanEntity,
  blueprint: ProgramBlueprint,
  userProgram: UserProgramEntity | null
): AssignedProgramPlanDto {
  return {
    source_type: plan.sourceType,
    program_key: blueprint.key,
    user_program_uuid: userProgram ? userProgram.uuid : null,
    program_name_vi: userProgram ? userProgram.title : blueprint.name_vi,
    program_description_vi: blueprint.description_vi,
    cadence_summary_vi: blueprint.cadence_summary_vi,
    recommended_age_stages: [...blueprint.recommended_age_stages],
    assigned_at: plan.createdAt.toISOString(),
  };
}

function toProgressRecords(
  rows: readonly ChildActivityProgressEntity[]
): ActivityProgressRecord[] {
  return rows.map((row) => ({
    unit_key: row.unitKey,
    activity_key: row.activityKey,
    status: row.status,
    completed_count: row.completedCount,
    last_played_at: row.lastPlayedAt ? row.lastPlayedAt.toISOString() : null,
  }));
}

function buildLastPlayedMap(
  rows: readonly ChildActivityProgressEntity[]
): ReadonlyMap<string, string | null> {
  const map = new Map<string, string | null>();
  for (const row of rows) {
    map.set(
      `${row.unitKey}::${row.activityKey}`,
      row.lastPlayedAt ? row.lastPlayedAt.toISOString() : null
    );
  }
  return map;
}

function findLatestPlayedAt(
  rows: readonly ChildActivityProgressEntity[]
): string | null {
  let latestMs: number | null = null;
  for (const row of rows) {
    if (!row.lastPlayedAt) {
      continue;
    }
    const ms = row.lastPlayedAt.getTime();
    if (latestMs === null || ms > latestMs) {
      latestMs = ms;
    }
  }
  return latestMs === null ? null : new Date(latestMs).toISOString();
}

function toActivityProgressItemDtos(
  resolvedUnit: ResolvedPlanUnit,
  lastPlayedMap: ReadonlyMap<string, string | null>
): ActivityProgressItemDto[] {
  return resolvedUnit.activities.map((item) => ({
    activity_key: item.activity.key,
    title_vi: item.activity.title_vi,
    kind: item.activity.kind,
    phase: item.activity.phase,
    status: item.status,
    completed_count: item.completed_count,
    last_played_at:
      lastPlayedMap.get(`${resolvedUnit.unit.key}::${item.activity.key}`) ??
      null,
  }));
}

function computeProgressSummary(
  orderedUnits: readonly ResolvedPlanUnit[],
  rows: readonly ChildActivityProgressEntity[]
): ScorelessProgressSummaryDto {
  let completedUnitsCount = 0;
  let completedActivitiesCount = 0;
  let totalActivitiesCount = 0;

  for (const unitEntry of orderedUnits) {
    if (unitEntry.status === "completed") {
      completedUnitsCount += 1;
    }
    completedActivitiesCount += unitEntry.completed_activity_count;
    totalActivitiesCount += unitEntry.total_activity_count;
  }

  return {
    completed_units_count: completedUnitsCount,
    total_units_count: orderedUnits.length,
    completed_activities_count: completedActivitiesCount,
    total_activities_count: totalActivitiesCount,
    last_played_at: findLatestPlayedAt(rows),
  };
}

function resolveApproximateAgeStages(
  birthYear: number
): readonly AgeStageKey[] {
  const approxAge = new Date().getFullYear() - birthYear;
  if (approxAge <= 2) {
    return ["toddler-2-3"];
  }
  if (approxAge === 3) {
    return ["toddler-2-3", "mam-3-4"];
  }
  if (approxAge === 4) {
    return ["mam-3-4", "choi-4-5"];
  }
  if (approxAge === 5) {
    return ["choi-4-5", "pre-k-5-6"];
  }
  return ["pre-k-5-6"];
}

function buildAgeNoteIfOutsideRecommended(
  birthYear: number,
  blueprint: ProgramBlueprint
): string | null {
  const childStages = resolveApproximateAgeStages(birthYear);
  const matchesRecommended = childStages.some((stage) =>
    blueprint.recommended_age_stages.includes(stage)
  );
  if (matchesRecommended) {
    return null;
  }
  return "Khung này gợi ý cho độ tuổi khác với tuổi khai báo của bé, nhưng phụ huynh vẫn có thể chọn linh hoạt theo nhịp của con.";
}

export async function resolveUserAccessTier(
  userId: number
): Promise<AccessTier> {
  const activeKeys = await resolveUserActiveEntitlements(userId);
  return resolveAccessTierFromEntitlements(activeKeys);
}

export async function assertActiveChild(
  params: AssertActiveChildParams
): Promise<ChildProfileEntity> {
  const repos = useRepositories();
  const child = await repos.childProfiles.findByUuidForUser(
    params.childUuid,
    params.userId
  );
  if (!child) {
    throw new NotFoundError();
  }
  if (child.status !== CHILD_STATUS.ACTIVE) {
    throw new NoActiveChildError(
      "Hồ sơ trẻ không đang hoạt động. Vui lòng chọn hồ sơ khác."
    );
  }
  if (params.requireActiveCookieMatch) {
    const activeCookieUuid = getActiveChildUuid(params.event);
    if (activeCookieUuid !== child.uuid) {
      throw new NoActiveChildError(
        "Hồ sơ trẻ đang chọn không khớp. Vui lòng chọn lại hồ sơ bé."
      );
    }
  }
  return child;
}

export async function getChildProgramPlanOverview(
  params: GetChildProgramPlanOverviewParams
): Promise<ChildProgramPlanOverviewResponse> {
  const repos = useRepositories();
  const child = await repos.childProfiles.findByUuidForUser(
    params.childUuid,
    params.userId
  );
  if (!child) {
    throw new NotFoundError();
  }

  const planContext = await resolveActiveChildPlanContext(child.id);

  if (!planContext) {
    return {
      child: toChildSummaryDto(child),
      assigned_plan: null,
      available_programs: [...CURRICULUM_CATALOG.programs],
      progress_summary: {
        completed_units_count: 0,
        total_units_count: 0,
        completed_activities_count: 0,
        total_activities_count: 0,
        last_played_at: null,
      },
      units: [],
      balance: null,
    };
  }

  const progressRows = await repos.curriculumV2.listProgressForChild(child.id);
  const lastPlayedMap = buildLastPlayedMap(progressRows);
  const resolved = resolveChildPlan(
    planContext.blueprint,
    planContext.patch,
    toProgressRecords(progressRows)
  );

  const units: UnitProgressItemDto[] = resolved.ordered_units.map((entry) => ({
    unit_key: entry.unit.key,
    title_vi: entry.unit.title_vi,
    summary_vi: entry.unit.summary_vi,
    theme_key: entry.unit.theme_key,
    age_stage: entry.unit.age_stage,
    access_tier: entry.unit.access_tier,
    estimated_minutes: entry.unit.estimated_minutes,
    status: entry.status,
    completed_activity_count: entry.completed_activity_count,
    total_activity_count: entry.total_activity_count,
    adult_note: entry.adult_note,
    activities: toActivityProgressItemDtos(entry, lastPlayedMap),
  }));

  return {
    child: toChildSummaryDto(child),
    assigned_plan: toAssignedProgramPlanDto(
      planContext.plan,
      planContext.blueprint,
      planContext.userProgram
    ),
    available_programs: [...CURRICULUM_CATALOG.programs],
    progress_summary: computeProgressSummary(
      resolved.ordered_units,
      progressRows
    ),
    units,
    balance: resolved.balance,
  };
}

export async function assignChildStaticProgramPlan(
  params: AssignChildStaticProgramPlanParams
): Promise<AssignChildProgramPlanResponse> {
  const child = await assertActiveChild({
    event: params.event,
    userId: params.userId,
    childUuid: params.childUuid,
    requireActiveCookieMatch: false,
  });

  const blueprint = getProgram(params.programKey);
  if (!blueprint) {
    throw new NotFoundError();
  }

  const repos = useRepositories();
  const plan = await repos.curriculumV2.upsertStaticPlanForChild({
    childId: child.id,
    programKey: blueprint.key,
  });

  const progressRows = await repos.curriculumV2.listProgressForChild(child.id);
  const resolved = resolveChildPlan(
    blueprint,
    null,
    toProgressRecords(progressRows),
    { today_limit: 3 }
  );

  return {
    child_uuid: child.uuid,
    assigned_plan: toAssignedProgramPlanDto(plan, blueprint, null),
    age_note_vi: buildAgeNoteIfOutsideRecommended(child.birthYear, blueprint),
    today_units_count: resolved.today_units.length,
  };
}

export async function assignChildUserProgramPlan(
  params: AssignChildUserProgramPlanParams
): Promise<AssignChildProgramPlanResponse> {
  const child = await assertActiveChild({
    event: params.event,
    userId: params.userId,
    childUuid: params.childUuid,
    requireActiveCookieMatch: false,
  });

  const repos = useRepositories();
  const userProgram = await repos.curriculumV2.findUserProgramByUuidForUser(
    params.userProgramUuid,
    params.userId
  );
  if (!userProgram) {
    throw new NotFoundError();
  }

  const blueprint = getProgram(userProgram.baseProgramKey);
  if (!blueprint) {
    throw new NotFoundError();
  }

  const plan = await repos.curriculumV2.upsertUserProgramPlanForChild({
    childId: child.id,
    userProgramId: userProgram.id,
  });

  const patch = parseUserProgramPatch(userProgram.patchJson);
  const progressRows = await repos.curriculumV2.listProgressForChild(child.id);
  const resolved = resolveChildPlan(
    blueprint,
    patch,
    toProgressRecords(progressRows),
    { today_limit: 3 }
  );

  return {
    child_uuid: child.uuid,
    assigned_plan: toAssignedProgramPlanDto(plan, blueprint, userProgram),
    age_note_vi: buildAgeNoteIfOutsideRecommended(child.birthYear, blueprint),
    today_units_count: resolved.today_units.length,
  };
}

export async function getChildTodayPlay(
  params: GetChildTodayPlayParams
): Promise<ChildTodayPlayResponse> {
  const child = await assertActiveChild({
    event: params.event,
    userId: params.userId,
    childUuid: params.childUuid,
    requireActiveCookieMatch: true,
  });

  const userAccessTier = await resolveUserAccessTier(params.userId);
  const repos = useRepositories();
  const planContext = await resolveActiveChildPlanContext(child.id);

  if (!planContext) {
    return {
      child: toChildSummaryDto(child),
      has_assigned_plan: false,
      assigned_plan: null,
      user_access_tier: userAccessTier,
      today_units: [],
      all_completed: false,
      progress_summary: {
        completed_units_count: 0,
        total_units_count: 0,
        completed_activities_count: 0,
        total_activities_count: 0,
        last_played_at: null,
      },
    };
  }

  const progressRows = await repos.curriculumV2.listProgressForChild(child.id);
  const lastPlayedMap = buildLastPlayedMap(progressRows);
  const resolved = resolveChildPlan(
    planContext.blueprint,
    planContext.patch,
    toProgressRecords(progressRows),
    { today_limit: params.todayLimit ?? 3 }
  );

  const todayUnits: TodayPlayUnitDto[] = resolved.today_units.map((entry) => {
    const checked = stripResolvedPlanUnitForAccessTier(entry, userAccessTier);
    const activityProgress = toActivityProgressItemDtos(entry, lastPlayedMap);

    if (checked.locked) {
      const requiredTier: Exclude<AccessTier, "free"> =
        entry.unit.access_tier === "free" ? "login" : entry.unit.access_tier;
      return {
        locked: true,
        required_tier: requiredTier,
        unit: checked.unit,
        status: entry.status,
        completed_activity_count: entry.completed_activity_count,
        total_activity_count: entry.total_activity_count,
        adult_note: entry.adult_note,
        activity_progress: activityProgress,
      };
    }

    return {
      locked: false,
      required_tier: null,
      unit: checked.unit,
      status: entry.status,
      completed_activity_count: entry.completed_activity_count,
      total_activity_count: entry.total_activity_count,
      adult_note: entry.adult_note,
      activity_progress: activityProgress,
    };
  });

  return {
    child: toChildSummaryDto(child),
    has_assigned_plan: true,
    assigned_plan: toAssignedProgramPlanDto(
      planContext.plan,
      planContext.blueprint,
      planContext.userProgram
    ),
    user_access_tier: userAccessTier,
    today_units: todayUnits,
    all_completed: resolved.all_completed,
    progress_summary: computeProgressSummary(
      resolved.ordered_units,
      progressRows
    ),
  };
}

async function resolveEffectiveActivityKeysForChildUnit(
  childId: number,
  unitKey: string,
  defaultActivityKeys: readonly string[]
): Promise<readonly string[]> {
  const planContext = await resolveActiveChildPlanContext(childId);
  if (!planContext || planContext.patch === null) {
    return defaultActivityKeys;
  }
  const resolvedPlan = resolveChildPlan(
    planContext.blueprint,
    planContext.patch,
    []
  );
  const resolvedUnit = resolvedPlan.ordered_units.find(
    (entry) => entry.unit.key === unitKey
  );
  return resolvedUnit
    ? resolvedUnit.activities.map((item) => item.activity.key)
    : defaultActivityKeys;
}

export async function recordChildActivityProgress(
  params: RecordChildActivityProgressParams
): Promise<RecordChildProgressResponse> {
  const child = await assertActiveChild({
    event: params.event,
    userId: params.userId,
    childUuid: params.childUuid,
    requireActiveCookieMatch: true,
  });

  const unit = getUnit(params.unitKey);
  const activity = getActivity(params.activityKey);
  if (!(unit && activity)) {
    throw new ValidationError([
      {
        path: "activity_key",
        message: "Hoạt động không thuộc bài học đã chọn.",
      },
    ]);
  }

  const effectiveActivityKeys = await resolveEffectiveActivityKeysForChildUnit(
    child.id,
    unit.key,
    unit.activity_keys
  );

  if (!effectiveActivityKeys.includes(activity.key)) {
    throw new ValidationError([
      {
        path: "activity_key",
        message: "Hoạt động không thuộc bài học đã chọn.",
      },
    ]);
  }

  const userAccessTier = await resolveUserAccessTier(params.userId);
  if (!canAccessTier(userAccessTier, unit.access_tier)) {
    throw new TierLockedError({ access_tier: unit.access_tier });
  }
  if (!canAccessTier(userAccessTier, activity.access_tier)) {
    throw new TierLockedError({ access_tier: activity.access_tier });
  }

  const repos = useRepositories();
  const saved = await repos.curriculumV2.recordActivityProgress({
    childId: child.id,
    unitKey: unit.key,
    activityKey: activity.key,
    status: params.status,
  });

  const unitProgressRows = await repos.curriculumV2.listProgressForChildUnit(
    child.id,
    unit.key
  );
  const rowByActivityKey = new Map<string, ChildActivityProgressEntity>(
    unitProgressRows.map((row) => [row.activityKey, row])
  );

  let completedActivityCount = 0;
  let hasInProgress = false;
  for (const key of effectiveActivityKeys) {
    const row = rowByActivityKey.get(key);
    if (!row) {
      continue;
    }
    if (row.status === "completed" || row.completedCount > 0) {
      completedActivityCount += 1;
    } else if (row.status === "in_progress") {
      hasInProgress = true;
    }
  }

  const totalActivityCount = effectiveActivityKeys.length;
  let unitStatus: ActivityProgressStatus = "not_started";
  if (totalActivityCount > 0 && completedActivityCount === totalActivityCount) {
    unitStatus = "completed";
  } else if (completedActivityCount > 0 || hasInProgress) {
    unitStatus = "in_progress";
  }

  return {
    child_uuid: child.uuid,
    unit_key: unit.key,
    activity_key: activity.key,
    status: saved.status,
    completed_count: saved.completedCount,
    last_played_at: (saved.lastPlayedAt ?? saved.updatedAt).toISOString(),
    unit_progress: {
      status: unitStatus,
      completed_activity_count: completedActivityCount,
      total_activity_count: totalActivityCount,
    },
  };
}
