import {
  type AccessTier,
  CURRICULUM_CATALOG,
  canAccessTier,
  getActivity,
  getProgram,
  getUnit,
  type ProgramBlueprint,
  type ProgramPatch,
  type ProgramPatchInput,
  ProgramPatchSchema,
  resolveChildPlan,
} from "@mindkid/curriculum";
import type { ChildProfileEntity, UserProgramEntity } from "@mindkid/db";
import { QuotaExceededError, TierLockedError } from "@mindkid/errors/billing";
import { NotFoundError, ValidationError } from "@mindkid/errors/common";
import { resolveUserAccessTier } from "#server/services/curriculum-v2-plan-service";
import {
  parseUserProgramPatch,
  resolveAccessTierFromEntitlements,
  toChildSummaryDto,
} from "#server/utils/curriculum-v2-helpers";
import { resolveUserActiveEntitlements } from "#server/utils/entitlements-runtime";
import { useRepositories } from "#server/utils/repositories";
import type {
  ChildSummaryDto,
  CreateUserProgramResponse,
  CustomizerCatalogActivityDto,
  CustomizerCatalogUnitDto,
  DeleteUserProgramResponse,
  UpdateUserProgramResponse,
  UserCurriculumProgramsResponse,
  UserProgramQuotaDto,
  UserProgramSummaryDto,
} from "#shared/types/curriculum-v2";

const TIER_PROGRAM_QUOTA: Readonly<Record<AccessTier, number>> = {
  free: 0,
  login: 1,
  standard: 5,
  premium: 20,
};

const CREATE_CUSTOM_CURRICULUM_ENTITLEMENT = "create_custom_curriculum";
const CUSTOM_CURRICULUM_ENTITLEMENT_MIN_LIMIT = 5;

export interface CreateUserProgramParams {
  readonly userId: number;
  readonly baseProgramKey: string;
  readonly title?: string;
  readonly patch?: ProgramPatchInput;
}

export interface UpdateUserProgramParams {
  readonly userId: number;
  readonly userProgramUuid: string;
  readonly title?: string;
  readonly patch?: ProgramPatchInput;
}

export interface DeleteUserProgramParams {
  readonly userId: number;
  readonly userProgramUuid: string;
}

interface UserEntitlementProfile {
  readonly accessTier: AccessTier;
  readonly programLimit: number;
}

async function resolveUserEntitlementProfile(
  userId: number
): Promise<UserEntitlementProfile> {
  const activeKeys = await resolveUserActiveEntitlements(userId);
  const accessTier = resolveAccessTierFromEntitlements(activeKeys);

  const tierLimit = TIER_PROGRAM_QUOTA[accessTier];
  const programLimit = activeKeys.includes(CREATE_CUSTOM_CURRICULUM_ENTITLEMENT)
    ? Math.max(tierLimit, CUSTOM_CURRICULUM_ENTITLEMENT_MIN_LIMIT)
    : tierLimit;

  return {
    accessTier,
    programLimit,
  };
}

function buildQuotaDto(used: number, limit: number): UserProgramQuotaDto {
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    is_unlimited: false,
    can_create: used < limit,
  };
}

function toUserProgramSummaryDto(
  entity: UserProgramEntity,
  blueprint: ProgramBlueprint,
  patch: ProgramPatch,
  activeChildren: readonly ChildSummaryDto[]
): UserProgramSummaryDto {
  const resolved = resolveChildPlan(blueprint, patch, []);
  return {
    uuid: entity.uuid,
    title: entity.title,
    base_program_key: blueprint.key,
    base_program_name_vi: blueprint.name_vi,
    patch,
    balance: resolved.balance,
    active_children: activeChildren,
    created_at: entity.createdAt.toISOString(),
    updated_at: entity.updatedAt.toISOString(),
  };
}

function validateAddedUnitsForTier(
  addedUnitKeys: readonly string[],
  userAccessTier: AccessTier
): void {
  for (const unitKey of addedUnitKeys) {
    const unit = getUnit(unitKey);
    if (!unit) {
      throw new ValidationError([
        {
          path: "patch.added_unit_keys",
          message: `Bài học "${unitKey}" không tồn tại trong kho bài học.`,
        },
      ]);
    }
    if (!canAccessTier(userAccessTier, unit.access_tier)) {
      throw new TierLockedError({ access_tier: unit.access_tier });
    }
  }
}

function validateSwappedActivitiesForTier(
  swappedActivities: ProgramPatch["swapped_activities"],
  programUnitKeys: ReadonlySet<string>,
  userAccessTier: AccessTier
): void {
  for (const [unitKey, swapMap] of Object.entries(swappedActivities)) {
    const unit = getUnit(unitKey);
    if (!(unit && programUnitKeys.has(unitKey))) {
      throw new ValidationError([
        {
          path: "patch.swapped_activities",
          message: `Bài học "${unitKey}" không thuộc lộ trình hiện tại.`,
        },
      ]);
    }

    for (const [origKey, replacementKey] of Object.entries(swapMap)) {
      if (!unit.activity_keys.includes(origKey)) {
        throw new ValidationError([
          {
            path: "patch.swapped_activities",
            message: `Hoạt động "${origKey}" không thuộc bài học "${unitKey}".`,
          },
        ]);
      }
      const replacement = getActivity(replacementKey);
      if (!replacement) {
        throw new ValidationError([
          {
            path: "patch.swapped_activities",
            message: `Hoạt động thay thế "${replacementKey}" không tồn tại.`,
          },
        ]);
      }
      if (!canAccessTier(userAccessTier, replacement.access_tier)) {
        throw new TierLockedError({ access_tier: replacement.access_tier });
      }
    }
  }
}

function validateAddedUnitActivitiesForTier(
  addedUnitKeys: readonly string[],
  swappedActivities: ProgramPatch["swapped_activities"],
  userAccessTier: AccessTier
): void {
  for (const unitKey of addedUnitKeys) {
    const unit = getUnit(unitKey);
    if (!unit) {
      continue;
    }
    const swapMap = swappedActivities[unit.key];
    for (const origKey of unit.activity_keys) {
      const effectiveKey = swapMap?.[origKey] ?? origKey;
      const activity = getActivity(effectiveKey);
      if (activity && !canAccessTier(userAccessTier, activity.access_tier)) {
        throw new TierLockedError({ access_tier: activity.access_tier });
      }
    }
  }
}

function validateUnitKeyReferences(
  patch: ProgramPatch,
  programUnitKeys: ReadonlySet<string>
): void {
  for (const unitKey of patch.hidden_unit_keys) {
    if (!getUnit(unitKey)) {
      throw new ValidationError([
        {
          path: "patch.hidden_unit_keys",
          message: `Bài học "${unitKey}" không tồn tại trong kho bài học.`,
        },
      ]);
    }
  }

  for (const unitKey of patch.reordered_unit_keys) {
    if (!(getUnit(unitKey) && programUnitKeys.has(unitKey))) {
      throw new ValidationError([
        {
          path: "patch.reordered_unit_keys",
          message: `Bài học "${unitKey}" không thuộc lộ trình hiện tại.`,
        },
      ]);
    }
  }

  for (const unitKey of Object.keys(patch.adult_notes)) {
    if (!getUnit(unitKey)) {
      throw new ValidationError([
        {
          path: "patch.adult_notes",
          message: `Bài học "${unitKey}" không tồn tại trong kho bài học.`,
        },
      ]);
    }
  }
}

export function validatePatchForUserTier(
  blueprint: ProgramBlueprint,
  patch: ProgramPatch,
  userAccessTier: AccessTier
): void {
  const programUnitKeys = new Set<string>([
    ...blueprint.unit_keys,
    ...patch.added_unit_keys,
  ]);

  validateAddedUnitsForTier(patch.added_unit_keys, userAccessTier);
  validateSwappedActivitiesForTier(
    patch.swapped_activities,
    programUnitKeys,
    userAccessTier
  );
  validateAddedUnitActivitiesForTier(
    patch.added_unit_keys,
    patch.swapped_activities,
    userAccessTier
  );
  validateUnitKeyReferences(patch, programUnitKeys);
}

export async function listUserCurriculumPrograms(
  userId: number
): Promise<UserCurriculumProgramsResponse> {
  const repos = useRepositories();
  const [profile, programRows, activeChildren] = await Promise.all([
    resolveUserEntitlementProfile(userId),
    repos.curriculumV2.listUserProgramsByUser(userId),
    repos.childProfiles.listActiveByUser(userId),
  ]);

  const programIds = programRows.map((row) => row.id);
  const activePlans =
    await repos.curriculumV2.listActivePlansForUserPrograms(programIds);

  const childById = new Map<number, ChildProfileEntity>(
    activeChildren.map((child) => [child.id, child])
  );
  const childrenByProgramId = new Map<number, ChildSummaryDto[]>();
  for (const plan of activePlans) {
    if (plan.userProgramId === null) {
      continue;
    }
    const child = childById.get(plan.childId);
    if (!child) {
      continue;
    }
    const list = childrenByProgramId.get(plan.userProgramId) ?? [];
    list.push(toChildSummaryDto(child));
    childrenByProgramId.set(plan.userProgramId, list);
  }

  const programs: UserProgramSummaryDto[] = [];
  for (const row of programRows) {
    const blueprint = getProgram(row.baseProgramKey);
    if (!blueprint) {
      continue;
    }
    const patch = parseUserProgramPatch(row.patchJson);
    const assignedChildren = childrenByProgramId.get(row.id) ?? [];
    programs.push(
      toUserProgramSummaryDto(row, blueprint, patch, assignedChildren)
    );
  }

  const catalogUnits: CustomizerCatalogUnitDto[] = CURRICULUM_CATALOG.units.map(
    (unit) => ({
      key: unit.key,
      title_vi: unit.title_vi,
      summary_vi: unit.summary_vi,
      theme_key: unit.theme_key,
      age_stage: unit.age_stage,
      primary_domain_key: unit.primary_domain_key,
      domain_keys: [...unit.domain_keys],
      access_tier: unit.access_tier,
      estimated_minutes: unit.estimated_minutes,
      activity_keys: [...unit.activity_keys],
      locked: !canAccessTier(profile.accessTier, unit.access_tier),
    })
  );

  const catalogActivities: CustomizerCatalogActivityDto[] =
    CURRICULUM_CATALOG.activities.map((activity) => ({
      key: activity.key,
      title_vi: activity.title_vi,
      summary_vi: activity.summary_vi,
      kind: activity.kind,
      phase: activity.phase,
      domain_key: activity.domain_key,
      age_stage: activity.age_stage,
      access_tier: activity.access_tier,
      estimated_minutes: activity.estimated_minutes,
      locked: !canAccessTier(profile.accessTier, activity.access_tier),
    }));

  return {
    user_access_tier: profile.accessTier,
    quota: buildQuotaDto(programRows.length, profile.programLimit),
    programs,
    base_programs: [...CURRICULUM_CATALOG.programs],
    catalog_units: catalogUnits,
    catalog_activities: catalogActivities,
    children: activeChildren.map(toChildSummaryDto),
  };
}

export async function createUserProgram(
  params: CreateUserProgramParams
): Promise<CreateUserProgramResponse> {
  const blueprint = getProgram(params.baseProgramKey);
  if (!blueprint) {
    throw new NotFoundError();
  }

  const repos = useRepositories();
  const [profile, current] = await Promise.all([
    resolveUserEntitlementProfile(params.userId),
    repos.curriculumV2.countUserProgramsByUser(params.userId),
  ]);

  if (current >= profile.programLimit) {
    throw new QuotaExceededError({
      quota_key: "user_programs",
      limit: profile.programLimit,
      current,
      message:
        "Bạn đã đạt giới hạn số lượng chương trình tùy chỉnh của gói hiện tại. Vui lòng nâng cấp gói để tạo thêm.",
    });
  }

  const patchParsed = ProgramPatchSchema.safeParse(params.patch ?? {});
  if (!patchParsed.success) {
    throw new ValidationError([
      {
        path: "patch",
        message: "Cấu hình tùy chỉnh lộ trình không hợp lệ.",
      },
    ]);
  }

  validatePatchForUserTier(blueprint, patchParsed.data, profile.accessTier);

  const trimmedTitle = params.title?.trim();
  const title =
    trimmedTitle && trimmedTitle.length > 0
      ? trimmedTitle
      : `${blueprint.name_vi} (Tùy chỉnh)`;

  const created = await repos.curriculumV2.createUserProgram({
    userId: params.userId,
    title,
    baseProgramKey: blueprint.key,
    patchJson: JSON.stringify(patchParsed.data),
  });

  return {
    program: toUserProgramSummaryDto(created, blueprint, patchParsed.data, []),
    quota: buildQuotaDto(current + 1, profile.programLimit),
  };
}

export async function updateUserProgram(
  params: UpdateUserProgramParams
): Promise<UpdateUserProgramResponse> {
  const repos = useRepositories();
  const existing = await repos.curriculumV2.findUserProgramByUuidForUser(
    params.userProgramUuid,
    params.userId
  );
  if (!existing) {
    throw new NotFoundError();
  }

  const blueprint = getProgram(existing.baseProgramKey);
  if (!blueprint) {
    throw new NotFoundError();
  }

  let nextPatch = parseUserProgramPatch(existing.patchJson);
  if (params.patch !== undefined) {
    const patchParsed = ProgramPatchSchema.safeParse(params.patch);
    if (!patchParsed.success) {
      throw new ValidationError([
        {
          path: "patch",
          message: "Cấu hình tùy chỉnh lộ trình không hợp lệ.",
        },
      ]);
    }
    const accessTier = await resolveUserAccessTier(params.userId);
    validatePatchForUserTier(blueprint, patchParsed.data, accessTier);
    nextPatch = patchParsed.data;
  }

  const trimmedTitle = params.title?.trim();
  const updated = await repos.curriculumV2.updateUserProgram({
    id: existing.id,
    userId: params.userId,
    title: trimmedTitle && trimmedTitle.length > 0 ? trimmedTitle : undefined,
    patchJson:
      params.patch === undefined ? undefined : JSON.stringify(nextPatch),
  });
  if (!updated) {
    throw new NotFoundError();
  }

  const [activePlans, activeChildren] = await Promise.all([
    repos.curriculumV2.listActivePlansForUserPrograms([updated.id]),
    repos.childProfiles.listActiveByUser(params.userId),
  ]);
  const childById = new Map<number, ChildProfileEntity>(
    activeChildren.map((child) => [child.id, child])
  );
  const assignedChildren: ChildSummaryDto[] = [];
  for (const plan of activePlans) {
    const child = childById.get(plan.childId);
    if (child) {
      assignedChildren.push(toChildSummaryDto(child));
    }
  }

  return {
    program: toUserProgramSummaryDto(
      updated,
      blueprint,
      nextPatch,
      assignedChildren
    ),
  };
}

export async function deleteUserProgram(
  params: DeleteUserProgramParams
): Promise<DeleteUserProgramResponse> {
  const repos = useRepositories();
  const existing = await repos.curriculumV2.findUserProgramByUuidForUser(
    params.userProgramUuid,
    params.userId
  );
  if (!existing) {
    throw new NotFoundError();
  }

  const deleted = await repos.curriculumV2.deleteUserProgram(
    existing.id,
    params.userId
  );
  if (!deleted) {
    throw new NotFoundError();
  }

  const [profile, used] = await Promise.all([
    resolveUserEntitlementProfile(params.userId),
    repos.curriculumV2.countUserProgramsByUser(params.userId),
  ]);

  return {
    deleted_uuid: existing.uuid,
    quota: buildQuotaDto(used, profile.programLimit),
  };
}
