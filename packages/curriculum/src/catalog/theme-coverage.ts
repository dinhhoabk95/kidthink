import { CURRICULUM_CATALOG } from "#src/catalog/registry";
import { collectUnitRuleIssues } from "#src/catalog/unit-rules";
import type { CatalogValidationIssue } from "#src/catalog/validation-issue";
import type {
  Activity,
  CurriculumCatalog,
  LearningUnit,
} from "#src/schema/activity";
import {
  ACTIVITY_KIND_KEYS,
  type AgeStageKey,
  type ThemeKey,
  UNIT_PHASE_KEYS,
} from "#src/schema/primitives";

const TODDLER_STAGE: AgeStageKey = "toddler-2-3";
const TODDLER_MIX_KINDS: readonly string[] = ["explore-card", "real-world"];
const TODDLER_MIX_MIN_RATIO = 0.6;

interface ThemeScope {
  readonly themeKey: ThemeKey;
  readonly stages: readonly AgeStageKey[];
  readonly units: readonly LearningUnit[];
  readonly activityByKey: ReadonlyMap<string, Activity>;
}

type IssueList = CatalogValidationIssue[];

function unitPath(catalog: CurriculumCatalog, unit: LearningUnit): string {
  return `units[${catalog.units.indexOf(unit)}]`;
}

function resolveActivities(
  scope: ThemeScope,
  units: readonly LearningUnit[]
): Activity[] {
  const seen = new Set<string>();
  const result: Activity[] = [];
  for (const unit of units) {
    for (const key of unit.activity_keys) {
      const activity = scope.activityByKey.get(key);
      if (activity && !seen.has(key)) {
        seen.add(key);
        result.push(activity);
      }
    }
  }
  return result;
}

function checkStages(scope: ThemeScope, issues: IssueList): void {
  for (const stage of scope.stages) {
    if (!scope.units.some((unit) => unit.age_stage === stage)) {
      issues.push({
        code: "THEME_STAGE_MISSING",
        path: `themes[${scope.themeKey}].age_stages`,
        message: `Chủ đề "${scope.themeKey}" chưa có unit nào cho nấc "${stage}"`,
      });
    }
  }
}

function checkKinds(scope: ThemeScope, issues: IssueList): void {
  const kinds = new Set<string>(
    resolveActivities(scope, scope.units).map((activity) => activity.kind)
  );
  for (const kind of ACTIVITY_KIND_KEYS) {
    if (!kinds.has(kind)) {
      issues.push({
        code: "THEME_KIND_MISSING",
        path: `themes[${scope.themeKey}].activities`,
        message: `Chủ đề "${scope.themeKey}" chưa có activity loại "${kind}"`,
      });
    }
  }
}

function checkPhases(scope: ThemeScope, issues: IssueList): void {
  for (const stage of scope.stages) {
    const stageUnits = scope.units.filter((unit) => unit.age_stage === stage);
    if (stageUnits.length === 0) {
      continue;
    }
    const phases = new Set<string>(
      resolveActivities(scope, stageUnits).map((activity) => activity.phase)
    );
    for (const phase of UNIT_PHASE_KEYS) {
      if (!phases.has(phase)) {
        issues.push({
          code: "THEME_PHASE_MISSING",
          path: `themes[${scope.themeKey}].phases[${stage}]`,
          message: `Chủ đề "${scope.themeKey}" nấc "${stage}" chưa có activity ở phase "${phase}"`,
        });
      }
    }
  }
}

function checkUnits(
  scope: ThemeScope,
  catalog: CurriculumCatalog,
  issues: IssueList
): void {
  for (const unit of scope.units) {
    const path = unitPath(catalog, unit);
    collectUnitRuleIssues(
      unit,
      path,
      scope.activityByKey,
      catalog.age_stages,
      issues
    );
  }
}

function checkToddlerMix(scope: ThemeScope, issues: IssueList): void {
  const toddlerUnits = scope.units.filter(
    (unit) => unit.age_stage === TODDLER_STAGE
  );
  const activities = resolveActivities(scope, toddlerUnits);
  if (activities.length === 0) {
    return;
  }
  const mixCount = activities.filter((activity) =>
    TODDLER_MIX_KINDS.includes(activity.kind)
  ).length;
  const ratio = mixCount / activities.length;
  if (ratio < TODDLER_MIX_MIN_RATIO) {
    issues.push({
      code: "TODDLER_MIX_BELOW_MIN",
      path: `themes[${scope.themeKey}].toddler_mix`,
      message: `Chủ đề "${scope.themeKey}" nấc "${TODDLER_STAGE}": explore-card + real-world chỉ ${mixCount}/${activities.length} (${Math.round(ratio * 100)}%), cần ≥ ${TODDLER_MIX_MIN_RATIO * 100}%`,
    });
  }
}

function checkTierMix(scope: ThemeScope, issues: IssueList): void {
  const hasFree = scope.units.some((unit) => unit.access_tier === "free");
  const hasPaidOrLogin = scope.units.some(
    (unit) => unit.access_tier !== "free"
  );
  if (!(hasFree && hasPaidOrLogin)) {
    issues.push({
      code: "THEME_TIER_MIX",
      path: `themes[${scope.themeKey}].access_tier`,
      message: `Chủ đề "${scope.themeKey}" cần ≥ 1 unit free và ≥ 1 unit không free`,
    });
  }
}

export function auditThemeCoverage(
  themeKey: ThemeKey,
  catalog: CurriculumCatalog = CURRICULUM_CATALOG
): readonly CatalogValidationIssue[] {
  const theme = catalog.themes.find((entry) => entry.key === themeKey);
  if (!theme) {
    return [
      {
        code: "ORPHAN_THEME",
        path: `themes[${themeKey}]`,
        message: `Chủ đề "${themeKey}" không tồn tại trong catalog`,
      },
    ];
  }
  const scope: ThemeScope = {
    themeKey,
    stages: theme.age_stages,
    units: catalog.units.filter((unit) => unit.theme_key === themeKey),
    activityByKey: new Map(
      catalog.activities.map((activity) => [activity.key, activity])
    ),
  };
  const issues: IssueList = [];
  checkStages(scope, issues);
  checkKinds(scope, issues);
  checkPhases(scope, issues);
  checkUnits(scope, catalog, issues);
  checkToddlerMix(scope, issues);
  checkTierMix(scope, issues);
  return issues;
}
