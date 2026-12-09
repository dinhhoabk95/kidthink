import { describe, expect, it } from "vitest";
import {
  type Activity,
  type ActivityKindKey,
  auditThemeCoverage,
  type CatalogValidationIssue,
  CURRICULUM_CATALOG,
  type CurriculumCatalog,
  type LearningUnit,
  type ThemeKey,
} from "#src/index";

const RING_1_PART_1_THEMES = [
  "me-body-health",
  "family-home",
  "school-friends-tokkatsu",
  "animals-around",
  "plants-garden",
  "food-nutrition-shokuiku",
] as const;

const THEME: ThemeKey = "me-body-health";

type ActivityPatch = Partial<
  Pick<Activity, "phase" | "age_stage" | "access_tier">
>;
type UnitPatch = Partial<
  Pick<LearningUnit, "age_stage" | "access_tier" | "activity_keys">
>;

// Mỗi activity tổng hợp 1 phút để unit luôn khớp tổng và dưới trần phiên của mọi nấc.
const SYNTHETIC_MINUTES = 1;

function makeActivity(
  kind: ActivityKindKey,
  key: string,
  patch: ActivityPatch
): Activity {
  const template = CURRICULUM_CATALOG.activities.find((a) => a.kind === kind);
  if (!template) {
    throw new Error(`Thiếu activity mẫu kind "${kind}"`);
  }
  return { ...template, key, estimated_minutes: SYNTHETIC_MINUTES, ...patch };
}

function makeUnit(
  key: string,
  activityKeys: readonly string[],
  patch: UnitPatch
): LearningUnit {
  const template = CURRICULUM_CATALOG.units[0];
  if (!template) {
    throw new Error("Catalog không có unit mẫu");
  }
  return {
    ...template,
    key,
    theme_key: THEME,
    activity_keys: [...activityKeys],
    estimated_minutes: activityKeys.length * SYNTHETIC_MINUTES,
    ...patch,
  };
}

function buildCoveredCatalog(): CurriculumCatalog {
  const toddler = { age_stage: "toddler-2-3", access_tier: "free" } as const;
  const mam = { age_stage: "mam-3-4", access_tier: "login" } as const;
  const activities: Activity[] = [
    makeActivity("explore-card", "t-e1", { ...toddler, phase: "discover" }),
    makeActivity("explore-card", "t-e2", { ...toddler, phase: "play-create" }),
    makeActivity("real-world", "t-r1", { ...toddler, phase: "apply-reflect" }),
    makeActivity("story-rhyme", "m-s1", { ...mam, phase: "discover" }),
    makeActivity("think-play", "m-t1", { ...mam, phase: "play-create" }),
    makeActivity("literacy-trace", "m-l1", { ...mam, phase: "apply-reflect" }),
    makeActivity("creative-lab", "m-c1", { ...mam, phase: "discover" }),
    makeActivity("inquiry-dialogue", "m-i1", { ...mam, phase: "play-create" }),
    makeActivity("milestone-check", "m-k1", { ...mam, phase: "apply-reflect" }),
  ];
  const units: LearningUnit[] = [
    makeUnit("syn-toddler", ["t-e1", "t-e2", "t-r1"], toddler),
    makeUnit("syn-mam-a", ["m-s1", "m-t1", "m-l1"], mam),
    makeUnit("syn-mam-b", ["m-c1", "m-i1", "m-k1"], mam),
  ];
  const theme = CURRICULUM_CATALOG.themes.find((t) => t.key === THEME);
  if (!theme) {
    throw new Error(`Thiếu theme "${THEME}"`);
  }
  return {
    ...CURRICULUM_CATALOG,
    themes: [{ ...theme, age_stages: ["toddler-2-3", "mam-3-4"] }],
    activities,
    units,
  };
}

function patchActivity(
  catalog: CurriculumCatalog,
  key: string,
  patch: ActivityPatch
): CurriculumCatalog {
  return {
    ...catalog,
    activities: catalog.activities.map((a) =>
      a.key === key ? { ...a, ...patch } : a
    ),
  };
}

function replaceActivity(
  catalog: CurriculumCatalog,
  replacement: Activity
): CurriculumCatalog {
  return {
    ...catalog,
    activities: catalog.activities.map((a) =>
      a.key === replacement.key ? replacement : a
    ),
  };
}

function patchUnit(
  catalog: CurriculumCatalog,
  key: string,
  patch: UnitPatch
): CurriculumCatalog {
  return {
    ...catalog,
    units: catalog.units.map((u) => (u.key === key ? { ...u, ...patch } : u)),
  };
}

function codesOf(issues: readonly CatalogValidationIssue[]): string[] {
  return issues.map((issue) => issue.code);
}

describe("auditThemeCoverage — luật bao phủ chủ đề", () => {
  it("catalog tổng hợp phủ đủ trả []", () => {
    expect(auditThemeCoverage(THEME, buildCoveredCatalog())).toEqual([]);
  });

  it("THEME_STAGE_MISSING khi một nấc của chủ đề không có unit", () => {
    const base = buildCoveredCatalog();
    const catalog = {
      ...base,
      units: base.units.filter((u) => u.key !== "syn-toddler"),
    };
    expect(codesOf(auditThemeCoverage(THEME, catalog))).toContain(
      "THEME_STAGE_MISSING"
    );
  });

  it("THEME_KIND_MISSING khi chủ đề thiếu một ActivityKind", () => {
    const base = buildCoveredCatalog();
    const catalog = {
      ...base,
      units: base.units.filter((u) => u.key !== "syn-mam-b"),
    };
    const issues = auditThemeCoverage(THEME, catalog);
    expect(codesOf(issues)).toContain("THEME_KIND_MISSING");
    expect(codesOf(issues)).not.toContain("THEME_STAGE_MISSING");
  });

  it("THEME_PHASE_MISSING khi một nấc thiếu phase", () => {
    const catalog = patchActivity(buildCoveredCatalog(), "t-r1", {
      phase: "discover",
    });
    expect(codesOf(auditThemeCoverage(THEME, catalog))).toContain(
      "THEME_PHASE_MISSING"
    );
  });

  it("UNIT_PHASE_ORDER khi phase trong unit bị giảm", () => {
    const catalog = patchUnit(buildCoveredCatalog(), "syn-toddler", {
      activity_keys: ["t-e2", "t-e1", "t-r1"],
    });
    expect(codesOf(auditThemeCoverage(THEME, catalog))).toContain(
      "UNIT_PHASE_ORDER"
    );
  });

  it("UNIT_STAGE_MISMATCH khi activity khác nấc với unit", () => {
    const catalog = patchActivity(buildCoveredCatalog(), "t-e1", {
      age_stage: "mam-3-4",
    });
    expect(codesOf(auditThemeCoverage(THEME, catalog))).toContain(
      "UNIT_STAGE_MISMATCH"
    );
  });

  it("TODDLER_MIX_BELOW_MIN khi explore-card + real-world dưới 60% ở nấc toddler", () => {
    const toddler = { age_stage: "toddler-2-3", access_tier: "free" } as const;
    let catalog = replaceActivity(
      buildCoveredCatalog(),
      makeActivity("story-rhyme", "t-e1", { ...toddler, phase: "discover" })
    );
    catalog = replaceActivity(
      catalog,
      makeActivity("think-play", "t-e2", { ...toddler, phase: "play-create" })
    );
    expect(codesOf(auditThemeCoverage(THEME, catalog))).toContain(
      "TODDLER_MIX_BELOW_MIN"
    );
  });

  it("UNIT_TIER_BELOW_ACTIVITY khi unit free chứa activity trả phí", () => {
    const catalog = patchActivity(buildCoveredCatalog(), "t-e1", {
      access_tier: "login",
    });
    expect(codesOf(auditThemeCoverage(THEME, catalog))).toContain(
      "UNIT_TIER_BELOW_ACTIVITY"
    );
  });

  it("THEME_TIER_MIX khi chủ đề không có unit free", () => {
    const catalog = patchUnit(buildCoveredCatalog(), "syn-toddler", {
      access_tier: "login",
    });
    const codes = codesOf(auditThemeCoverage(THEME, catalog));
    expect(codes).toContain("THEME_TIER_MIX");
  });

  it("THEME_TIER_MIX khi chủ đề chỉ có unit free", () => {
    let catalog = patchUnit(buildCoveredCatalog(), "syn-mam-a", {
      access_tier: "free",
    });
    catalog = patchUnit(catalog, "syn-mam-b", { access_tier: "free" });
    expect(codesOf(auditThemeCoverage(THEME, catalog))).toContain(
      "THEME_TIER_MIX"
    );
  });

  it("ORPHAN_THEME khi chủ đề không tồn tại trong catalog", () => {
    const base = buildCoveredCatalog();
    const catalog = { ...base, themes: [] };
    expect(codesOf(auditThemeCoverage(THEME, catalog))).toEqual([
      "ORPHAN_THEME",
    ]);
  });
});

describe.each(RING_1_PART_1_THEMES)("Vòng 1 phần 1 — %s", (theme) => {
  it("auditThemeCoverage = [] trên catalog thật", () => {
    expect(auditThemeCoverage(theme)).toEqual([]);
  });
});
