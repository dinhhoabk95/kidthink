import { CURRICULUM_CATALOG } from "#src/catalog/registry";
import type {
  Activity,
  CurriculumCatalog,
  LearningUnit,
} from "#src/schema/activity";
import {
  type ActivityKindKey,
  DISPOSITION_KEYS,
  type DispositionKey,
  DOMAIN_KEYS,
  type DomainKey,
} from "#src/schema/primitives";

export interface BalanceWarning {
  readonly code: "EMPTY_PLAN" | "DOMAIN_IMBALANCE";
  readonly message_vi: string;
  readonly domain_key?: DomainKey;
}

export interface BalanceMetrics {
  readonly total_units: number;
  readonly total_activities: number;
  readonly domain_counts: Readonly<Record<DomainKey, number>>;
  readonly disposition_counts: Readonly<Record<DispositionKey, number>>;
  readonly activity_kind_counts: Readonly<Record<ActivityKindKey, number>>;
  readonly covered_domain_count: number;
  readonly covered_disposition_count: number;
  readonly warnings: readonly BalanceWarning[];
}

export interface BalanceUnitInput {
  readonly domain_keys: readonly DomainKey[];
  readonly disposition_keys: readonly DispositionKey[];
  readonly activity_keys: readonly string[];
  readonly activities?: readonly Activity[];
}

const DOMAIN_IMBALANCE_MIN_UNITS = 3;
const DOMAIN_IMBALANCE_SHARE_THRESHOLD = 0.6;

function createZeroDomainCounts(): Record<DomainKey, number> {
  return {
    mathematics: 0,
    "thinking-ef": 0,
    "vietnamese-language": 0,
    "english-play": 0,
    "science-steam": 0,
    "world-culture": 0,
    "music-rhythm": 0,
    "visual-arts": 0,
    "physical-health": 0,
    "sel-life-skills": 0,
  };
}

function createZeroDispositionCounts(): Record<DispositionKey, number> {
  return {
    curiosity: 0,
    "growth-mindset": 0,
    persistence: 0,
    creativity: 0,
    reflectiveness: 0,
    "empathy-agency": 0,
    multiliteracy: 0,
  };
}

function createZeroActivityKindCounts(): Record<ActivityKindKey, number> {
  return {
    "explore-card": 0,
    "story-rhyme": 0,
    "think-play": 0,
    "literacy-trace": 0,
    "creative-lab": 0,
    "inquiry-dialogue": 0,
    "real-world": 0,
    "milestone-check": 0,
  };
}

function resolveActivitiesForBalance(
  unit: LearningUnit | BalanceUnitInput,
  activityByKey: ReadonlyMap<string, Activity>
): readonly Activity[] {
  if ("activities" in unit && unit.activities !== undefined) {
    return unit.activities;
  }
  const resolved: Activity[] = [];
  for (const key of unit.activity_keys) {
    const found = activityByKey.get(key);
    if (found) {
      resolved.push(found);
    }
  }
  return resolved;
}

function buildBalanceWarnings(
  unitCount: number,
  totalDomainTags: number,
  domainCounts: Readonly<Record<DomainKey, number>>,
  catalog: CurriculumCatalog
): BalanceWarning[] {
  if (unitCount === 0) {
    return [
      {
        code: "EMPTY_PLAN",
        message_vi:
          "Lộ trình hiện chưa có bài học nào được bật. Hãy bật lại ít nhất một bài để gợi ý nhịp học cho bé.",
      },
    ];
  }

  if (unitCount < DOMAIN_IMBALANCE_MIN_UNITS || totalDomainTags === 0) {
    return [];
  }

  const warnings: BalanceWarning[] = [];
  for (const domainKey of DOMAIN_KEYS) {
    const share = domainCounts[domainKey] / totalDomainTags;
    if (share > DOMAIN_IMBALANCE_SHARE_THRESHOLD) {
      const domainDef = catalog.domains.find(
        (domain) => domain.key === domainKey
      );
      const domainLabel = domainDef?.short_name_vi ?? domainKey;
      warnings.push({
        code: "DOMAIN_IMBALANCE",
        domain_key: domainKey,
        message_vi: `Lộ trình đang nghiêng nhiều về nhóm "${domainLabel}". Bạn có thể bổ sung thêm nhóm nội dung khác để bé phát triển cân bằng hơn.`,
      });
    }
  }
  return warnings;
}

export function computeBalanceMetrics(
  units: readonly (LearningUnit | BalanceUnitInput)[],
  catalog: CurriculumCatalog = CURRICULUM_CATALOG
): BalanceMetrics {
  const domainCounts = createZeroDomainCounts();
  const dispositionCounts = createZeroDispositionCounts();
  const activityKindCounts = createZeroActivityKindCounts();
  const activityByKey = new Map<string, Activity>(
    catalog.activities.map((activity) => [activity.key, activity])
  );

  let totalActivities = 0;
  let totalDomainTags = 0;

  for (const unit of units) {
    for (const domainKey of unit.domain_keys) {
      domainCounts[domainKey] += 1;
      totalDomainTags += 1;
    }
    for (const dispositionKey of unit.disposition_keys) {
      dispositionCounts[dispositionKey] += 1;
    }

    for (const activity of resolveActivitiesForBalance(unit, activityByKey)) {
      activityKindCounts[activity.kind] += 1;
      totalActivities += 1;
    }
  }

  return {
    total_units: units.length,
    total_activities: totalActivities,
    domain_counts: domainCounts,
    disposition_counts: dispositionCounts,
    activity_kind_counts: activityKindCounts,
    covered_domain_count: DOMAIN_KEYS.filter((key) => domainCounts[key] > 0)
      .length,
    covered_disposition_count: DISPOSITION_KEYS.filter(
      (key) => dispositionCounts[key] > 0
    ).length,
    warnings: buildBalanceWarnings(
      units.length,
      totalDomainTags,
      domainCounts,
      catalog
    ),
  };
}
