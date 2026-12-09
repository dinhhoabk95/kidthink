import type { CatalogValidationIssue } from "#src/catalog/validation-issue";
import type { Activity, LearningUnit } from "#src/schema/activity";
import {
  ACCESS_TIER_RANK,
  type ActivityKindKey,
  type UnitPhase,
} from "#src/schema/primitives";
import type { AgeStageDefinition } from "#src/schema/registry";

const PHASE_RANK: Record<UnitPhase, number> = {
  discover: 0,
  "play-create": 1,
  "apply-reflect": 2,
};

/**
 * Luật cấp unit dùng chung cho `validateCatalog()` (toàn catalog) và
 * `auditThemeCoverage()` (theo chủ đề): UNIT_PHASE_ORDER, UNIT_STAGE_MISMATCH,
 * UNIT_TIER_BELOW_ACTIVITY, UNIT_MINUTES_MISMATCH, UNIT_MINUTES_OVER_SESSION.
 * Activity không tồn tại bị bỏ qua (đã có ORPHAN_ACTIVITY).
 */
export function collectUnitRuleIssues(
  unit: LearningUnit,
  basePath: string,
  activityByKey: ReadonlyMap<string, Activity>,
  ageStages: readonly AgeStageDefinition[],
  issues: CatalogValidationIssue[]
): void {
  let previousRank = -1;
  let phaseOrderReported = false;
  for (const key of unit.activity_keys) {
    const activity = activityByKey.get(key);
    if (!activity) {
      continue;
    }
    const rank = PHASE_RANK[activity.phase];
    if (rank < previousRank && !phaseOrderReported) {
      phaseOrderReported = true;
      issues.push({
        code: "UNIT_PHASE_ORDER",
        path: `${basePath}.activity_keys`,
        message: `Unit "${unit.key}": phase "${activity.phase}" của activity "${key}" đứng sau phase muộn hơn (thứ tự phải Biết → Nghĩ & Tạo → Sống)`,
      });
    }
    previousRank = Math.max(previousRank, rank);
    if (activity.age_stage !== unit.age_stage) {
      issues.push({
        code: "UNIT_STAGE_MISMATCH",
        path: `${basePath}.activity_keys`,
        message: `Unit "${unit.key}" (nấc "${unit.age_stage}") chứa activity "${key}" thuộc nấc "${activity.age_stage}"`,
      });
    }
    if (
      ACCESS_TIER_RANK[unit.access_tier] <
      ACCESS_TIER_RANK[activity.access_tier]
    ) {
      issues.push({
        code: "UNIT_TIER_BELOW_ACTIVITY",
        path: `${basePath}.access_tier`,
        message: `Unit "${unit.key}" hạng "${unit.access_tier}" thấp hơn activity "${key}" hạng "${activity.access_tier}"`,
      });
    }
  }
  collectUnitMinutesIssues(unit, basePath, activityByKey, ageStages, issues);
}

/**
 * Phút của unit phải đúng bằng tổng phút activity (không tolerance) và không
 * vượt trần `session_minutes_range[1]` của nấc tuổi (phiên học của trẻ).
 */
function collectUnitMinutesIssues(
  unit: LearningUnit,
  basePath: string,
  activityByKey: ReadonlyMap<string, Activity>,
  ageStages: readonly AgeStageDefinition[],
  issues: CatalogValidationIssue[]
): void {
  let total = 0;
  for (const key of unit.activity_keys) {
    const activity = activityByKey.get(key);
    if (activity) {
      total += activity.estimated_minutes;
    }
  }
  if (unit.estimated_minutes !== total) {
    issues.push({
      code: "UNIT_MINUTES_MISMATCH",
      path: `${basePath}.estimated_minutes`,
      message: `Unit "${unit.key}" khai ${unit.estimated_minutes} phút nhưng tổng activity là ${total} phút`,
    });
  }
  const stage = ageStages.find((entry) => entry.key === unit.age_stage);
  if (stage && total > stage.session_minutes_range[1]) {
    issues.push({
      code: "UNIT_MINUTES_OVER_SESSION",
      path: `${basePath}.activity_keys`,
      message: `Unit "${unit.key}" (nấc "${unit.age_stage}") tổng ${total} phút vượt trần phiên ${stage.session_minutes_range[1]} phút`,
    });
  }
}

const KIND_REQUIRED_PHASE: Readonly<
  Partial<Record<ActivityKindKey, UnitPhase>>
> = {
  "explore-card": "discover",
  "milestone-check": "apply-reflect",
};

/**
 * KIND_PHASE_MISMATCH: explore-card luôn thuộc phase `discover`,
 * milestone-check luôn thuộc phase `apply-reflect`.
 */
export function collectKindPhaseIssues(
  activity: Activity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  const required = KIND_REQUIRED_PHASE[activity.kind];
  if (required && activity.phase !== required) {
    issues.push({
      code: "KIND_PHASE_MISMATCH",
      path: `${basePath}.phase`,
      message: `Activity "${activity.key}" loại "${activity.kind}" phải ở phase "${required}" (đang là "${activity.phase}")`,
    });
  }
}

/**
 * REAL_WORLD_DURATION_MISMATCH: UI hiển thị `payload.duration_minutes`, nên
 * nó phải đúng bằng `estimated_minutes` (nguồn của tổng phút unit).
 */
export function collectRealWorldDurationIssues(
  activity: Activity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  if (
    activity.kind === "real-world" &&
    activity.payload.duration_minutes !== activity.estimated_minutes
  ) {
    issues.push({
      code: "REAL_WORLD_DURATION_MISMATCH",
      path: `${basePath}.payload.duration_minutes`,
      message: `real-world "${activity.key}" khai ${activity.payload.duration_minutes} phút trong payload nhưng estimated_minutes là ${activity.estimated_minutes}`,
    });
  }
}
