import { SAMPLE_ACTIVITIES } from "#src/catalog/sample-activities";
import { SAMPLE_UNITS } from "#src/catalog/sample-units";
import { PROGRAMS } from "#src/programs/blueprints";
import type {
  Activity,
  CurriculumCatalog,
  LearningUnit,
} from "#src/schema/activity";
import {
  ACCESS_TIER_RANK,
  type AccessTier,
  type ActivityFallback,
  type ActivityKindKey,
  type AgeStageKey,
  type DispositionKey,
  type DomainKey,
  type ThemeKey,
  type UnitPhase,
} from "#src/schema/primitives";
import type {
  ProgramBlueprint,
  ThemeDefinition,
  ThemeRing,
} from "#src/schema/registry";
import { ACTIVITY_KINDS } from "#src/taxonomy/activity-kinds";
import { AGE_STAGES } from "#src/taxonomy/age-stages";
import { DISPOSITIONS } from "#src/taxonomy/dispositions";
import { DOMAINS } from "#src/taxonomy/domains";
import { THEMES } from "#src/themes/themes";

export const CURRICULUM_CATALOG: CurriculumCatalog = {
  age_stages: [...AGE_STAGES],
  domains: [...DOMAINS],
  dispositions: [...DISPOSITIONS],
  themes: [...THEMES],
  activity_kinds: [...ACTIVITY_KINDS],
  programs: [...PROGRAMS],
  activities: [...SAMPLE_ACTIVITIES],
  units: [...SAMPLE_UNITS],
};

export interface CatalogFilter {
  readonly age_stage?: AgeStageKey;
  readonly theme_key?: ThemeKey;
  readonly domain_key?: DomainKey;
  readonly disposition_key?: DispositionKey;
  readonly activity_kind?: ActivityKindKey;
  readonly access_tier?: AccessTier;
  readonly ring?: ThemeRing;
  readonly program_key?: string;
}

export interface StrippedActivitySummary {
  readonly key: string;
  readonly title_vi: string;
  readonly summary_vi: string;
  readonly kind: ActivityKindKey;
  readonly phase: UnitPhase;
  readonly domain_key: DomainKey;
  readonly age_stage: AgeStageKey;
  readonly access_tier: AccessTier;
  readonly estimated_minutes: number;
  readonly fallback: ActivityFallback;
}

export interface HydratedLearningUnit extends LearningUnit {
  readonly activities: readonly Activity[];
}

export interface StrippedLearningUnit {
  readonly key: string;
  readonly title_vi: string;
  readonly summary_vi: string;
  readonly theme_key: ThemeKey;
  readonly age_stage: AgeStageKey;
  readonly primary_domain_key: DomainKey;
  readonly domain_keys: readonly DomainKey[];
  readonly disposition_keys: readonly DispositionKey[];
  readonly access_tier: AccessTier;
  readonly estimated_minutes: number;
  readonly activity_keys: readonly string[];
  readonly fallback: ActivityFallback;
  readonly activities: readonly StrippedActivitySummary[];
}

export type AccessCheckedUnitResult =
  | {
      readonly locked: false;
      readonly access_tier: AccessTier;
      readonly required_tier: null;
      readonly unit: HydratedLearningUnit;
    }
  | {
      readonly locked: true;
      readonly access_tier: AccessTier;
      readonly required_tier: AccessTier;
      readonly unit: StrippedLearningUnit;
    };

export function getProgram(
  programKey: string,
  catalog: CurriculumCatalog = CURRICULUM_CATALOG
): ProgramBlueprint | undefined {
  return catalog.programs.find((program) => program.key === programKey);
}

export function getTheme(
  themeKey: string,
  catalog: CurriculumCatalog = CURRICULUM_CATALOG
): ThemeDefinition | undefined {
  return catalog.themes.find((theme) => theme.key === themeKey);
}

export function getUnit(
  unitKey: string,
  catalog: CurriculumCatalog = CURRICULUM_CATALOG
): LearningUnit | undefined {
  return catalog.units.find((unit) => unit.key === unitKey);
}

export function getActivity(
  activityKey: string,
  catalog: CurriculumCatalog = CURRICULUM_CATALOG
): Activity | undefined {
  return catalog.activities.find((activity) => activity.key === activityKey);
}

export function getHydratedUnit(
  unitKey: string,
  catalog: CurriculumCatalog = CURRICULUM_CATALOG
): HydratedLearningUnit | undefined {
  const unit = getUnit(unitKey, catalog);
  if (!unit) {
    return undefined;
  }

  const activityByKey = new Map<string, Activity>(
    catalog.activities.map((activity) => [activity.key, activity])
  );
  const resolvedActivities: Activity[] = [];
  for (const activityKey of unit.activity_keys) {
    const found = activityByKey.get(activityKey);
    if (found) {
      resolvedActivities.push(found);
    }
  }

  return {
    ...unit,
    activities: resolvedActivities,
  };
}

function matchesDirectUnitFilters(
  unit: LearningUnit,
  filter: CatalogFilter
): boolean {
  if (filter.age_stage !== undefined && unit.age_stage !== filter.age_stage) {
    return false;
  }
  if (filter.theme_key !== undefined && unit.theme_key !== filter.theme_key) {
    return false;
  }
  if (
    filter.domain_key !== undefined &&
    !unit.domain_keys.includes(filter.domain_key)
  ) {
    return false;
  }
  if (
    filter.disposition_key !== undefined &&
    !unit.disposition_keys.includes(filter.disposition_key)
  ) {
    return false;
  }
  if (
    filter.access_tier !== undefined &&
    unit.access_tier !== filter.access_tier
  ) {
    return false;
  }
  return true;
}

function matchesRelationalUnitFilters(
  unit: LearningUnit,
  filter: CatalogFilter,
  themeByKey: ReadonlyMap<string, ThemeDefinition>,
  activityByKey: ReadonlyMap<string, Activity>,
  programUnitKeySet: ReadonlySet<string> | null
): boolean {
  if (filter.ring !== undefined) {
    const theme = themeByKey.get(unit.theme_key);
    if (!theme || theme.ring !== filter.ring) {
      return false;
    }
  }
  if (programUnitKeySet !== null && !programUnitKeySet.has(unit.key)) {
    return false;
  }
  if (filter.activity_kind !== undefined) {
    const hasKind = unit.activity_keys.some(
      (activityKey) =>
        activityByKey.get(activityKey)?.kind === filter.activity_kind
    );
    if (!hasKind) {
      return false;
    }
  }
  return true;
}

export function listCatalogByFilter(
  filter: CatalogFilter = {},
  catalog: CurriculumCatalog = CURRICULUM_CATALOG
): readonly LearningUnit[] {
  const themeByKey = new Map<string, ThemeDefinition>(
    catalog.themes.map((theme) => [theme.key, theme])
  );
  const activityByKey = new Map<string, Activity>(
    catalog.activities.map((activity) => [activity.key, activity])
  );

  let programUnitKeySet: ReadonlySet<string> | null = null;
  if (filter.program_key !== undefined) {
    const program = getProgram(filter.program_key, catalog);
    if (!program) {
      return [];
    }
    programUnitKeySet = new Set(program.unit_keys);
  }

  return catalog.units.filter(
    (unit) =>
      matchesDirectUnitFilters(unit, filter) &&
      matchesRelationalUnitFilters(
        unit,
        filter,
        themeByKey,
        activityByKey,
        programUnitKeySet
      )
  );
}

export function canAccessTier(
  callerTier: AccessTier,
  requiredTier: AccessTier
): boolean {
  return ACCESS_TIER_RANK[callerTier] >= ACCESS_TIER_RANK[requiredTier];
}

export function stripActivityMetadata(
  activity: Activity
): StrippedActivitySummary {
  return {
    key: activity.key,
    title_vi: activity.title_vi,
    summary_vi: activity.summary_vi,
    kind: activity.kind,
    phase: activity.phase,
    domain_key: activity.domain_key,
    age_stage: activity.age_stage,
    access_tier: activity.access_tier,
    estimated_minutes: activity.estimated_minutes,
    fallback: { ...activity.fallback },
  };
}

export function stripUnitMetadata(
  unit: LearningUnit,
  activities: readonly Activity[]
): StrippedLearningUnit {
  const activityByKey = new Map<string, Activity>(
    activities.map((activity) => [activity.key, activity])
  );
  const strippedActivities: StrippedActivitySummary[] = [];
  for (const activityKey of unit.activity_keys) {
    const found = activityByKey.get(activityKey);
    if (found) {
      strippedActivities.push(stripActivityMetadata(found));
    }
  }

  return {
    key: unit.key,
    title_vi: unit.title_vi,
    summary_vi: unit.summary_vi,
    theme_key: unit.theme_key,
    age_stage: unit.age_stage,
    primary_domain_key: unit.primary_domain_key,
    domain_keys: [...unit.domain_keys],
    disposition_keys: [...unit.disposition_keys],
    access_tier: unit.access_tier,
    estimated_minutes: unit.estimated_minutes,
    activity_keys: [...unit.activity_keys],
    fallback: { ...unit.fallback },
    activities: strippedActivities,
  };
}

export function stripUnitForAccessTier(
  unit: LearningUnit,
  activities: readonly Activity[],
  callerTier: AccessTier
): AccessCheckedUnitResult {
  if (!canAccessTier(callerTier, unit.access_tier)) {
    return {
      locked: true,
      access_tier: unit.access_tier,
      required_tier: unit.access_tier,
      unit: stripUnitMetadata(unit, activities),
    };
  }

  const activityByKey = new Map<string, Activity>(
    activities.map((activity) => [activity.key, activity])
  );
  const unlockedActivities: Activity[] = [];
  for (const activityKey of unit.activity_keys) {
    const found = activityByKey.get(activityKey);
    if (found && canAccessTier(callerTier, found.access_tier)) {
      unlockedActivities.push(found);
    }
  }

  return {
    locked: false,
    access_tier: unit.access_tier,
    required_tier: null,
    unit: {
      ...unit,
      activities: unlockedActivities,
    },
  };
}
