import { CURRICULUM_CATALOG } from "#src/catalog/registry";
import {
  collectKindPhaseIssues,
  collectRealWorldDurationIssues,
  collectUnitRuleIssues,
} from "#src/catalog/unit-rules";
import {
  validateLiteracyTargetUniqueness,
  validateMilestoneSkillKeyUniqueness,
  validatePlayerActivityPayloads,
} from "#src/catalog/validate-player-payloads";
import type { CatalogValidationIssue } from "#src/catalog/validation-issue";
import {
  type Activity,
  type CurriculumCatalog,
  CurriculumCatalogSchema,
  type LearningUnit,
} from "#src/schema/activity";
import {
  ACTIVITY_KIND_KEYS,
  AGE_STAGE_KEYS,
  DISPOSITION_KEYS,
  DOMAIN_KEYS,
  PROGRAM_KEYS,
  THEME_KEYS,
} from "#src/schema/primitives";
import type {
  AgeStageDefinition,
  DomainDefinition,
  ProgramBlueprint,
  ThemeDefinition,
} from "#src/schema/registry";

export type { CatalogValidationIssue } from "#src/catalog/validation-issue";

export interface CatalogValidationResult {
  readonly ok: boolean;
  readonly issues: readonly CatalogValidationIssue[];
}

interface RegistryIndex {
  readonly ageStageKeys: ReadonlySet<string>;
  readonly domainKeys: ReadonlySet<string>;
  readonly dispositionKeys: ReadonlySet<string>;
  readonly themeKeys: ReadonlySet<string>;
  readonly activityKindKeys: ReadonlySet<string>;
  readonly activityKeys: ReadonlySet<string>;
  readonly unitKeys: ReadonlySet<string>;
  readonly ageStageByKey: ReadonlyMap<string, AgeStageDefinition>;
  readonly domainByKey: ReadonlyMap<string, DomainDefinition>;
}

function collectDuplicateKeys(
  items: readonly { readonly key: string }[],
  collectionName: string,
  issues: CatalogValidationIssue[]
): Set<string> {
  const seen = new Set<string>();
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item) {
      continue;
    }
    if (seen.has(item.key)) {
      issues.push({
        code: "DUPLICATE_KEY",
        path: `${collectionName}[${i}].key`,
        message: `Trùng khóa "${item.key}" trong ${collectionName}`,
      });
    } else {
      seen.add(item.key);
    }
  }
  return seen;
}

function checkRequiredRegistryKeys(
  actualKeys: ReadonlySet<string>,
  requiredKeys: readonly string[],
  collectionName: string,
  issues: CatalogValidationIssue[]
): void {
  for (const requiredKey of requiredKeys) {
    if (!actualKeys.has(requiredKey)) {
      issues.push({
        code: "MISSING_REGISTRY_ENTRY",
        path: collectionName,
        message: `Thiếu mục chuẩn "${requiredKey}" trong ${collectionName}`,
      });
    }
  }
}

function validateCognitiveCeiling(
  activity: Activity,
  basePath: string,
  stage: AgeStageDefinition,
  issues: CatalogValidationIssue[]
): void {
  const load = activity.cognitive_load;
  const checks: readonly {
    readonly actual: number;
    readonly max: number;
    readonly field: string;
    readonly label: string;
  }[] = [
    {
      actual: load.object_count,
      max: stage.max_objects,
      field: "object_count",
      label: "Số vật thể",
    },
    {
      actual: load.criteria_count,
      max: stage.max_criteria,
      field: "criteria_count",
      label: "Số tiêu chí",
    },
    {
      actual: load.step_count,
      max: stage.max_steps,
      field: "step_count",
      label: "Số bước",
    },
    {
      actual: load.difficulty,
      max: stage.max_difficulty,
      field: "difficulty",
      label: "Độ khó",
    },
  ];

  for (const check of checks) {
    if (check.actual > check.max) {
      issues.push({
        code: "COGNITIVE_CEILING_EXCEEDED",
        path: `${basePath}.cognitive_load.${check.field}`,
        message: `${check.label} (${check.actual}) vượt trần ${check.max} của nấc "${stage.key}"`,
      });
    }
  }
}

function validateExploreCardKeys(
  activity: Activity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  if (activity.kind !== "explore-card") {
    return;
  }
  const cardKeys = new Set<string>();
  for (let c = 0; c < activity.payload.cards.length; c++) {
    const card = activity.payload.cards[c];
    if (!card) {
      continue;
    }
    if (cardKeys.has(card.card_key)) {
      issues.push({
        code: "DUPLICATE_KEY",
        path: `${basePath}.payload.cards[${c}].card_key`,
        message: `Trùng card_key "${card.card_key}" trong explore-card "${activity.key}"`,
      });
    }
    cardKeys.add(card.card_key);
  }
}

function validateActivity(
  activity: Activity,
  index: number,
  registry: RegistryIndex,
  issues: CatalogValidationIssue[]
): void {
  const basePath = `activities[${index}] (${activity.key})`;

  if (!registry.activityKindKeys.has(activity.kind)) {
    issues.push({
      code: "ORPHAN_ACTIVITY_KIND",
      path: `${basePath}.kind`,
      message: `Thể loại "${activity.kind}" không tồn tại trong registry activity_kinds`,
    });
  }

  const domain = registry.domainByKey.get(activity.domain_key);
  if (!domain) {
    issues.push({
      code: "ORPHAN_DOMAIN",
      path: `${basePath}.domain_key`,
      message: `Nhóm nội dung "${activity.domain_key}" không tồn tại`,
    });
  } else if (
    !domain.strands.some((strand) => strand.key === activity.strand_key)
  ) {
    issues.push({
      code: "ORPHAN_STRAND",
      path: `${basePath}.strand_key`,
      message: `Mạch kỹ năng "${activity.strand_key}" không thuộc nhóm "${activity.domain_key}"`,
    });
  }

  for (const dispositionKey of activity.disposition_keys) {
    if (!registry.dispositionKeys.has(dispositionKey)) {
      issues.push({
        code: "ORPHAN_DISPOSITION",
        path: `${basePath}.disposition_keys`,
        message: `Phẩm chất "${dispositionKey}" không tồn tại trong registry`,
      });
    }
  }

  const stage = registry.ageStageByKey.get(activity.age_stage);
  if (stage) {
    validateCognitiveCeiling(activity, basePath, stage, issues);
  } else {
    issues.push({
      code: "ORPHAN_AGE_STAGE",
      path: `${basePath}.age_stage`,
      message: `Nấc tuổi "${activity.age_stage}" không tồn tại trong registry`,
    });
  }

  validateExploreCardKeys(activity, basePath, issues);
  validatePlayerActivityPayloads(activity, basePath, stage, issues);
}

function validateTheme(
  theme: ThemeDefinition,
  index: number,
  registry: RegistryIndex,
  issues: CatalogValidationIssue[]
): void {
  for (const stageKey of theme.age_stages) {
    if (!registry.ageStageKeys.has(stageKey)) {
      issues.push({
        code: "ORPHAN_AGE_STAGE",
        path: `themes[${index}].age_stages`,
        message: `Chủ đề "${theme.key}" trỏ tới nấc tuổi không tồn tại "${stageKey}"`,
      });
    }
  }
  for (const domainKey of theme.primary_domains) {
    if (!registry.domainKeys.has(domainKey)) {
      issues.push({
        code: "ORPHAN_DOMAIN",
        path: `themes[${index}].primary_domains`,
        message: `Chủ đề "${theme.key}" trỏ tới nhóm nội dung không tồn tại "${domainKey}"`,
      });
    }
  }
}

function validateUnit(
  unit: LearningUnit,
  index: number,
  registry: RegistryIndex,
  issues: CatalogValidationIssue[]
): void {
  const basePath = `units[${index}] (${unit.key})`;

  if (!registry.themeKeys.has(unit.theme_key)) {
    issues.push({
      code: "ORPHAN_THEME",
      path: `${basePath}.theme_key`,
      message: `Chủ đề "${unit.theme_key}" không tồn tại trong registry`,
    });
  }
  if (!registry.ageStageKeys.has(unit.age_stage)) {
    issues.push({
      code: "ORPHAN_AGE_STAGE",
      path: `${basePath}.age_stage`,
      message: `Nấc tuổi "${unit.age_stage}" không tồn tại trong registry`,
    });
  }
  if (!registry.domainKeys.has(unit.primary_domain_key)) {
    issues.push({
      code: "ORPHAN_DOMAIN",
      path: `${basePath}.primary_domain_key`,
      message: `Nhóm nội dung chính "${unit.primary_domain_key}" không tồn tại`,
    });
  }
  for (const domainKey of unit.domain_keys) {
    if (!registry.domainKeys.has(domainKey)) {
      issues.push({
        code: "ORPHAN_DOMAIN",
        path: `${basePath}.domain_keys`,
        message: `Nhóm nội dung "${domainKey}" không tồn tại`,
      });
    }
  }
  for (const dispositionKey of unit.disposition_keys) {
    if (!registry.dispositionKeys.has(dispositionKey)) {
      issues.push({
        code: "ORPHAN_DISPOSITION",
        path: `${basePath}.disposition_keys`,
        message: `Phẩm chất "${dispositionKey}" không tồn tại`,
      });
    }
  }

  const seenActivities = new Set<string>();
  for (const activityKey of unit.activity_keys) {
    if (!registry.activityKeys.has(activityKey)) {
      issues.push({
        code: "ORPHAN_ACTIVITY",
        path: `${basePath}.activity_keys`,
        message: `Hoạt động "${activityKey}" không tồn tại trong catalog`,
      });
    }
    if (seenActivities.has(activityKey)) {
      issues.push({
        code: "DUPLICATE_UNIT_ACTIVITY",
        path: `${basePath}.activity_keys`,
        message: `Hoạt động "${activityKey}" bị lặp trong unit "${unit.key}"`,
      });
    }
    seenActivities.add(activityKey);
  }
}

function validateProgram(
  program: ProgramBlueprint,
  index: number,
  registry: RegistryIndex,
  issues: CatalogValidationIssue[]
): void {
  const basePath = `programs[${index}] (${program.key})`;

  for (const stageKey of program.recommended_age_stages) {
    if (!registry.ageStageKeys.has(stageKey)) {
      issues.push({
        code: "ORPHAN_AGE_STAGE",
        path: `${basePath}.recommended_age_stages`,
        message: `Khung "${program.key}" trỏ tới nấc tuổi không tồn tại "${stageKey}"`,
      });
    }
  }

  const seenUnits = new Set<string>();
  for (const unitKey of program.unit_keys) {
    if (!registry.unitKeys.has(unitKey)) {
      issues.push({
        code: "ORPHAN_UNIT",
        path: `${basePath}.unit_keys`,
        message: `Khung "${program.key}" tham chiếu unit không tồn tại "${unitKey}"`,
      });
    }
    if (seenUnits.has(unitKey)) {
      issues.push({
        code: "DUPLICATE_PROGRAM_UNIT",
        path: `${basePath}.unit_keys`,
        message: `Unit "${unitKey}" bị lặp trong khung "${program.key}"`,
      });
    }
    seenUnits.add(unitKey);
  }
}

function buildRegistryIndex(
  catalog: CurriculumCatalog,
  issues: CatalogValidationIssue[]
): RegistryIndex {
  const ageStageKeys = collectDuplicateKeys(
    catalog.age_stages,
    "age_stages",
    issues
  );
  const domainKeys = collectDuplicateKeys(catalog.domains, "domains", issues);
  const dispositionKeys = collectDuplicateKeys(
    catalog.dispositions,
    "dispositions",
    issues
  );
  const themeKeys = collectDuplicateKeys(catalog.themes, "themes", issues);
  const activityKindKeys = collectDuplicateKeys(
    catalog.activity_kinds,
    "activity_kinds",
    issues
  );
  const programKeys = collectDuplicateKeys(
    catalog.programs,
    "programs",
    issues
  );
  const activityKeys = collectDuplicateKeys(
    catalog.activities,
    "activities",
    issues
  );
  const unitKeys = collectDuplicateKeys(catalog.units, "units", issues);

  checkRequiredRegistryKeys(ageStageKeys, AGE_STAGE_KEYS, "age_stages", issues);
  checkRequiredRegistryKeys(domainKeys, DOMAIN_KEYS, "domains", issues);
  checkRequiredRegistryKeys(
    dispositionKeys,
    DISPOSITION_KEYS,
    "dispositions",
    issues
  );
  checkRequiredRegistryKeys(themeKeys, THEME_KEYS, "themes", issues);
  checkRequiredRegistryKeys(
    activityKindKeys,
    ACTIVITY_KIND_KEYS,
    "activity_kinds",
    issues
  );
  checkRequiredRegistryKeys(programKeys, PROGRAM_KEYS, "programs", issues);

  for (let i = 0; i < catalog.domains.length; i++) {
    const domain = catalog.domains[i];
    if (domain) {
      collectDuplicateKeys(domain.strands, `domains[${i}].strands`, issues);
    }
  }

  return {
    ageStageKeys,
    domainKeys,
    dispositionKeys,
    themeKeys,
    activityKindKeys,
    activityKeys,
    unitKeys,
    ageStageByKey: new Map(
      catalog.age_stages.map((stage) => [stage.key, stage])
    ),
    domainByKey: new Map(catalog.domains.map((domain) => [domain.key, domain])),
  };
}

export function validateCatalog(
  input: CurriculumCatalog = CURRICULUM_CATALOG
): CatalogValidationResult {
  const issues: CatalogValidationIssue[] = [];

  const parsed = CurriculumCatalogSchema.safeParse(input);
  if (!parsed.success) {
    for (const zodIssue of parsed.error.issues) {
      issues.push({
        code: "ZOD_SCHEMA_ERROR",
        path: zodIssue.path.map(String).join(".") || "root",
        message: zodIssue.message,
      });
    }
    return { ok: false, issues };
  }

  const catalog = parsed.data;
  const registry = buildRegistryIndex(catalog, issues);

  catalog.themes.forEach((theme, index) => {
    validateTheme(theme, index, registry, issues);
  });
  catalog.activities.forEach((activity, index) => {
    validateActivity(activity, index, registry, issues);
    collectKindPhaseIssues(activity, `activities[${index}]`, issues);
    collectRealWorldDurationIssues(activity, `activities[${index}]`, issues);
  });
  validateMilestoneSkillKeyUniqueness(catalog.activities, issues);
  validateLiteracyTargetUniqueness(catalog.activities, issues);
  const activityByKey = new Map(
    catalog.activities.map((activity) => [activity.key, activity])
  );
  catalog.units.forEach((unit, index) => {
    validateUnit(unit, index, registry, issues);
    collectUnitRuleIssues(
      unit,
      `units[${index}] (${unit.key})`,
      activityByKey,
      catalog.age_stages,
      issues
    );
  });
  catalog.programs.forEach((program, index) => {
    validateProgram(program, index, registry, issues);
  });

  return {
    ok: issues.length === 0,
    issues,
  };
}
