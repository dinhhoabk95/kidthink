import {
  type AccessTier,
  type ActivityKindMetadata,
  type AgeStageDefinition,
  type AgeStageKey,
  CURRICULUM_CATALOG,
  type DispositionDefinition,
  type DomainDefinition,
  getUnit,
  type HydratedLearningUnit,
  listCatalogByFilter,
  type ProgramBlueprint,
  type StrippedLearningUnit,
  stripUnitForAccessTier,
  stripUnitMetadata,
  type ThemeDefinition,
} from "@mindkid/curriculum";
import { NotFoundError } from "@mindkid/errors";

export interface GuestCurriculumCatalogFilter {
  readonly age_stage?: AgeStageKey;
}

export interface GuestCurriculumCatalogResponse {
  readonly programs: readonly ProgramBlueprint[];
  readonly themes: readonly ThemeDefinition[];
  readonly age_stages: readonly AgeStageDefinition[];
  readonly domains: readonly DomainDefinition[];
  readonly dispositions: readonly DispositionDefinition[];
  readonly activity_kinds: readonly ActivityKindMetadata[];
  readonly sample_free_units: readonly HydratedLearningUnit[];
  readonly locked_preview_units: readonly StrippedLearningUnit[];
  readonly applied_filter: {
    readonly age_stage: AgeStageKey | null;
  };
}

export type LockedAccessTier = Exclude<AccessTier, "free">;

export type GuestCurriculumUnitResponse =
  | {
      readonly locked: false;
      readonly access_tier: "free";
      readonly required_tier: null;
      readonly unit: HydratedLearningUnit;
    }
  | {
      readonly locked: true;
      readonly access_tier: LockedAccessTier;
      readonly required_tier: LockedAccessTier;
      readonly unit: StrippedLearningUnit;
    };

export function getGuestCurriculumCatalog(
  filter: GuestCurriculumCatalogFilter = {}
): GuestCurriculumCatalogResponse {
  const matchingUnits = listCatalogByFilter(
    filter.age_stage ? { age_stage: filter.age_stage } : {}
  );

  const sampleFreeUnits: HydratedLearningUnit[] = [];
  const lockedPreviewUnits: StrippedLearningUnit[] = [];

  for (const unit of matchingUnits) {
    if (unit.access_tier === "free") {
      const checked = stripUnitForAccessTier(
        unit,
        CURRICULUM_CATALOG.activities,
        "free"
      );
      if (!checked.locked) {
        sampleFreeUnits.push(checked.unit);
      }
    } else {
      lockedPreviewUnits.push(
        stripUnitMetadata(unit, CURRICULUM_CATALOG.activities)
      );
    }
  }

  return {
    programs: [...CURRICULUM_CATALOG.programs],
    themes: [...CURRICULUM_CATALOG.themes],
    age_stages: [...CURRICULUM_CATALOG.age_stages],
    domains: [...CURRICULUM_CATALOG.domains],
    dispositions: [...CURRICULUM_CATALOG.dispositions],
    activity_kinds: [...CURRICULUM_CATALOG.activity_kinds],
    sample_free_units: sampleFreeUnits,
    locked_preview_units: lockedPreviewUnits,
    applied_filter: {
      age_stage: filter.age_stage ?? null,
    },
  };
}

export function getGuestCurriculumUnit(
  unitKey: string
): GuestCurriculumUnitResponse {
  const unit = getUnit(unitKey);
  if (!unit) {
    throw new NotFoundError();
  }

  const checked = stripUnitForAccessTier(
    unit,
    CURRICULUM_CATALOG.activities,
    "free"
  );

  if (checked.locked) {
    const lockedTier: LockedAccessTier =
      unit.access_tier === "free" ? "login" : unit.access_tier;
    return {
      locked: true,
      access_tier: lockedTier,
      required_tier: lockedTier,
      unit: checked.unit,
    };
  }

  return {
    locked: false,
    access_tier: "free",
    required_tier: null,
    unit: checked.unit,
  };
}
