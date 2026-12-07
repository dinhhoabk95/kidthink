import { describe, expect, it } from "vitest";
import {
  ACTIVITY_KINDS,
  type Activity,
  ActivitySchema,
  AGE_STAGE_KEYS,
  AGE_STAGES,
  CURRICULUM_CATALOG,
  type CurriculumCatalog,
  DISPOSITIONS,
  DOMAINS,
  getActivity,
  getHydratedUnit,
  getProgram,
  getTheme,
  getUnit,
  PROGRAMS,
  SAMPLE_UNITS,
  stripUnitForAccessTier,
  THEMES,
  validateCatalog,
} from "#src/index";

describe("Seam 1 — @mindkid/curriculum static registry & validateCatalog gate", () => {
  it("validates 100% of default CURRICULUM_CATALOG with zero issues", () => {
    const result = validateCatalog();
    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it("contains complete Blueprint registry counts (4 age stages, 10 domains, 7 dispositions, 30 themes across 3 rings, 8 activity kinds, 8 programs)", () => {
    expect(AGE_STAGES).toHaveLength(4);
    expect(DOMAINS).toHaveLength(10);
    expect(DISPOSITIONS).toHaveLength(7);
    expect(THEMES).toHaveLength(30);
    expect(THEMES.filter((theme) => theme.ring === 1)).toHaveLength(12);
    expect(THEMES.filter((theme) => theme.ring === 2)).toHaveLength(10);
    expect(THEMES.filter((theme) => theme.ring === 3)).toHaveLength(8);
    expect(ACTIVITY_KINDS).toHaveLength(8);
    expect(PROGRAMS).toHaveLength(8);
    expect(PROGRAMS.filter((program) => program.group === "core")).toHaveLength(
      4
    );
    expect(
      PROGRAMS.filter((program) => program.group === "extended")
    ).toHaveLength(4);
  });

  it("provides at least 4 free units across all 4 age stages with explore-card and real-world, plus login/standard/premium units", () => {
    const freeUnits = SAMPLE_UNITS.filter(
      (unit) => unit.access_tier === "free"
    );
    expect(freeUnits.length).toBeGreaterThanOrEqual(4);

    for (const ageStage of AGE_STAGE_KEYS) {
      const stageFreeUnits = freeUnits.filter(
        (unit) => unit.age_stage === ageStage
      );
      expect(stageFreeUnits.length).toBeGreaterThanOrEqual(1);

      const hasExploreAndRealWorld = stageFreeUnits.some((unit) => {
        const hydrated = getHydratedUnit(unit.key);
        if (!hydrated) {
          return false;
        }
        const kinds = new Set(
          hydrated.activities.map((activity) => activity.kind)
        );
        return kinds.has("explore-card") && kinds.has("real-world");
      });
      expect(hasExploreAndRealWorld).toBe(true);
    }

    expect(SAMPLE_UNITS.some((unit) => unit.access_tier === "login")).toBe(
      true
    );
    expect(SAMPLE_UNITS.some((unit) => unit.access_tier === "standard")).toBe(
      true
    );
    expect(SAMPLE_UNITS.some((unit) => unit.access_tier === "premium")).toBe(
      true
    );
  });

  it("supports all 8 activity kinds in ActivitySchema discriminated union", () => {
    const sampleByKind: readonly Activity[] = [
      {
        key: "sample-think-play-pick",
        title_vi: "Chọn hình tròn",
        summary_vi: "Bé chạm chọn đúng hình tròn.",
        kind: "think-play",
        phase: "play-create",
        domain_key: "mathematics",
        strand_key: "shapes-solids",
        age_stage: "mam-3-4",
        disposition_keys: ["curiosity"],
        access_tier: "free",
        estimated_minutes: 3,
        cognitive_load: {
          object_count: 3,
          criteria_count: 1,
          step_count: 1,
          difficulty: 1,
        },
        fallback: {
          svg_shape: "circle",
          palette_token: "sky-blue",
          symbol: "🔵",
          label: "Hình tròn xanh",
          audio_cue: "chime-soft",
        },
        payload: {
          template: "pick",
          prompt_vi: "Bé hãy chạm vào bạn hình tròn nhé!",
          items: [
            {
              item_key: "item-circle",
              label: "Hình tròn",
              is_target: true,
              fallback: {
                svg_shape: "circle",
                palette_token: "sky-blue",
                symbol: "🔵",
                label: "Hình tròn",
                audio_cue: "bell-happy",
              },
            },
            {
              item_key: "item-square",
              label: "Hình vuông",
              is_target: false,
              fallback: {
                svg_shape: "rounded-square",
                palette_token: "warm-sun",
                symbol: "🟨",
                label: "Hình vuông",
                audio_cue: "tap-wood",
              },
            },
          ],
          success_feedback_vi: "Tuyệt quá! Đúng là bạn hình tròn rồi.",
          gentle_hint_vi: "Hình tròn lăn được không có góc nhọn đâu bé nhé.",
        },
      },
      {
        key: "sample-literacy-trace-a",
        title_vi: "Tô chữ A trên ô ly",
        summary_vi: "Bé nghe âm A và tô nét cơ bản theo mũi tên.",
        kind: "literacy-trace",
        phase: "play-create",
        domain_key: "vietnamese-language",
        strand_key: "grid-stroke-tracing",
        age_stage: "pre-k-5-6",
        disposition_keys: ["persistence"],
        access_tier: "login",
        estimated_minutes: 5,
        cognitive_load: {
          object_count: 3,
          criteria_count: 2,
          step_count: 3,
          difficulty: 3,
        },
        fallback: {
          svg_shape: "rounded-square",
          palette_token: "sand-cream",
          symbol: "🔤",
          label: "Tô chữ A",
          audio_cue: "marimba-up",
        },
        payload: {
          mode: "stroke-trace",
          target_grapheme: "a",
          spoken_phoneme: "a",
          stroke_directions: [
            "Nét cong kín từ trên vòng sang trái",
            "Nét móc ngược phải",
          ],
          example_words: [
            {
              word: "cá",
              spoken_text: "con cá",
              fallback: {
                svg_shape: "wave",
                palette_token: "sky-blue",
                symbol: "🐟",
                label: "Con cá",
                audio_cue: "chime-soft",
              },
            },
          ],
        },
      },
      {
        key: "sample-creative-lab-music",
        title_vi: "Bàn nhạc ngũ cung",
        summary_vi: "Gõ tự do các nốt nhạc ngũ cung Việt Nam.",
        kind: "creative-lab",
        phase: "play-create",
        domain_key: "music-rhythm",
        strand_key: "pentatonic-melody",
        age_stage: "choi-4-5",
        disposition_keys: ["creativity"],
        access_tier: "free",
        estimated_minutes: 5,
        cognitive_load: {
          object_count: 5,
          criteria_count: 1,
          step_count: 2,
          difficulty: 2,
        },
        fallback: {
          svg_shape: "star",
          palette_token: "warm-sun",
          symbol: "🎹",
          label: "Bàn nhạc ngũ cung",
          audio_cue: "marimba-up",
        },
        payload: {
          studio: "music-pad",
          prompt_vi: "Chạm từng phím màu để tạo giai điệu riêng của bé.",
          palette_tokens: [
            "warm-sun",
            "meadow-green",
            "sky-blue",
            "coral-peach",
            "lavender-soft",
          ],
          sound_notes: ["C4", "D4", "E4", "G4", "A4"],
        },
      },
      {
        key: "sample-inquiry-dialogue-share",
        title_vi: "Khi cả hai bạn cùng thích một chiếc xe",
        summary_vi: "Đối thoại mở P4C về công bằng và chia sẻ.",
        kind: "inquiry-dialogue",
        phase: "apply-reflect",
        domain_key: "sel-life-skills",
        strand_key: "p4c-tokkatsu",
        age_stage: "choi-4-5",
        disposition_keys: ["empathy-agency", "reflectiveness"],
        access_tier: "standard",
        estimated_minutes: 5,
        cognitive_load: {
          object_count: 2,
          criteria_count: 2,
          step_count: 2,
          difficulty: 2,
        },
        fallback: {
          svg_shape: "heart",
          palette_token: "coral-peach",
          symbol: "💬",
          label: "Trò chuyện công bằng",
          audio_cue: "breeze-gentle",
        },
        payload: {
          scenario_vi:
            "Ở góc đồ chơi chỉ còn 1 chiếc xe cứu hỏa mà cả hai bạn đều muốn chơi ngay.",
          open_questions: [
            "Theo bé, có những cách nào để cả hai bạn đều thấy vui?",
            "Nếu là người đến sau, bé sẽ nói với bạn thế nào?",
          ],
          thought_starters: [
            "Chơi luân phiên theo đồng hồ cát",
            "Cùng đóng vai một bạn lái xe và một bạn làm lính cứu hỏa",
          ],
          adult_facilitation_tip_vi:
            "Lắng nghe trọn vẹn ý kiến của bé và tránh áp đặt một đáp án đúng duy nhất.",
        },
      },
      {
        key: "sample-milestone-check-focus",
        title_vi: "Quan sát sự tập trung",
        summary_vi: "Ghi nhận định tính mức độ tập trung của bé.",
        kind: "milestone-check",
        phase: "apply-reflect",
        domain_key: "thinking-ef",
        strand_key: "planning-steps",
        age_stage: "pre-k-5-6",
        disposition_keys: ["persistence"],
        access_tier: "login",
        estimated_minutes: 2,
        cognitive_load: {
          object_count: 2,
          criteria_count: 1,
          step_count: 1,
          difficulty: 1,
        },
        fallback: {
          svg_shape: "star",
          palette_token: "meadow-green",
          symbol: "📝",
          label: "Quan sát phát triển",
          audio_cue: "chime-soft",
        },
        payload: {
          domain_context_vi:
            "Quan sát khả năng theo trọn hoạt động 3 bước của trẻ.",
          observations: [
            {
              observation_key: "complete-three-steps",
              behavior_vi:
                "Bé thực hiện trọn vẹn hoạt động gồm 3 bước liên tiếp.",
              levels: {
                not_yet_vi: "Chưa thấy bé theo đủ 3 bước trong cùng một lượt.",
                with_prompt_vi:
                  "Cần người lớn nhắc nhẹ giữa các bước để hoàn thành.",
                confident_vi:
                  "Tự tin hoàn thành đủ 3 bước và kể lại được cách làm.",
              },
            },
          ],
        },
      },
    ];

    for (const activity of sampleByKind) {
      expect(ActivitySchema.safeParse(activity).success).toBe(true);
    }
  });

  it("lookup helpers return exact entries and undefined for unknown keys", () => {
    expect(getProgram("toddler-rhythm-2-3")?.group).toBe("core");
    expect(getProgram("missing-program")).toBeUndefined();
    expect(getTheme("family-home")?.ring).toBe(1);
    expect(getTheme("missing-theme")).toBeUndefined();
    expect(getUnit("toddler-family-sounds")?.access_tier).toBe("free");
    expect(getUnit("missing-unit")).toBeUndefined();
    expect(getActivity("toddler-family-explore-card")?.kind).toBe(
      "explore-card"
    );
    expect(getActivity("missing-activity")).toBeUndefined();
  });

  it("negative gate: rejects cognitive ceiling violations per AgeStage", () => {
    const firstActivity = CURRICULUM_CATALOG.activities[0];
    expect(firstActivity).toBeDefined();
    if (!firstActivity) {
      return;
    }

    const broken: CurriculumCatalog = {
      ...CURRICULUM_CATALOG,
      activities: [
        {
          ...firstActivity,
          age_stage: "toddler-2-3",
          cognitive_load: {
            object_count: 5,
            criteria_count: 2,
            step_count: 3,
            difficulty: 3,
          },
        },
        ...CURRICULUM_CATALOG.activities.slice(1),
      ],
    };

    const result = validateCatalog(broken);
    expect(result.ok).toBe(false);
    expect(
      result.issues.filter(
        (issue) => issue.code === "COGNITIVE_CEILING_EXCEEDED"
      ).length
    ).toBe(4);
  });

  it("negative gate: rejects duplicate unit/activity slugs and orphan references", () => {
    const firstUnit = CURRICULUM_CATALOG.units[0];
    const firstProgram = CURRICULUM_CATALOG.programs[0];
    expect(firstUnit).toBeDefined();
    expect(firstProgram).toBeDefined();
    if (!(firstUnit && firstProgram)) {
      return;
    }

    const broken: CurriculumCatalog = {
      ...CURRICULUM_CATALOG,
      units: [
        firstUnit,
        {
          ...firstUnit,
          activity_keys: [
            "non-existent-activity-one",
            "non-existent-activity-two",
          ],
        },
        ...CURRICULUM_CATALOG.units.slice(1),
      ],
      programs: [
        {
          ...firstProgram,
          unit_keys: [...firstProgram.unit_keys, "orphan-unit-key"],
        },
        ...CURRICULUM_CATALOG.programs.slice(1),
      ],
    };

    const result = validateCatalog(broken);
    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.code === "DUPLICATE_KEY")).toBe(
      true
    );
    expect(
      result.issues.some((issue) => issue.code === "ORPHAN_ACTIVITY")
    ).toBe(true);
    expect(result.issues.some((issue) => issue.code === "ORPHAN_UNIT")).toBe(
      true
    );
  });

  it("negative gate: rejects invalid fallback label, invalid slug, and missing registry entries", () => {
    const firstActivity = CURRICULUM_CATALOG.activities[0];
    expect(firstActivity).toBeDefined();
    if (!firstActivity) {
      return;
    }

    const brokenFallback: CurriculumCatalog = {
      ...CURRICULUM_CATALOG,
      activities: [
        {
          ...firstActivity,
          fallback: {
            ...firstActivity.fallback,
            label: "   ",
          },
        },
        ...CURRICULUM_CATALOG.activities.slice(1),
      ],
    };
    expect(validateCatalog(brokenFallback).ok).toBe(false);

    const brokenSlug: CurriculumCatalog = {
      ...CURRICULUM_CATALOG,
      activities: [
        {
          ...firstActivity,
          key: "Invalid_Slug!",
        },
        ...CURRICULUM_CATALOG.activities.slice(1),
      ],
    };
    expect(validateCatalog(brokenSlug).ok).toBe(false);

    const missingTheme: CurriculumCatalog = {
      ...CURRICULUM_CATALOG,
      themes: CURRICULUM_CATALOG.themes.filter(
        (theme) => theme.key !== "family-home"
      ),
    };
    const missingThemeResult = validateCatalog(missingTheme);
    expect(missingThemeResult.ok).toBe(false);
    expect(
      missingThemeResult.issues.some(
        (issue) => issue.code === "MISSING_REGISTRY_ENTRY"
      )
    ).toBe(true);
    expect(
      missingThemeResult.issues.some((issue) => issue.code === "ORPHAN_THEME")
    ).toBe(true);
  });

  it("stripUnitForAccessTier returns full payload for accessible tier and strips detailed payload when locked", () => {
    const freeUnit = getUnit("toddler-family-sounds");
    const loginUnit = getUnit("mam-body-senses-login");
    const premiumUnit = getUnit("prek-traffic-logic-premium");
    expect(freeUnit).toBeDefined();
    expect(loginUnit).toBeDefined();
    expect(premiumUnit).toBeDefined();
    if (!(freeUnit && loginUnit && premiumUnit)) {
      return;
    }

    const freeCheck = stripUnitForAccessTier(
      freeUnit,
      CURRICULUM_CATALOG.activities,
      "free"
    );
    expect(freeCheck.locked).toBe(false);
    expect(freeCheck.required_tier).toBeNull();
    if (!freeCheck.locked) {
      expect(freeCheck.unit.activities.length).toBeGreaterThanOrEqual(2);
      expect(freeCheck.unit.adult_guidance_vi.length).toBeGreaterThan(0);
    }

    const loginCheckForGuest = stripUnitForAccessTier(
      loginUnit,
      CURRICULUM_CATALOG.activities,
      "free"
    );
    expect(loginCheckForGuest.locked).toBe(true);
    expect(loginCheckForGuest.required_tier).toBe("login");
    expect("adult_guidance_vi" in loginCheckForGuest.unit).toBe(false);
    for (const act of loginCheckForGuest.unit.activities) {
      expect("payload" in act).toBe(false);
      expect("assets" in act).toBe(false);
    }

    const premiumCheckForStandard = stripUnitForAccessTier(
      premiumUnit,
      CURRICULUM_CATALOG.activities,
      "standard"
    );
    expect(premiumCheckForStandard.locked).toBe(true);
    expect(premiumCheckForStandard.required_tier).toBe("premium");

    const premiumCheckForPremium = stripUnitForAccessTier(
      premiumUnit,
      CURRICULUM_CATALOG.activities,
      "premium"
    );
    expect(premiumCheckForPremium.locked).toBe(false);
  });
});
