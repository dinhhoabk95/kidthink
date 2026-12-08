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
  GridCoordSchema,
  getActivity,
  getHydratedUnit,
  getProgram,
  getTheme,
  getUnit,
  PROGRAMS,
  SAMPLE_UNITS,
  StoryRhymeEmotionChoiceSchema,
  StoryRhymeHotspotSchema,
  StoryRhymePayloadSchema,
  stripUnitForAccessTier,
  THEMES,
  ThinkPlayGridConfigSchema,
  ThinkPlayItemSchema,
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

  it("enforces StoryRhyme 4-8 page bounds, hotspots, emotion_choices, and duplicate-key gates", () => {
    const fb = {
      svg_shape: "star" as const,
      palette_token: "warm-sun" as const,
      symbol: "⭐",
      label: "Ngôi sao",
      audio_cue: "chime-soft" as const,
    };
    const hotspot = StoryRhymeHotspotSchema.parse({
      hotspot_key: "moon-friend",
      character_vi: "Ông Trăng Tròn",
      reaction_vi: "Ông trăng mỉm cười tỏa ánh sáng dịu êm!",
      audio_asset_key: "curriculum/story/moon-friend.mp3",
      fallback: fb,
    });
    const choice = StoryRhymeEmotionChoiceSchema.parse({
      choice_key: "warm-happy",
      label_vi: "Ấm áp vui vẻ",
      response_vi: "Tim bé thật ấm áp khi cùng đọc chuyện!",
      fallback: fb,
    });
    const page = (key: string) => ({
      page_key: key,
      text_vi: "Câu chuyện êm đềm.",
      spoken_text: "Câu chuyện êm đềm.",
      interactive_prompt_vi: "Bé chạm vào ngôi sao nhé.",
      hotspots: [hotspot],
      fallback: fb,
    });
    const keys = [
      "page-one",
      "page-two",
      "page-three",
      "page-four",
      "page-five",
      "page-six",
      "page-seven",
      "page-eight",
      "page-nine",
    ];
    expect(
      StoryRhymePayloadSchema.safeParse({
        mode: "story",
        pages: keys.slice(0, 3).map(page),
        closing_questions: ["Bé thấy thế nào?"],
      }).success
    ).toBe(false);
    expect(
      StoryRhymePayloadSchema.safeParse({
        mode: "story",
        pages: keys.map(page),
        closing_questions: ["Bé thấy thế nào?"],
      }).success
    ).toBe(false);
    expect(
      StoryRhymePayloadSchema.safeParse({
        mode: "rhyme",
        pages: keys.slice(0, 4).map(page),
        closing_questions: ["Bé thích nhịp nào nhất?"],
        emotion_choices: [choice, { ...choice, choice_key: "curious-wonder" }],
      }).success
    ).toBe(true);

    const story = getActivity("prek-heritage-story-rhyme");
    expect(story?.kind).toBe("story-rhyme");
    if (story?.kind !== "story-rhyme") {
      return;
    }
    const p0 = story.payload.pages[0];
    const h0 = p0?.hotspots?.[0];
    const c0 = story.payload.emotion_choices?.[0];
    if (!(p0 && h0 && c0)) {
      throw new Error("Expected page, hotspot, and emotion_choice on sample");
    }
    const checkStory = (override: Activity) =>
      validateCatalog({
        ...CURRICULUM_CATALOG,
        activities: CURRICULUM_CATALOG.activities.map((a) =>
          a.key === story.key ? override : a
        ),
      });

    const dupPage = checkStory({
      ...story,
      payload: {
        ...story.payload,
        pages: [p0, { ...p0 }, ...story.payload.pages.slice(2)],
      },
    });
    expect(dupPage.ok).toBe(false);
    expect(dupPage.issues.some((i) => i.code === "DUPLICATE_KEY")).toBe(true);

    const dupHotspot = checkStory({
      ...story,
      payload: {
        ...story.payload,
        pages: [
          { ...p0, hotspots: [h0, { ...h0 }] },
          ...story.payload.pages.slice(1),
        ],
      },
    });
    expect(dupHotspot.ok).toBe(false);
    expect(dupHotspot.issues.some((i) => i.code === "DUPLICATE_KEY")).toBe(
      true
    );

    const dupChoice = checkStory({
      ...story,
      payload: {
        ...story.payload,
        emotion_choices: [c0, { ...c0 }],
      },
    });
    expect(dupChoice.ok).toBe(false);
    expect(dupChoice.issues.some((i) => i.code === "DUPLICATE_KEY")).toBe(true);
  });

  it("enforces ThinkPlay grid/asset schemas, AgeStage item ceiling, and all 7 template invariants", () => {
    const fb = {
      svg_shape: "circle" as const,
      palette_token: "sky-blue" as const,
      symbol: "🔵",
      label: "Hình mẫu",
      audio_cue: "chime-soft" as const,
    };
    expect(GridCoordSchema.safeParse({ row: 0, col: 5 }).success).toBe(true);
    expect(GridCoordSchema.safeParse({ row: -1, col: 0 }).success).toBe(false);
    const parsedGrid = ThinkPlayGridConfigSchema.parse({
      rows: 3,
      cols: 3,
      start: { row: 0, col: 0 },
      goal: { row: 2, col: 2 },
    });
    expect(parsedGrid.max_commands).toBe(8);
    expect(
      ThinkPlayItemSchema.parse({
        item_key: "apple-red",
        label: "Táo đỏ",
        image_asset_key: "curriculum/apple.webp",
        audio_asset_key: "curriculum/apple.mp3",
        fallback: fb,
      }).image_asset_key
    ).toBe("curriculum/apple.webp");

    type ThinkAct = Extract<Activity, { kind: "think-play" }>;
    const item = (
      key: string,
      extra: Partial<ThinkAct["payload"]["items"][number]> = {}
    ) => ({ item_key: key, label: key, fallback: fb, ...extra });

    const checkThink = (
      payload: ThinkAct["payload"],
      ageStage: ThinkAct["age_stage"] = "choi-4-5"
    ) =>
      validateCatalog({
        ...CURRICULUM_CATALOG,
        activities: [
          ...CURRICULUM_CATALOG.activities,
          {
            key: "gate-think-sample",
            title_vi: "Tư duy mẫu",
            summary_vi: "Kiểm cổng.",
            kind: "think-play",
            phase: "play-create",
            domain_key: "thinking-ef",
            strand_key: "detail-observation",
            age_stage: ageStage,
            disposition_keys: ["curiosity"],
            access_tier: "free",
            estimated_minutes: 3,
            cognitive_load: {
              object_count: 2,
              criteria_count: 1,
              step_count: 1,
              difficulty: 1,
            },
            fallback: fb,
            payload,
          },
        ],
      });

    const baseText = {
      prompt_vi: "Chơi cùng bé",
      success_feedback_vi: "Tuyệt quá!",
      gentle_hint_vi: "Thử lại nhé!",
    };

    // Duplicate item_key & AgeStage max_objects ceiling
    expect(
      checkThink({
        ...baseText,
        template: "pick",
        items: [item("dup-key", { is_target: true }), item("dup-key")],
      }).ok
    ).toBe(false);
    expect(
      checkThink(
        {
          ...baseText,
          template: "pick",
          items: [
            item("one", { is_target: true }),
            item("two"),
            item("three"),
            item("four"),
          ],
        },
        "toddler-2-3"
      ).issues.some((i) => i.code === "COGNITIVE_CEILING_EXCEEDED")
    ).toBe(true);

    // pick: >= 1 target
    expect(
      checkThink({
        ...baseText,
        template: "pick",
        items: [item("one", { is_target: false }), item("two")],
      }).ok
    ).toBe(false);
    expect(
      checkThink({
        ...baseText,
        template: "pick",
        items: [item("one", { is_target: true }), item("two")],
      }).ok
    ).toBe(true);

    // pair-match: symmetric distinct pairs
    expect(
      checkThink({
        ...baseText,
        template: "pair-match",
        items: [
          item("one", { match_key: "two" }),
          item("two", { match_key: "two" }),
        ],
      }).ok
    ).toBe(false);
    expect(
      checkThink({
        ...baseText,
        template: "pair-match",
        items: [
          item("one", { match_key: "two" }),
          item("two", { match_key: "one" }),
        ],
      }).ok
    ).toBe(true);

    // sort-groups: >= 2 distinct groups; số nhóm <= max_objects (tiêu chí đo bằng cognitive_load.criteria_count)
    expect(
      checkThink({
        ...baseText,
        template: "sort-groups",
        items: [
          item("one", { group: "fruits" }),
          item("two", { group: "fruits" }),
        ],
      }).ok
    ).toBe(false);
    expect(
      checkThink(
        {
          ...baseText,
          template: "sort-groups",
          items: [
            item("one", { group: "fruits" }),
            item("two", { group: "veggies" }),
          ],
        },
        "mam-3-4"
      ).ok
    ).toBe(true);
    // 4 nhóm ở nấc toddler (max_objects 3) vượt trần vật thể
    expect(
      checkThink(
        {
          ...baseText,
          template: "sort-groups",
          items: [
            item("one", { group: "g1" }),
            item("two", { group: "g2" }),
            item("three", { group: "g3" }),
            item("four", { group: "g4" }),
          ],
        },
        "toddler-2-3"
      ).ok
    ).toBe(false);
    expect(
      checkThink({
        ...baseText,
        template: "sort-groups",
        items: [
          item("one", { group: "fruits" }),
          item("two", { group: "veggies" }),
        ],
      }).ok
    ).toBe(true);

    // sequence-pattern: permutation 0..N-1
    expect(
      checkThink({
        ...baseText,
        template: "sequence-pattern",
        items: [
          item("one", { order_index: 0 }),
          item("two", { order_index: 2 }),
        ],
      }).ok
    ).toBe(false);
    expect(
      checkThink({
        ...baseText,
        template: "sequence-pattern",
        items: [
          item("two", { order_index: 1 }),
          item("one", { order_index: 0 }),
        ],
      }).ok
    ).toBe(true);

    // memory-cards & shape-puzzle
    expect(
      checkThink({
        ...baseText,
        template: "memory-cards",
        items: [item("one", { match_key: "two" }), item("two")],
      }).ok
    ).toBe(false);
    expect(
      checkThink({
        ...baseText,
        template: "memory-cards",
        items: [item("one"), item("two")],
      }).ok
    ).toBe(true);
    // memory-cards không match_key: mỗi item thành 2 thẻ -> tính 2x vào max_objects
    expect(
      checkThink(
        {
          ...baseText,
          template: "memory-cards",
          items: [item("one"), item("two")],
        },
        "toddler-2-3"
      ).ok
    ).toBe(false);
    expect(
      checkThink(
        {
          ...baseText,
          template: "memory-cards",
          items: [item("one"), item("two")],
        },
        "mam-3-4"
      ).ok
    ).toBe(true);
    expect(
      checkThink({
        ...baseText,
        template: "shape-puzzle",
        items: [
          item("piece-circle"),
          item("piece-star", { fallback: { ...fb, svg_shape: "star" } }),
        ],
      }).ok
    ).toBe(true);
    // shape-puzzle: hai mảnh cùng hình bóng -> mơ hồ, bị chặn
    expect(
      checkThink({
        ...baseText,
        template: "shape-puzzle",
        items: [item("piece-a"), item("piece-b")],
      }).ok
    ).toBe(false);

    // grid-command: defined grid, bounds, start != goal, obstacles clear
    expect(
      checkThink({
        ...baseText,
        template: "grid-command",
        items: [item("mover"), item("goal")],
      }).ok
    ).toBe(false);
    expect(
      checkThink({
        ...baseText,
        template: "grid-command",
        items: [item("mover"), item("goal")],
        grid: {
          rows: 3,
          cols: 3,
          start: { row: 0, col: 0 },
          goal: { row: 2, col: 2 },
          obstacles: [{ row: 2, col: 2 }],
          max_commands: 6,
        },
      }).ok
    ).toBe(false);
    expect(
      checkThink({
        ...baseText,
        template: "grid-command",
        items: [item("mover"), item("goal")],
        grid: {
          rows: 3,
          cols: 3,
          start: { row: 0, col: 0 },
          goal: { row: 2, col: 2 },
          obstacles: [{ row: 1, col: 1 }],
          max_commands: 6,
        },
      }).ok
    ).toBe(true);

    // grid-command: không có đường tới đích (đích bị bao kín)
    const gridBase = {
      ...baseText,
      template: "grid-command" as const,
      items: [item("mover"), item("goal")],
    };
    const unreachable = checkThink({
      ...gridBase,
      grid: {
        rows: 3,
        cols: 3,
        start: { row: 0, col: 0 },
        goal: { row: 2, col: 2 },
        obstacles: [
          { row: 1, col: 2 },
          { row: 2, col: 1 },
        ],
        max_commands: 12,
      },
    });
    expect(unreachable.ok).toBe(false);
    expect(
      unreachable.issues.some(
        (issue) => issue.code === "INVALID_THINK_PLAY_GRID"
      )
    ).toBe(true);
    // đường ngắn nhất (4 bước) vượt max_commands = 3
    expect(
      checkThink({
        ...gridBase,
        grid: {
          rows: 3,
          cols: 3,
          start: { row: 0, col: 0 },
          goal: { row: 2, col: 2 },
          obstacles: [],
          max_commands: 3,
        },
      }).ok
    ).toBe(false);
    // đúng 4 bước vừa đủ
    expect(
      checkThink({
        ...gridBase,
        grid: {
          rows: 3,
          cols: 3,
          start: { row: 0, col: 0 },
          goal: { row: 2, col: 2 },
          obstacles: [],
          max_commands: 4,
        },
      }).ok
    ).toBe(true);
  });
  it("có mẫu think-play (đủ 7 template) và story-rhyme cho cả 4 nấc tuổi, vượt validateCatalog và trần nhận thức", () => {
    const thinkActivities = CURRICULUM_CATALOG.activities.filter(
      (activity) => activity.kind === "think-play"
    );
    const storyActivities = CURRICULUM_CATALOG.activities.filter(
      (activity) => activity.kind === "story-rhyme"
    );
    const templates = new Set(
      thinkActivities.map((activity) =>
        activity.kind === "think-play" ? activity.payload.template : ""
      )
    );
    expect([...templates].sort()).toEqual(
      [
        "grid-command",
        "memory-cards",
        "pair-match",
        "pick",
        "sequence-pattern",
        "shape-puzzle",
        "sort-groups",
      ].sort()
    );
    for (const stage of AGE_STAGE_KEYS) {
      expect(thinkActivities.some((a) => a.age_stage === stage)).toBe(true);
      expect(storyActivities.some((a) => a.age_stage === stage)).toBe(true);
    }
    expect(validateCatalog().issues).toEqual([]);
  });
});
