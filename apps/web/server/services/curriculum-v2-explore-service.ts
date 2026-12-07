import {
  type AccessTier,
  type Activity,
  type ActivityKindKey,
  type ActivityProgressStatus,
  type AgeStageKey,
  type CatalogFilter,
  CURRICULUM_CATALOG,
  canAccessTier,
  type DomainKey,
  type LearningUnit,
  listCatalogByFilter,
  stripUnitForAccessTier,
  type ThemeKey,
} from "@mindkid/curriculum";
import {
  CHILD_STATUS_CODEC,
  type ChildActivityProgressEntity,
  type ChildProfileEntity,
} from "@mindkid/db";
import type { H3Event } from "h3";
import {
  assertActiveChild,
  resolveUserAccessTier,
} from "#server/services/curriculum-v2-plan-service";
import { useRepositories } from "#server/utils/repositories";
import type {
  ChildExplorePlayResponse,
  ChildSummaryDto,
  ExploreActivityItemDto,
  ExploreAppliedFilterDto,
  ExploreFilterOptionsDto,
  ExplorePlayUnitDto,
} from "#shared/types/curriculum-v2";

export interface GetChildExplorePlayParams {
  readonly event: H3Event;
  readonly userId: number;
  readonly childUuid: string;
  readonly theme?: ThemeKey;
  readonly domain?: DomainKey;
  readonly activityKind?: ActivityKindKey;
  readonly ageStage?: AgeStageKey;
}

function toChildSummaryDto(child: ChildProfileEntity): ChildSummaryDto {
  return {
    uuid: child.uuid,
    display_name: child.displayName,
    birth_year: child.birthYear,
    avatar_id: child.avatarId,
    status: CHILD_STATUS_CODEC.toLabel(child.status),
  };
}

function toRequiredUpgradeTier(tier: AccessTier): Exclude<AccessTier, "free"> {
  return tier === "free" ? "login" : tier;
}

function buildProgressMap(
  rows: readonly ChildActivityProgressEntity[]
): ReadonlyMap<string, ChildActivityProgressEntity> {
  const map = new Map<string, ChildActivityProgressEntity>();
  for (const row of rows) {
    map.set(`${row.unitKey}::${row.activityKey}`, row);
  }
  return map;
}

function buildExploreActivityItems(
  unit: LearningUnit,
  activityByKey: ReadonlyMap<string, Activity>,
  progressMap: ReadonlyMap<string, ChildActivityProgressEntity>,
  userAccessTier: AccessTier
): ExploreActivityItemDto[] {
  const items: ExploreActivityItemDto[] = [];
  for (const activityKey of unit.activity_keys) {
    const activity = activityByKey.get(activityKey);
    if (!activity) {
      continue;
    }
    const locked = !canAccessTier(userAccessTier, activity.access_tier);
    const progress = progressMap.get(`${unit.key}::${activity.key}`);
    items.push({
      activity_key: activity.key,
      title_vi: activity.title_vi,
      summary_vi: activity.summary_vi,
      kind: activity.kind,
      phase: activity.phase,
      access_tier: activity.access_tier,
      estimated_minutes: activity.estimated_minutes,
      locked,
      required_tier: locked
        ? toRequiredUpgradeTier(activity.access_tier)
        : null,
      status: progress?.status ?? "not_started",
      completed_count: progress?.completedCount ?? 0,
      last_played_at: progress?.lastPlayedAt
        ? progress.lastPlayedAt.toISOString()
        : null,
    });
  }
  return items;
}

function computeUnitStatus(items: readonly ExploreActivityItemDto[]): {
  readonly status: ActivityProgressStatus;
  readonly completedActivityCount: number;
  readonly totalActivityCount: number;
} {
  let completedActivityCount = 0;
  let hasInProgress = false;
  for (const item of items) {
    if (item.status === "completed" || item.completed_count > 0) {
      completedActivityCount += 1;
    } else if (item.status === "in_progress") {
      hasInProgress = true;
    }
  }
  const totalActivityCount = items.length;
  let status: ActivityProgressStatus = "not_started";
  if (totalActivityCount > 0 && completedActivityCount === totalActivityCount) {
    status = "completed";
  } else if (completedActivityCount > 0 || hasInProgress) {
    status = "in_progress";
  }
  return { status, completedActivityCount, totalActivityCount };
}

function toExplorePlayUnitDto(
  unit: LearningUnit,
  activityByKey: ReadonlyMap<string, Activity>,
  progressMap: ReadonlyMap<string, ChildActivityProgressEntity>,
  userAccessTier: AccessTier
): ExplorePlayUnitDto {
  const activityItems = buildExploreActivityItems(
    unit,
    activityByKey,
    progressMap,
    userAccessTier
  );
  const unitProgress = computeUnitStatus(activityItems);
  const checked = stripUnitForAccessTier(
    unit,
    CURRICULUM_CATALOG.activities,
    userAccessTier
  );

  if (checked.locked) {
    return {
      locked: true,
      required_tier: toRequiredUpgradeTier(unit.access_tier),
      unit: checked.unit,
      status: unitProgress.status,
      completed_activity_count: unitProgress.completedActivityCount,
      total_activity_count: unitProgress.totalActivityCount,
      activity_items: activityItems,
    };
  }

  return {
    locked: false,
    required_tier: null,
    unit: checked.unit,
    status: unitProgress.status,
    completed_activity_count: unitProgress.completedActivityCount,
    total_activity_count: unitProgress.totalActivityCount,
    activity_items: activityItems,
  };
}

function buildFilterOptions(): ExploreFilterOptionsDto {
  return {
    themes: [...CURRICULUM_CATALOG.themes],
    domains: [...CURRICULUM_CATALOG.domains],
    activity_kinds: [...CURRICULUM_CATALOG.activity_kinds],
    age_stages: [...CURRICULUM_CATALOG.age_stages],
  };
}

export async function getChildExplorePlay(
  params: GetChildExplorePlayParams
): Promise<ChildExplorePlayResponse> {
  const child = await assertActiveChild({
    event: params.event,
    userId: params.userId,
    childUuid: params.childUuid,
    requireActiveCookieMatch: true,
  });

  const userAccessTier = await resolveUserAccessTier(params.userId);
  const repos = useRepositories();
  const progressRows = await repos.curriculumV2.listProgressForChild(child.id);
  const progressMap = buildProgressMap(progressRows);

  const catalogFilter: CatalogFilter = {
    ...(params.theme === undefined ? {} : { theme_key: params.theme }),
    ...(params.domain === undefined ? {} : { domain_key: params.domain }),
    ...(params.activityKind === undefined
      ? {}
      : { activity_kind: params.activityKind }),
    ...(params.ageStage === undefined ? {} : { age_stage: params.ageStage }),
  };
  const matchedUnits = listCatalogByFilter(catalogFilter, CURRICULUM_CATALOG);
  const activityByKey = new Map<string, Activity>(
    CURRICULUM_CATALOG.activities.map((activity) => [activity.key, activity])
  );

  const units = matchedUnits.map((unit) =>
    toExplorePlayUnitDto(unit, activityByKey, progressMap, userAccessTier)
  );
  const unlockedUnitsCount = units.filter((entry) => !entry.locked).length;
  const appliedFilter: ExploreAppliedFilterDto = {
    theme: params.theme ?? null,
    domain: params.domain ?? null,
    activity_kind: params.activityKind ?? null,
    age_stage: params.ageStage ?? null,
  };

  return {
    child: toChildSummaryDto(child),
    user_access_tier: userAccessTier,
    applied_filter: appliedFilter,
    filter_options: buildFilterOptions(),
    total_units_count: units.length,
    unlocked_units_count: unlockedUnitsCount,
    locked_units_count: units.length - unlockedUnitsCount,
    units,
  };
}
