import { describe, expect, it } from "vitest";
import {
  type ActivityProgressRecord,
  CURRICULUM_CATALOG,
  computeBalanceMetrics,
  getProgram,
  listCatalogByFilter,
  type ProgramBlueprint,
  ProgramPatchSchema,
  resolveChildPlan,
  stripResolvedPlanUnitForAccessTier,
} from "#src/index";

describe("Seam 1 — resolveChildPlan, computeBalanceMetrics & listCatalogByFilter", () => {
  it("resolves safely when userPatch is null/undefined and computes 1-3 today_units", () => {
    const blueprint = getProgram("pre-k-readiness-5-6");
    expect(blueprint).toBeDefined();
    if (!blueprint) {
      return;
    }

    const plan = resolveChildPlan(blueprint, null, []);
    expect(plan.blueprint_key).toBe("pre-k-readiness-5-6");
    expect(plan.ordered_units.map((entry) => entry.unit.key)).toEqual(
      blueprint.unit_keys
    );
    expect(plan.today_units.length).toBeGreaterThanOrEqual(1);
    expect(plan.today_units.length).toBeLessThanOrEqual(3);
    expect(plan.all_completed).toBe(false);
    expect(plan.ignored_patch_keys).toEqual([]);
  });

  it("merges delta patch operations: hide, reorder, swap activity, add unit, adult notes, and weekly target", () => {
    const blueprint = getProgram("pre-k-readiness-5-6");
    expect(blueprint).toBeDefined();
    if (!blueprint) {
      return;
    }

    const plan = resolveChildPlan(
      blueprint,
      {
        hidden_unit_keys: ["prek-traffic-logic-premium"],
        reordered_unit_keys: [
          "prek-heritage-story-standard",
          "prek-vietnamese-letters-garden",
        ],
        added_unit_keys: ["choi-water-float-sink"],
        swapped_activities: {
          "prek-vietnamese-letters-garden": {
            "prek-garden-explore-card": "choi-water-explore-card",
          },
        },
        adult_notes: {
          "prek-heritage-story-standard":
            "Chuẩn bị đôi thìa gỗ gõ nhịp đồng dao cùng bé.",
        },
        weekly_target: 6,
      },
      []
    );

    expect(plan.weekly_target).toBe(6);
    expect(plan.hidden_unit_keys).toEqual(["prek-traffic-logic-premium"]);
    const reordered = [
      "prek-heritage-story-standard",
      "prek-vietnamese-letters-garden",
    ];
    expect(plan.ordered_units.map((entry) => entry.unit.key)).toEqual([
      ...reordered,
      ...blueprint.unit_keys.filter(
        (key) =>
          key !== "prek-traffic-logic-premium" && !reordered.includes(key)
      ),
      "choi-water-float-sink",
    ]);

    const addedEntry = plan.ordered_units.find(
      (entry) => entry.unit.key === "choi-water-float-sink"
    );
    expect(addedEntry?.is_added_by_patch).toBe(true);

    const notedEntry = plan.ordered_units.find(
      (entry) => entry.unit.key === "prek-heritage-story-standard"
    );
    expect(notedEntry?.adult_note).toBe(
      "Chuẩn bị đôi thìa gỗ gõ nhịp đồng dao cùng bé."
    );

    const swappedUnit = plan.ordered_units.find(
      (entry) => entry.unit.key === "prek-vietnamese-letters-garden"
    );
    expect(swappedUnit?.activities[0]?.is_swapped).toBe(true);
    expect(swappedUnit?.activities[0]?.activity.key).toBe(
      "choi-water-explore-card"
    );
    expect(swappedUnit?.activities[0]?.original_activity_key).toBe(
      "prek-garden-explore-card"
    );
  });

  it("ignores removed/stale catalog keys in patch safely and appends new blueprint units automatically", () => {
    const base = getProgram("mam-discovery-3-4");
    expect(base).toBeDefined();
    if (!base) {
      return;
    }

    const upgradedBlueprint: ProgramBlueprint = {
      ...base,
      unit_keys: [...base.unit_keys, "choi-water-float-sink"],
    };

    const plan = resolveChildPlan(
      upgradedBlueprint,
      {
        hidden_unit_keys: ["deleted-legacy-unit"],
        reordered_unit_keys: [
          "mam-body-senses-login",
          "removed-unit-from-old-catalog",
          "mam-animals-voices",
        ],
        added_unit_keys: ["non-existent-added-unit"],
        swapped_activities: {
          "mam-animals-voices": {
            "mam-animals-explore-card": "deleted-activity-key",
          },
          "removed-unit-key": {
            "a-old": "b-old",
          },
        },
        adult_notes: {
          "removed-note-unit": "Ghi chú cũ không còn unit",
        },
      },
      []
    );

    expect(plan.ordered_units.map((entry) => entry.unit.key)).toEqual([
      "mam-body-senses-login",
      "mam-animals-voices",
      ...base.unit_keys.filter(
        (key) => key !== "mam-body-senses-login" && key !== "mam-animals-voices"
      ),
      "choi-water-float-sink",
    ]);

    const animalsUnit = plan.ordered_units.find(
      (entry) => entry.unit.key === "mam-animals-voices"
    );
    expect(animalsUnit?.activities[0]?.activity.key).toBe(
      "mam-animals-explore-card"
    );
    expect(animalsUnit?.activities[0]?.is_swapped).toBe(false);

    expect(plan.ignored_patch_keys.length).toBeGreaterThanOrEqual(5);
  });

  it("advances today_units based on child progress and reports all_completed when done", () => {
    const blueprint = getProgram("pre-k-readiness-5-6");
    expect(blueprint).toBeDefined();
    if (!blueprint) {
      return;
    }

    const firstUnitProgress: readonly ActivityProgressRecord[] = [
      {
        unit_key: "prek-vietnamese-letters-garden",
        activity_key: "prek-garden-explore-card",
        status: "completed",
        completed_count: 1,
      },
      {
        unit_key: "prek-vietnamese-letters-garden",
        activity_key: "prek-sprout-jar-real-world",
        status: "completed",
        completed_count: 1,
      },
    ];

    const midPlan = resolveChildPlan(blueprint, null, firstUnitProgress, {
      today_limit: 2,
    });
    expect(midPlan.ordered_units[0]?.status).toBe("completed");
    expect(midPlan.today_units.map((entry) => entry.unit.key)).toEqual(
      blueprint.unit_keys.slice(1, 3)
    );
    expect(midPlan.all_completed).toBe(false);

    const allProgress: readonly ActivityProgressRecord[] = [
      ...firstUnitProgress,
      ...blueprint.unit_keys.flatMap((unitKey) =>
        (
          CURRICULUM_CATALOG.units.find((unit) => unit.key === unitKey)
            ?.activity_keys ?? []
        ).map(
          (activityKey): ActivityProgressRecord => ({
            unit_key: unitKey,
            activity_key: activityKey,
            status: "completed",
            completed_count: 1,
          })
        )
      ),
      {
        unit_key: "prek-heritage-story-standard",
        activity_key: "prek-heritage-story-rhyme",
        status: "completed",
        completed_count: 1,
      },
      {
        unit_key: "prek-heritage-story-standard",
        activity_key: "prek-heritage-folk-real-world",
        status: "completed",
        completed_count: 1,
      },
      {
        unit_key: "prek-traffic-logic-premium",
        activity_key: "prek-traffic-explore-card",
        status: "completed",
        completed_count: 1,
      },
      {
        unit_key: "prek-traffic-logic-premium",
        activity_key: "prek-traffic-sign-real-world",
        status: "completed",
        completed_count: 1,
      },
    ];

    const donePlan = resolveChildPlan(blueprint, null, allProgress);
    expect(donePlan.all_completed).toBe(true);
    expect(donePlan.today_units).toHaveLength(1);
  });

  it("computes balance metrics and emits non-blocking advisory warnings for empty or skewed plans", () => {
    const emptyBalance = computeBalanceMetrics([]);
    expect(emptyBalance.total_units).toBe(0);
    expect(
      emptyBalance.warnings.some((warning) => warning.code === "EMPTY_PLAN")
    ).toBe(true);

    const skewedBalance = computeBalanceMetrics([
      {
        domain_keys: ["mathematics"],
        disposition_keys: ["persistence"],
        activity_keys: ["prek-sprout-jar-real-world"],
      },
      {
        domain_keys: ["mathematics"],
        disposition_keys: ["persistence"],
        activity_keys: ["prek-sprout-jar-real-world"],
      },
      {
        domain_keys: ["mathematics"],
        disposition_keys: ["curiosity"],
        activity_keys: ["prek-sprout-jar-real-world"],
      },
    ]);
    expect(skewedBalance.domain_counts.mathematics).toBe(3);
    expect(
      skewedBalance.warnings.some(
        (warning) =>
          warning.code === "DOMAIN_IMBALANCE" &&
          warning.domain_key === "mathematics"
      )
    ).toBe(true);

    const fullBalance = computeBalanceMetrics(CURRICULUM_CATALOG.units);
    expect(fullBalance.total_units).toBe(CURRICULUM_CATALOG.units.length);
    expect(fullBalance.covered_domain_count).toBeGreaterThanOrEqual(5);
  });

  it("filters catalog units by age_stage, access_tier, theme_key, domain_key, ring, activity_kind, and program_key", () => {
    const units = CURRICULUM_CATALOG.units;
    const keysOf = (list: readonly { readonly key: string }[]): string[] =>
      list.map((unit) => unit.key);

    const freeKeys = keysOf(
      units.filter((unit) => unit.access_tier === "free")
    );
    expect(freeKeys.length).toBeGreaterThan(0);
    expect(keysOf(listCatalogByFilter({ access_tier: "free" }))).toEqual(
      freeKeys
    );

    const toddlerFreeKeys = keysOf(
      units.filter(
        (unit) =>
          unit.age_stage === "toddler-2-3" && unit.access_tier === "free"
      )
    );
    expect(toddlerFreeKeys.length).toBeGreaterThan(0);
    expect(
      keysOf(
        listCatalogByFilter({ age_stage: "toddler-2-3", access_tier: "free" })
      )
    ).toEqual(toddlerFreeKeys);

    const ringOneThemeKeys = new Set(
      CURRICULUM_CATALOG.themes
        .filter((theme) => theme.ring === 1)
        .map((theme) => theme.key)
    );
    expect(keysOf(listCatalogByFilter({ ring: 1 }))).toEqual(
      keysOf(units.filter((unit) => ringOneThemeKeys.has(unit.theme_key)))
    );

    const familyKeys = keysOf(
      units.filter((unit) => unit.theme_key === "family-home")
    );
    expect(familyKeys.length).toBeGreaterThan(0);
    expect(keysOf(listCatalogByFilter({ theme_key: "family-home" }))).toEqual(
      familyKeys
    );

    const mathKeys = keysOf(
      units.filter((unit) => unit.domain_keys.includes("mathematics"))
    );
    expect(mathKeys.length).toBeGreaterThan(0);
    expect(keysOf(listCatalogByFilter({ domain_key: "mathematics" }))).toEqual(
      mathKeys
    );

    const activityByKey = new Map(
      CURRICULUM_CATALOG.activities.map((activity) => [activity.key, activity])
    );
    const storyKeys = keysOf(
      units.filter((unit) =>
        unit.activity_keys.some(
          (activityKey) =>
            activityByKey.get(activityKey)?.kind === "story-rhyme"
        )
      )
    );
    expect(storyKeys).toEqual(
      expect.arrayContaining([
        "prek-heritage-story-standard",
        "toddler-think-story-duck",
        "mam-think-puzzle-rhyme",
        "choi-think-garden-moon",
        "prek-think-robot-grid",
      ])
    );
    expect(
      keysOf(listCatalogByFilter({ activity_kind: "story-rhyme" }))
    ).toEqual(storyKeys);

    const toddlerProgram = getProgram("toddler-rhythm-2-3");
    expect(toddlerProgram).toBeDefined();
    if (!toddlerProgram) {
      return;
    }
    const programKeys = keysOf(
      units.filter((unit) => toddlerProgram.unit_keys.includes(unit.key))
    );
    expect(programKeys).toEqual(
      expect.arrayContaining(["toddler-family-sounds", "mam-body-senses-login"])
    );
    expect(
      keysOf(listCatalogByFilter({ program_key: "toddler-rhythm-2-3" }))
    ).toEqual(programKeys);
    expect(listCatalogByFilter({ program_key: "unknown-program" })).toEqual([]);
  });

  it("validates ProgramPatchSchema defaults, slug keys, adult_notes length, and weekly_target bounds", () => {
    const emptyParsed = ProgramPatchSchema.parse({});
    expect(emptyParsed).toEqual({
      hidden_unit_keys: [],
      reordered_unit_keys: [],
      swapped_activities: {},
      added_unit_keys: [],
      adult_notes: {},
    });

    const validFull = ProgramPatchSchema.safeParse({
      hidden_unit_keys: ["prek-traffic-logic-premium"],
      reordered_unit_keys: ["prek-heritage-story-standard"],
      swapped_activities: {
        "prek-vietnamese-letters-garden": {
          "prek-garden-explore-card": "choi-water-explore-card",
        },
      },
      added_unit_keys: ["choi-water-float-sink"],
      adult_notes: {
        "prek-heritage-story-standard": "Đọc chậm cùng bé trước giờ ngủ.",
      },
      weekly_target: 7,
    });
    expect(validFull.success).toBe(true);

    expect(
      ProgramPatchSchema.safeParse({
        hidden_unit_keys: ["Invalid_Slug!"],
      }).success
    ).toBe(false);

    expect(
      ProgramPatchSchema.safeParse({
        adult_notes: {
          "prek-heritage-story-standard": "a".repeat(501),
        },
      }).success
    ).toBe(false);

    expect(ProgramPatchSchema.safeParse({ weekly_target: 0 }).success).toBe(
      false
    );
    expect(ProgramPatchSchema.safeParse({ weekly_target: 15 }).success).toBe(
      false
    );
  });

  it("tracks swapped activity progress, hides all units with EMPTY_PLAN warning, and inherits blueprint updates", () => {
    const blueprint = getProgram("pre-k-readiness-5-6");
    expect(blueprint).toBeDefined();
    if (!blueprint) {
      return;
    }

    const swappedPlan = resolveChildPlan(
      blueprint,
      {
        hidden_unit_keys: ["prek-traffic-logic-premium"],
        reordered_unit_keys: [
          "prek-heritage-story-standard",
          "prek-vietnamese-letters-garden",
        ],
        added_unit_keys: ["choi-water-float-sink"],
        swapped_activities: {
          "prek-vietnamese-letters-garden": {
            "prek-garden-explore-card": "choi-water-explore-card",
          },
        },
        adult_notes: {
          "prek-heritage-story-standard": "Chuẩn bị thẻ chữ cái.",
        },
      },
      [
        {
          unit_key: "prek-vietnamese-letters-garden",
          activity_key: "choi-water-explore-card",
          status: "completed",
          completed_count: 1,
        },
      ]
    );

    const swappedUnit = swappedPlan.ordered_units.find(
      (entry) => entry.unit.key === "prek-vietnamese-letters-garden"
    );
    expect(swappedUnit?.status).toBe("in_progress");
    expect(swappedUnit?.completed_activity_count).toBe(1);
    expect(swappedUnit?.activities[0]?.status).toBe("completed");
    expect(swappedUnit?.activities[0]?.activity.key).toBe(
      "choi-water-explore-card"
    );

    const hiddenAllPlan = resolveChildPlan(
      blueprint,
      {
        hidden_unit_keys: [...blueprint.unit_keys],
      },
      []
    );
    expect(hiddenAllPlan.ordered_units).toHaveLength(0);
    expect(hiddenAllPlan.today_units).toHaveLength(0);
    expect(
      hiddenAllPlan.balance.warnings.some(
        (warning) => warning.code === "EMPTY_PLAN"
      )
    ).toBe(true);

    const modifiedBlueprint: ProgramBlueprint = {
      ...blueprint,
      unit_keys: ["prek-vietnamese-letters-garden", "choi-water-float-sink"],
    };
    const inheritedPlan = resolveChildPlan(
      modifiedBlueprint,
      {
        hidden_unit_keys: ["prek-traffic-logic-premium"],
        reordered_unit_keys: ["prek-heritage-story-standard"],
      },
      []
    );
    expect(inheritedPlan.ordered_units.map((entry) => entry.unit.key)).toEqual([
      "prek-vietnamese-letters-garden",
      "choi-water-float-sink",
    ]);
    expect(inheritedPlan.ignored_patch_keys).toContain(
      "reordered_unit_keys:prek-heritage-story-standard"
    );
  });

  it("strips resolved plan units by access tier including swapped activities", () => {
    const blueprint = getProgram("pre-k-readiness-5-6");
    expect(blueprint).toBeDefined();
    if (!blueprint) {
      return;
    }

    const plan = resolveChildPlan(
      blueprint,
      {
        swapped_activities: {
          "prek-vietnamese-letters-garden": {
            "prek-garden-explore-card": "prek-traffic-explore-card",
          },
        },
      },
      []
    );

    const freeUnitWithPremiumSwap = plan.ordered_units.find(
      (entry) => entry.unit.key === "prek-vietnamese-letters-garden"
    );
    expect(freeUnitWithPremiumSwap).toBeDefined();
    if (!freeUnitWithPremiumSwap) {
      return;
    }

    const authorized = stripResolvedPlanUnitForAccessTier(
      freeUnitWithPremiumSwap,
      "premium"
    );
    expect(authorized.locked).toBe(false);
    expect(authorized.unit.activities.map((activity) => activity.key)).toEqual([
      "prek-traffic-explore-card",
      "prek-sprout-jar-real-world",
    ]);

    const lowerTier = stripResolvedPlanUnitForAccessTier(
      freeUnitWithPremiumSwap,
      "free"
    );
    expect(lowerTier.locked).toBe(false);
    expect(lowerTier.unit.activities.map((activity) => activity.key)).toEqual([
      "prek-sprout-jar-real-world",
    ]);

    const premiumUnit = plan.ordered_units.find(
      (entry) => entry.unit.key === "prek-traffic-logic-premium"
    );
    expect(premiumUnit).toBeDefined();
    if (!premiumUnit) {
      return;
    }

    const lockedResult = stripResolvedPlanUnitForAccessTier(
      premiumUnit,
      "free"
    );
    expect(lockedResult.locked).toBe(true);
    expect(lockedResult.required_tier).toBe("premium");
  });
});
