import {
  type AccessCheckedUnitResult,
  CURRICULUM_CATALOG,
  stripUnitForAccessTier,
} from "#src/catalog/registry";
import {
  type BalanceMetrics,
  computeBalanceMetrics,
} from "#src/resolver/balance-metrics";
import {
  type Activity,
  type ActivityProgressRecord,
  type ActivityProgressStatus,
  type CurriculumCatalog,
  type LearningUnit,
  type ProgramPatch,
  type ProgramPatchInput,
  ProgramPatchSchema,
} from "#src/schema/activity";
import type { AccessTier } from "#src/schema/primitives";
import type { ProgramBlueprint } from "#src/schema/registry";

export interface ResolvedUnitActivity {
  readonly original_activity_key: string;
  readonly is_swapped: boolean;
  readonly activity: Activity;
  readonly status: ActivityProgressStatus;
  readonly completed_count: number;
}

export interface ResolvedPlanUnit {
  readonly unit: LearningUnit;
  readonly is_added_by_patch: boolean;
  readonly adult_note: string | null;
  readonly activities: readonly ResolvedUnitActivity[];
  readonly status: ActivityProgressStatus;
  readonly completed_activity_count: number;
  readonly total_activity_count: number;
}

export interface ResolveChildPlanOptions {
  readonly catalog?: CurriculumCatalog;
  readonly today_limit?: number;
}

export interface ResolvedChildPlan {
  readonly blueprint_key: ProgramBlueprint["key"];
  readonly weekly_target: number;
  readonly ordered_units: readonly ResolvedPlanUnit[];
  readonly hidden_unit_keys: readonly string[];
  readonly today_units: readonly ResolvedPlanUnit[];
  readonly all_completed: boolean;
  readonly ignored_patch_keys: readonly string[];
  readonly balance: BalanceMetrics;
}

const DEFAULT_TODAY_LIMIT = 3;
const MIN_TODAY_LIMIT = 1;
const MAX_TODAY_LIMIT = 3;

function normalizePatch(
  userPatch: ProgramPatch | ProgramPatchInput | null | undefined
): ProgramPatch {
  const emptyPatch: ProgramPatch = {
    hidden_unit_keys: [],
    reordered_unit_keys: [],
    swapped_activities: {},
    added_unit_keys: [],
    adult_notes: {},
  };
  if (!userPatch) {
    return emptyPatch;
  }
  const parsed = ProgramPatchSchema.safeParse(userPatch);
  return parsed.success ? parsed.data : emptyPatch;
}

function clampTodayLimit(limit?: number): number {
  if (limit === undefined) {
    return DEFAULT_TODAY_LIMIT;
  }
  if (limit < MIN_TODAY_LIMIT) {
    return MIN_TODAY_LIMIT;
  }
  if (limit > MAX_TODAY_LIMIT) {
    return MAX_TODAY_LIMIT;
  }
  return Math.floor(limit);
}

function recordStaleSwapEntries(
  unit: LearningUnit,
  swapMap: Readonly<Record<string, string>> | undefined,
  activityByKey: ReadonlyMap<string, Activity>,
  ignoredPatchKeys: string[]
): void {
  if (!swapMap) {
    return;
  }
  for (const [originalKey, replacementKey] of Object.entries(swapMap)) {
    if (!unit.activity_keys.includes(originalKey)) {
      ignoredPatchKeys.push(`swapped_activities:${unit.key}.${originalKey}`);
    } else if (!activityByKey.has(replacementKey)) {
      ignoredPatchKeys.push(
        `swapped_activities:${unit.key}.${originalKey}->${replacementKey}`
      );
    }
  }
}

function computeActivityStatus(
  progressRecord: ActivityProgressRecord | undefined
): {
  readonly status: ActivityProgressStatus;
  readonly completedCount: number;
} {
  const completedCount = progressRecord?.completed_count ?? 0;
  if (progressRecord?.status === "completed" || completedCount > 0) {
    return { status: "completed", completedCount };
  }
  return {
    status: progressRecord?.status ?? "not_started",
    completedCount,
  };
}

function resolveUnitActivities(
  unit: LearningUnit,
  swapMap: Readonly<Record<string, string>> | undefined,
  activityByKey: ReadonlyMap<string, Activity>,
  progressByUnitActivity: ReadonlyMap<string, ActivityProgressRecord>,
  ignoredPatchKeys: string[]
): ResolvedUnitActivity[] {
  recordStaleSwapEntries(unit, swapMap, activityByKey, ignoredPatchKeys);

  const resolved: ResolvedUnitActivity[] = [];
  const usedActivityKeys = new Set<string>();

  for (const originalKey of unit.activity_keys) {
    const replacementKey = swapMap?.[originalKey];
    const replacement = replacementKey
      ? activityByKey.get(replacementKey)
      : undefined;
    const chosen =
      replacement && !usedActivityKeys.has(replacement.key)
        ? replacement
        : activityByKey.get(originalKey);

    if (!chosen || usedActivityKeys.has(chosen.key)) {
      continue;
    }

    usedActivityKeys.add(chosen.key);
    const { status, completedCount } = computeActivityStatus(
      progressByUnitActivity.get(`${unit.key}::${chosen.key}`)
    );

    resolved.push({
      original_activity_key: originalKey,
      is_swapped: chosen.key !== originalKey,
      activity: chosen,
      status,
      completed_count: completedCount,
    });
  }

  return resolved;
}

function deriveUnitStatus(
  activities: readonly ResolvedUnitActivity[]
): ActivityProgressStatus {
  if (activities.length === 0) {
    return "not_started";
  }
  const completedCount = activities.filter(
    (item) => item.status === "completed"
  ).length;
  if (completedCount === activities.length) {
    return "completed";
  }
  if (
    completedCount > 0 ||
    activities.some((item) => item.status === "in_progress")
  ) {
    return "in_progress";
  }
  return "not_started";
}

function buildOrderedUnitKeys(
  validBlueprintKeys: readonly string[],
  patch: ProgramPatch,
  unitByKey: ReadonlyMap<string, LearningUnit>,
  ignoredPatchKeys: string[]
): readonly string[] {
  const blueprintKeySet = new Set(validBlueprintKeys);
  const validAddedKeys: string[] = [];

  for (const addedKey of patch.added_unit_keys) {
    if (!unitByKey.has(addedKey)) {
      ignoredPatchKeys.push(`added_unit_keys:${addedKey}`);
    } else if (
      !(blueprintKeySet.has(addedKey) || validAddedKeys.includes(addedKey))
    ) {
      validAddedKeys.push(addedKey);
    }
  }

  const allowedUniverse = new Set<string>([
    ...validBlueprintKeys,
    ...validAddedKeys,
  ]);
  const orderedKeys: string[] = [];
  const seen = new Set<string>();

  for (const reorderedKey of patch.reordered_unit_keys) {
    if (!allowedUniverse.has(reorderedKey)) {
      ignoredPatchKeys.push(`reordered_unit_keys:${reorderedKey}`);
    } else if (!seen.has(reorderedKey)) {
      orderedKeys.push(reorderedKey);
      seen.add(reorderedKey);
    }
  }

  for (const key of [...validBlueprintKeys, ...validAddedKeys]) {
    if (!seen.has(key)) {
      orderedKeys.push(key);
      seen.add(key);
    }
  }

  return orderedKeys;
}

function collectHiddenKeysAndStaleRecords(
  patch: ProgramPatch,
  unitByKey: ReadonlyMap<string, LearningUnit>,
  ignoredPatchKeys: string[]
): {
  readonly hiddenSet: ReadonlySet<string>;
  readonly hiddenKeys: readonly string[];
} {
  const hiddenSet = new Set<string>();
  const hiddenKeys: string[] = [];

  for (const hiddenKey of patch.hidden_unit_keys) {
    if (!unitByKey.has(hiddenKey)) {
      ignoredPatchKeys.push(`hidden_unit_keys:${hiddenKey}`);
    } else if (!hiddenSet.has(hiddenKey)) {
      hiddenSet.add(hiddenKey);
      hiddenKeys.push(hiddenKey);
    }
  }

  for (const noteUnitKey of Object.keys(patch.adult_notes)) {
    if (!unitByKey.has(noteUnitKey)) {
      ignoredPatchKeys.push(`adult_notes:${noteUnitKey}`);
    }
  }
  for (const swapUnitKey of Object.keys(patch.swapped_activities)) {
    if (!unitByKey.has(swapUnitKey)) {
      ignoredPatchKeys.push(`swapped_activities:${swapUnitKey}`);
    }
  }

  return { hiddenSet, hiddenKeys };
}

function selectTodayUnits(
  orderedUnits: readonly ResolvedPlanUnit[],
  todayLimit: number
): {
  readonly todayUnits: readonly ResolvedPlanUnit[];
  readonly allCompleted: boolean;
} {
  const incompleteUnits = orderedUnits.filter(
    (entry) => entry.status !== "completed"
  );
  const allCompleted = orderedUnits.length > 0 && incompleteUnits.length === 0;

  if (incompleteUnits.length > 0) {
    return {
      todayUnits: incompleteUnits.slice(0, todayLimit),
      allCompleted,
    };
  }
  if (orderedUnits.length > 0) {
    return {
      todayUnits: orderedUnits.slice(0, 1),
      allCompleted,
    };
  }
  return { todayUnits: [], allCompleted };
}

export function resolveChildPlan(
  blueprint: ProgramBlueprint,
  userPatch: ProgramPatch | ProgramPatchInput | null | undefined,
  progress: readonly ActivityProgressRecord[] = [],
  options: ResolveChildPlanOptions = {}
): ResolvedChildPlan {
  const catalog = options.catalog ?? CURRICULUM_CATALOG;
  const todayLimit = clampTodayLimit(options.today_limit);
  const patch = normalizePatch(userPatch);

  const unitByKey = new Map<string, LearningUnit>(
    catalog.units.map((unit) => [unit.key, unit])
  );
  const activityByKey = new Map<string, Activity>(
    catalog.activities.map((activity) => [activity.key, activity])
  );
  const progressByUnitActivity = new Map<string, ActivityProgressRecord>(
    progress.map((record) => [
      `${record.unit_key}::${record.activity_key}`,
      record,
    ])
  );

  const ignoredPatchKeys: string[] = [];
  const validBlueprintKeys = blueprint.unit_keys.filter((key) =>
    unitByKey.has(key)
  );
  const blueprintKeySet = new Set(validBlueprintKeys);
  const orderedKeys = buildOrderedUnitKeys(
    validBlueprintKeys,
    patch,
    unitByKey,
    ignoredPatchKeys
  );
  const { hiddenSet, hiddenKeys } = collectHiddenKeysAndStaleRecords(
    patch,
    unitByKey,
    ignoredPatchKeys
  );

  const orderedUnits: ResolvedPlanUnit[] = [];
  for (const unitKey of orderedKeys) {
    if (hiddenSet.has(unitKey)) {
      continue;
    }
    const unit = unitByKey.get(unitKey);
    if (!unit) {
      continue;
    }

    const activities = resolveUnitActivities(
      unit,
      patch.swapped_activities[unit.key],
      activityByKey,
      progressByUnitActivity,
      ignoredPatchKeys
    );
    const rawNote = patch.adult_notes[unit.key];
    orderedUnits.push({
      unit,
      is_added_by_patch: !blueprintKeySet.has(unit.key),
      adult_note: rawNote !== undefined && rawNote.length > 0 ? rawNote : null,
      activities,
      status: deriveUnitStatus(activities),
      completed_activity_count: activities.filter(
        (item) => item.status === "completed"
      ).length,
      total_activity_count: activities.length,
    });
  }

  const { todayUnits, allCompleted } = selectTodayUnits(
    orderedUnits,
    todayLimit
  );
  const balance = computeBalanceMetrics(
    orderedUnits.map((entry) => ({
      domain_keys: entry.unit.domain_keys,
      disposition_keys: entry.unit.disposition_keys,
      activity_keys: entry.activities.map((item) => item.activity.key),
      activities: entry.activities.map((item) => item.activity),
    })),
    catalog
  );

  return {
    blueprint_key: blueprint.key,
    weekly_target: patch.weekly_target ?? blueprint.weekly_target_default,
    ordered_units: orderedUnits,
    hidden_unit_keys: hiddenKeys,
    today_units: todayUnits,
    all_completed: allCompleted,
    ignored_patch_keys: ignoredPatchKeys,
    balance,
  };
}

export function stripResolvedPlanUnitForAccessTier(
  resolvedUnit: ResolvedPlanUnit,
  callerTier: AccessTier
): AccessCheckedUnitResult {
  const resolvedActivities = resolvedUnit.activities.map(
    (item) => item.activity
  );
  const effectiveUnit: LearningUnit = {
    ...resolvedUnit.unit,
    activity_keys: resolvedActivities.map((activity) => activity.key),
  };
  return stripUnitForAccessTier(effectiveUnit, resolvedActivities, callerTier);
}
