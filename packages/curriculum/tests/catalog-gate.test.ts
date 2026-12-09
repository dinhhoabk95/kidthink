import { describe, expect, it } from "vitest";
import {
  ACTIVITY_KINDS,
  type Activity,
  ActivitySchema,
  AGE_STAGE_KEYS,
  AGE_STAGES,
  buildMilestoneSkillKey,
  CreativeLabPayloadSchema,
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
  InquiryDialoguePayloadSchema,
  LiteracyTracePayloadSchema,
  MILESTONE_LEVELS,
  MilestoneCheckPayloadSchema,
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
import type { LearningUnit } from "#src/schema/activity";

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
          prompt_vi: "Bé tô theo mũi tên nhé.",
          guide: { cols: 4, rows: 3 },
          strokes: [
            {
              stroke_key: "stroke-down",
              direction_vi: "Từ trên kéo xuống",
              points: [
                { x: 2, y: 0.5 },
                { x: 2, y: 2.5 },
              ],
            },
          ],
          success_feedback_vi: "Bé tô đẹp lắm!",
          gentle_hint_vi: "Mình đi theo mũi tên nhé.",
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
          completion_message_vi: "Giai điệu của bé thật hay!",
          notes: [
            {
              note_key: "n-do",
              label_vi: "Đô",
              pitch: "do",
              octave: 4,
              palette_token: "warm-sun",
            },
            {
              note_key: "n-re",
              label_vi: "Rê",
              pitch: "re",
              octave: 4,
              palette_token: "meadow-green",
            },
            {
              note_key: "n-mi",
              label_vi: "Mi",
              pitch: "mi",
              octave: 4,
              palette_token: "sky-blue",
            },
          ],
          rhythm_pads: [],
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
          focus: "p4c",
          scene_symbols: ["🚒", "🧒"],
          open_questions: [
            "Theo bé, có những cách nào để cả hai bạn đều thấy vui?",
            "Nếu là người đến sau, bé sẽ nói với bạn thế nào?",
            "Bé thấy thế nào khi phải chờ đến lượt mình?",
          ],
          thought_starters: [
            "Chơi luân phiên theo đồng hồ cát",
            "Cùng đóng vai một bạn lái xe và một bạn làm lính cứu hỏa",
          ],
          adult_facilitation_tip_vi:
            "Lắng nghe trọn vẹn ý kiến của bé và tránh áp đặt một đáp án đúng duy nhất.",
          closing_message_vi: "Cảm ơn bé đã chia sẻ suy nghĩ của mình nhé!",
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

  describe("ticket 06 — literacy-trace & creative-lab", () => {
    const fb = {
      svg_shape: "star" as const,
      palette_token: "sky-blue" as const,
      symbol: "⭐",
      label: "Ngôi sao",
      audio_cue: "chime-soft" as const,
    };
    const example = { word: "ma", spoken_text: "ma", fallback: fb };
    const literacyBase = {
      target_grapheme: "ma",
      spoken_phoneme: "ma",
      prompt_vi: "Bé nghe và chọn nhé.",
      example_words: [example],
      success_feedback_vi: "Giỏi quá!",
      gentle_hint_vi: "Mình nghe lại nhé.",
    };
    const choice = (key: string, grapheme: string, isTarget: boolean) => ({
      choice_key: key,
      grapheme,
      spoken_text: grapheme,
      is_target: isTarget,
    });

    type LiteracyAct = Extract<Activity, { kind: "literacy-trace" }>;
    type CreativeAct = Extract<Activity, { kind: "creative-lab" }>;

    // Fixture cố ý dùng âm tiết mẫu "ma" trùng literacy thật; luật trùng đích
    // có test riêng (DUPLICATE_LITERACY_TARGET) nên ở đây bỏ khỏi kết quả.
    const checkLiteracy = (
      payload: LiteracyAct["payload"],
      ageStage: LiteracyAct["age_stage"] = "pre-k-5-6"
    ) => {
      const result = validateCatalog({
        ...CURRICULUM_CATALOG,
        activities: [
          ...CURRICULUM_CATALOG.activities,
          {
            key: "gate-literacy-sample",
            title_vi: "Chữ mẫu",
            summary_vi: "Kiểm cổng.",
            kind: "literacy-trace",
            phase: "play-create",
            domain_key: "vietnamese-language",
            strand_key: "vietnamese-letters-tones",
            age_stage: ageStage,
            disposition_keys: ["persistence"],
            access_tier: "free",
            estimated_minutes: 3,
            cognitive_load: {
              object_count: 3,
              criteria_count: 1,
              step_count: 1,
              difficulty: 2,
            },
            fallback: fb,
            payload,
          },
        ],
      });
      return {
        ...result,
        issues: result.issues.filter(
          (issue) => issue.code !== "DUPLICATE_LITERACY_TARGET"
        ),
      };
    };

    const checkCreative = (
      payload: CreativeAct["payload"],
      ageStage: CreativeAct["age_stage"] = "choi-4-5"
    ) =>
      validateCatalog({
        ...CURRICULUM_CATALOG,
        activities: [
          ...CURRICULUM_CATALOG.activities,
          {
            key: "gate-creative-sample",
            title_vi: "Xưởng mẫu",
            summary_vi: "Kiểm cổng.",
            kind: "creative-lab",
            phase: "play-create",
            domain_key: "visual-arts",
            strand_key: "drawing-composition",
            age_stage: ageStage,
            disposition_keys: ["creativity"],
            access_tier: "free",
            estimated_minutes: 3,
            cognitive_load: {
              object_count: 3,
              criteria_count: 1,
              step_count: 1,
              difficulty: 1,
            },
            fallback: fb,
            payload,
          },
        ],
      });

    const codes = (result: ReturnType<typeof validateCatalog>): string[] =>
      result.issues.map((issue) => issue.code);

    it("schema: tách theo mode/studio, bắt buộc trường riêng, bỏ trường cũ", () => {
      expect(
        LiteracyTracePayloadSchema.safeParse({
          ...literacyBase,
          mode: "letter-recognition",
          choices: [choice("ch-a", "ma", true)],
        }).success
      ).toBe(false);
      expect(
        LiteracyTracePayloadSchema.safeParse({
          ...literacyBase,
          mode: "stroke-trace",
          guide: { cols: 9, rows: 3 },
          strokes: [],
        }).success
      ).toBe(false);
      expect(
        LiteracyTracePayloadSchema.safeParse({
          ...literacyBase,
          mode: "syllable-blend",
          blend: {
            onset: "m",
            spoken_onset: "mờ",
            rime: "a",
            spoken_rime: "a",
            result: "ma",
            spoken_result: "ma",
          },
          distractor_parts: [],
        }).success
      ).toBe(false);
      expect(
        CreativeLabPayloadSchema.safeParse({
          studio: "music-pad",
          prompt_vi: "x",
          palette_tokens: ["warm-sun"],
          completion_message_vi: "xong",
          notes: [
            {
              note_key: "n1",
              label_vi: "Fa",
              pitch: "fa",
              octave: 4,
              palette_token: "warm-sun",
            },
            {
              note_key: "n2",
              label_vi: "Do",
              pitch: "do",
              octave: 4,
              palette_token: "warm-sun",
            },
            {
              note_key: "n3",
              label_vi: "Re",
              pitch: "re",
              octave: 4,
              palette_token: "warm-sun",
            },
          ],
        }).success
      ).toBe(false);
      expect(
        CreativeLabPayloadSchema.safeParse({
          studio: "free-draw",
          prompt_vi: "x",
          palette_tokens: ["warm-sun"],
          completion_message_vi: "xong",
          brush_sizes: [2],
        }).success
      ).toBe(false);
      const parsed = CreativeLabPayloadSchema.parse({
        studio: "music-pad",
        prompt_vi: "x",
        palette_tokens: ["warm-sun"],
        completion_message_vi: "xong",
        notes: ["do", "re", "mi"].map((pitch, i) => ({
          note_key: `n${i}`,
          label_vi: pitch,
          pitch,
          octave: 4,
          palette_token: "warm-sun",
        })),
      });
      expect(parsed.studio === "music-pad" && parsed.rhythm_pads).toEqual([]);
    });

    it("literacy-trace: age_stage phải là pre-k-5-6", () => {
      const payload: LiteracyAct["payload"] = {
        ...literacyBase,
        mode: "letter-recognition",
        choices: [choice("ch-a", "ma", true), choice("ch-b", "ba", false)],
      };
      expect(checkLiteracy(payload).issues).toEqual([]);
      expect(codes(checkLiteracy(payload, "choi-4-5"))).toContain(
        "LITERACY_TRACE_AGE_STAGE"
      );
    });

    it("literacy-trace: choices đúng 1 target khớp target_grapheme, không trùng key/grapheme", () => {
      const make = (
        choices: ReturnType<typeof choice>[]
      ): LiteracyAct["payload"] => ({
        ...literacyBase,
        mode: "tone-mark",
        base_syllable: "ma",
        choices,
      });
      expect(
        checkLiteracy(
          make([choice("ch-a", "ma", true), choice("ch-b", "má", false)])
        ).issues
      ).toEqual([]);
      expect(
        codes(
          checkLiteracy(
            make([choice("ch-a", "ma", false), choice("ch-b", "má", false)])
          )
        )
      ).toContain("INVALID_LITERACY_CHOICES");
      expect(
        codes(
          checkLiteracy(
            make([choice("ch-a", "ma", true), choice("ch-b", "má", true)])
          )
        )
      ).toContain("INVALID_LITERACY_CHOICES");
      expect(
        codes(
          checkLiteracy(
            make([choice("ch-a", "má", true), choice("ch-b", "mà", false)])
          )
        )
      ).toContain("INVALID_LITERACY_CHOICES");
      expect(
        codes(
          checkLiteracy(
            make([choice("ch-a", "ma", true), choice("ch-a", "má", false)])
          )
        )
      ).toContain("DUPLICATE_KEY");
      expect(
        codes(
          checkLiteracy(
            make([choice("ch-a", "ma", true), choice("ch-b", "ma", false)])
          )
        )
      ).toContain("DUPLICATE_KEY");
    });

    it("literacy-trace: syllable-blend khớp NFC và distractor không trùng", () => {
      const make = (
        result: string,
        distractors: string[],
        onset = "m",
        rime = "á"
      ): LiteracyAct["payload"] => ({
        ...literacyBase,
        mode: "syllable-blend",
        blend: {
          onset,
          spoken_onset: onset,
          rime,
          spoken_rime: rime,
          result,
          spoken_result: result,
        },
        distractor_parts: distractors.map((text) => ({
          text,
          spoken_text: text,
        })),
      });
      expect(checkLiteracy(make("má", ["b", "n"])).issues).toEqual([]);
      // NFD của "má" vẫn hợp lệ sau normalize NFC
      expect(checkLiteracy(make("ma\u0301", ["b", "n"])).issues).toEqual([]);
      expect(codes(checkLiteracy(make("mà", ["b"])))).toContain(
        "INVALID_LITERACY_BLEND"
      );
      expect(codes(checkLiteracy(make("má", ["b", "b"])))).toContain(
        "INVALID_LITERACY_BLEND"
      );
      expect(codes(checkLiteracy(make("má", ["m"])))).toContain(
        "INVALID_LITERACY_BLEND"
      );
      expect(codes(checkLiteracy(make("má", ["á"])))).toContain(
        "INVALID_LITERACY_BLEND"
      );
      // onset trùng rime
      expect(codes(checkLiteracy(make("aa", ["b"], "a", "a")))).toContain(
        "INVALID_LITERACY_BLEND"
      );
    });

    it("literacy-trace: tone-mark mọi lựa chọn bỏ dấu phải bằng base_syllable", () => {
      const make = (
        choices: ReturnType<typeof choice>[]
      ): LiteracyAct["payload"] => ({
        ...literacyBase,
        mode: "tone-mark",
        base_syllable: "ma",
        choices,
      });
      expect(
        checkLiteracy(
          make([choice("ch-a", "ma", true), choice("ch-b", "mạ", false)])
        ).issues
      ).toEqual([]);
      expect(
        codes(
          checkLiteracy(
            make([choice("ch-a", "ma", true), choice("ch-b", "mó", false)])
          )
        )
      ).toContain("INVALID_LITERACY_CHOICES");
    });

    it("literacy-trace: stroke-trace điểm trong ô ly, không trùng liên tiếp, stroke_key duy nhất", () => {
      const stroke = (key: string, points: { x: number; y: number }[]) => ({
        stroke_key: key,
        direction_vi: "Kéo xuống",
        points,
      });
      const make = (
        strokes: ReturnType<typeof stroke>[],
        cols = 4,
        rows = 3
      ): LiteracyAct["payload"] => ({
        ...literacyBase,
        mode: "stroke-trace",
        guide: { cols, rows },
        strokes,
      });
      const ok = stroke("s1", [
        { x: 1, y: 0.5 },
        { x: 1, y: 2.5 },
      ]);
      expect(checkLiteracy(make([ok])).issues).toEqual([]);
      expect(
        codes(
          checkLiteracy(
            make([
              stroke("s1", [
                { x: 1, y: 0 },
                { x: 5, y: 2 },
              ]),
            ])
          )
        )
      ).toContain("INVALID_LITERACY_STROKE");
      expect(
        codes(
          checkLiteracy(
            make([
              stroke("s1", [
                { x: 1, y: 1 },
                { x: 1, y: 1 },
              ]),
            ])
          )
        )
      ).toContain("INVALID_LITERACY_STROKE");
      expect(
        codes(checkLiteracy(make([ok, stroke("s1", ok.points)])))
      ).toContain("DUPLICATE_KEY");
    });

    const padNotes = (pitches: [string, 4 | 5][]) =>
      pitches.map(([pitch, octave], i) => ({
        note_key: `note-${i}`,
        label_vi: pitch,
        pitch: pitch as "do" | "re" | "mi" | "sol" | "la",
        octave,
        palette_token:
          (
            [
              "warm-sun",
              "meadow-green",
              "sky-blue",
              "coral-peach",
              "lavender-soft",
              "berry-rose",
              "sand-cream",
            ] as const
          )[i % 7] ?? "warm-sun",
      }));
    const creativeBase = {
      prompt_vi: "Bé sáng tạo nhé.",
      completion_message_vi: "Bé xong rồi!",
    };

    it("creative-lab: free-draw cần >= 3 màu không trùng", () => {
      const make = (
        tokens: CreativeAct["payload"]["palette_tokens"]
      ): CreativeAct["payload"] => ({
        ...creativeBase,
        studio: "free-draw",
        palette_tokens: tokens,
        brush_sizes: [8, 16],
      });
      expect(
        checkCreative(make(["warm-sun", "sky-blue", "berry-rose"])).issues
      ).toEqual([]);
      expect(codes(checkCreative(make(["warm-sun", "sky-blue"])))).toContain(
        "INVALID_CREATIVE_PALETTE"
      );
      expect(
        codes(checkCreative(make(["warm-sun", "warm-sun", "sky-blue"])))
      ).toContain("INVALID_CREATIVE_PALETTE");
    });

    it("creative-lab: số vật thể hiển thị không vượt trần nấc tuổi (choi-4-5 = 6)", () => {
      const notes = padNotes([
        ["do", 4],
        ["re", 4],
        ["mi", 4],
        ["sol", 4],
        ["la", 4],
      ]);
      const music = (padCount: number): CreativeAct["payload"] => ({
        ...creativeBase,
        studio: "music-pad",
        palette_tokens: ["warm-sun"],
        notes,
        rhythm_pads: Array.from({ length: padCount }, (_, i) => ({
          pad_key: `pad-${i}`,
          label_vi: `Pad ${i}`,
          cue: "drum-warm" as const,
        })),
      });
      expect(checkCreative(music(1)).issues).toEqual([]);
      expect(codes(checkCreative(music(2)))).toContain(
        "COGNITIVE_CEILING_EXCEEDED"
      );
      const stick = (k: string) => ({ sticker_key: k, label: k, symbol: "🌸" });
      const collage = (n: number): CreativeAct["payload"] => ({
        ...creativeBase,
        studio: "collage-mix",
        palette_tokens: ["warm-sun", "sky-blue", "berry-rose"],
        stickers: Array.from({ length: n }, (_, i) => stick(`st-${i}`)),
      });
      expect(checkCreative(collage(3)).issues).toEqual([]);
      expect(codes(checkCreative(collage(4)))).toContain(
        "COGNITIVE_CEILING_EXCEEDED"
      );
      const draw = (sizes: number[]): CreativeAct["payload"] => ({
        ...creativeBase,
        studio: "free-draw",
        palette_tokens: ["warm-sun", "sky-blue", "berry-rose", "meadow-green"],
        brush_sizes: sizes,
      });
      expect(checkCreative(draw([8, 16])).issues).toEqual([]);
      expect(codes(checkCreative(draw([8, 16, 24])))).toContain(
        "COGNITIVE_CEILING_EXCEEDED"
      );
    });

    it("creative-lab: free-draw brush_sizes không trùng", () => {
      const make = (sizes: number[]): CreativeAct["payload"] => ({
        ...creativeBase,
        studio: "free-draw",
        palette_tokens: ["warm-sun", "sky-blue", "berry-rose"],
        brush_sizes: sizes,
      });
      expect(checkCreative(make([8, 16])).issues).toEqual([]);
      expect(codes(checkCreative(make([8, 8])))).toContain(
        "INVALID_CREATIVE_BRUSH"
      );
    });

    it("creative-lab: music-pad note_key/(pitch,octave)/pad_key không trùng", () => {
      const make = (
        notes: ReturnType<typeof padNotes>,
        padKeys: string[] = []
      ): CreativeAct["payload"] => ({
        ...creativeBase,
        studio: "music-pad",
        palette_tokens: ["warm-sun"],
        notes,
        rhythm_pads: padKeys.map((k) => ({
          pad_key: k,
          label_vi: k,
          cue: "drum-warm" as const,
        })),
      });
      const good = padNotes([
        ["do", 4],
        ["re", 4],
        ["mi", 4],
      ]);
      expect(checkCreative(make(good, ["pad-a", "pad-b"])).issues).toEqual([]);
      expect(
        codes(
          checkCreative(
            make(
              padNotes([
                ["do", 4],
                ["do", 4],
                ["mi", 4],
              ])
            )
          )
        )
      ).toContain("DUPLICATE_KEY");
      expect(
        checkCreative(
          make(
            padNotes([
              ["do", 4],
              ["do", 5],
              ["mi", 4],
            ])
          )
        ).issues
      ).toEqual([]);
      // Hai phím cùng màu khó phân biệt: bị từ chối
      const sameColor = good.map((n) => ({
        ...n,
        palette_token: "warm-sun" as const,
      }));
      expect(codes(checkCreative(make(sameColor)))).toContain("DUPLICATE_KEY");
      const dupKeys = good.map((n) => ({ ...n, note_key: "same" }));
      expect(codes(checkCreative(make(dupKeys)))).toContain("DUPLICATE_KEY");
      expect(codes(checkCreative(make(good, ["pad-a", "pad-a"])))).toContain(
        "DUPLICATE_KEY"
      );
    });

    it("creative-lab: collage-mix sticker_key duy nhất, >= 2 màu không trùng", () => {
      const stick = (key: string) => ({
        sticker_key: key,
        label: key,
        symbol: "🌸",
      });
      const make = (
        stickers: ReturnType<typeof stick>[],
        tokens: CreativeAct["payload"]["palette_tokens"] = [
          "warm-sun",
          "sky-blue",
        ]
      ): CreativeAct["payload"] => ({
        ...creativeBase,
        studio: "collage-mix",
        palette_tokens: tokens,
        stickers,
      });
      expect(
        checkCreative(make([stick("st-a"), stick("st-b")])).issues
      ).toEqual([]);
      expect(
        codes(checkCreative(make([stick("st-a"), stick("st-a")])))
      ).toContain("DUPLICATE_KEY");
      expect(
        codes(checkCreative(make([stick("st-a"), stick("st-b")], ["warm-sun"])))
      ).toContain("INVALID_CREATIVE_PALETTE");
      expect(
        codes(
          checkCreative(
            make([stick("st-a"), stick("st-b")], ["warm-sun", "warm-sun"])
          )
        )
      ).toContain("INVALID_CREATIVE_PALETTE");
    });

    it("có mẫu literacy-trace đủ 4 mode (pre-k-5-6) và creative-lab đủ 3 studio (>= 2 nấc tuổi), catalog sạch", () => {
      const literacy = CURRICULUM_CATALOG.activities.filter(
        (a): a is LiteracyAct => a.kind === "literacy-trace"
      );
      const creative = CURRICULUM_CATALOG.activities.filter(
        (a): a is CreativeAct => a.kind === "creative-lab"
      );
      expect([...new Set(literacy.map((a) => a.payload.mode))].sort()).toEqual(
        expect.arrayContaining([
          "letter-recognition",
          "stroke-trace",
          "syllable-blend",
          "tone-mark",
        ])
      );
      expect(literacy.every((a) => a.age_stage === "pre-k-5-6")).toBe(true);
      expect(
        [...new Set(creative.map((a) => a.payload.studio))].sort()
      ).toEqual(
        expect.arrayContaining(["collage-mix", "free-draw", "music-pad"])
      );
      expect(new Set(creative.map((a) => a.age_stage)).size).toBeGreaterThan(1);
      const usedKeys = new Set(
        CURRICULUM_CATALOG.units.flatMap((u) => u.activity_keys)
      );
      for (const activity of [...literacy, ...creative]) {
        expect(usedKeys.has(activity.key)).toBe(true);
      }
      expect(validateCatalog().issues).toEqual([]);
    });
  });

  describe("ticket 07 — inquiry-dialogue & milestone-check", () => {
    const fb = {
      svg_shape: "star" as const,
      palette_token: "sky-blue" as const,
      symbol: "⭐",
      label: "Ngôi sao",
      audio_cue: "chime-soft" as const,
    };
    type InquiryAct = Extract<Activity, { kind: "inquiry-dialogue" }>;
    type MilestoneAct = Extract<Activity, { kind: "milestone-check" }>;

    const inquiryPayload = (
      overrides: Partial<InquiryAct["payload"]> = {}
    ): InquiryAct["payload"] => ({
      scenario_vi: "Hai bạn cùng muốn một món đồ chơi.",
      focus: "p4c",
      scene_symbols: ["🚒", "🧒"],
      open_questions: [
        "Theo bé, mình có thể làm gì để cả hai cùng vui?",
        "Nếu là bạn nhỏ ấy, bé sẽ nói gì?",
        "Bé thấy thế nào khi phải chờ?",
      ],
      thought_starters: ["Chơi luân phiên", "Chơi cùng nhau"],
      adult_facilitation_tip_vi: "Lắng nghe trọn vẹn, không áp đặt đáp án.",
      closing_message_vi: "Cảm ơn bé đã chia sẻ nhé!",
      ...overrides,
    });

    const level = (suffix: string) => ({
      not_yet_vi: `Chưa thấy ${suffix}`,
      with_prompt_vi: `Cần nhắc ${suffix}`,
      confident_vi: `Tự làm ${suffix}`,
    });
    const observation = (key: string, levels = level(key)) => ({
      observation_key: key,
      behavior_vi: `Hành vi ${key}`,
      levels,
    });
    const milestonePayload = (
      observations: MilestoneAct["payload"]["observations"],
      domain_context_vi = "Quan sát nhẹ nhàng."
    ): MilestoneAct["payload"] => ({ domain_context_vi, observations });

    const checkInquiry = (
      payload: InquiryAct["payload"],
      ageStage: InquiryAct["age_stage"] = "choi-4-5"
    ) =>
      validateCatalog({
        ...CURRICULUM_CATALOG,
        activities: [
          ...CURRICULUM_CATALOG.activities,
          {
            key: "gate-inquiry-sample",
            title_vi: "Đối thoại mẫu",
            summary_vi: "Kiểm cổng.",
            kind: "inquiry-dialogue",
            phase: "apply-reflect",
            domain_key: "sel-life-skills",
            strand_key: "p4c-tokkatsu",
            age_stage: ageStage,
            disposition_keys: ["reflectiveness"],
            access_tier: "free",
            estimated_minutes: 4,
            cognitive_load: {
              object_count: 2,
              criteria_count: 1,
              step_count: 2,
              difficulty: 1,
            },
            fallback: fb,
            payload,
          },
        ],
      });

    const checkMilestone = (
      payload: MilestoneAct["payload"],
      accessTier: MilestoneAct["access_tier"] = "login"
    ) =>
      validateCatalog({
        ...CURRICULUM_CATALOG,
        activities: [
          ...CURRICULUM_CATALOG.activities,
          {
            key: "gate-milestone-sample",
            title_vi: "Quan sát mẫu",
            summary_vi: "Kiểm cổng.",
            kind: "milestone-check",
            phase: "apply-reflect",
            domain_key: "thinking-ef",
            strand_key: "planning-steps",
            age_stage: "pre-k-5-6",
            disposition_keys: ["persistence"],
            access_tier: accessTier,
            estimated_minutes: 2,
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

    const codes = (result: ReturnType<typeof validateCatalog>): string[] =>
      result.issues.map((issue) => issue.code);

    it("schema: inquiry cần đúng 3 câu hỏi, 1-4 scene_symbols, focus hợp lệ", () => {
      expect(
        InquiryDialoguePayloadSchema.safeParse(inquiryPayload()).success
      ).toBe(true);
      expect(
        InquiryDialoguePayloadSchema.safeParse(
          inquiryPayload({ open_questions: ["a?", "b?"] })
        ).success
      ).toBe(false);
      expect(
        InquiryDialoguePayloadSchema.safeParse(
          inquiryPayload({ scene_symbols: [] })
        ).success
      ).toBe(false);
      expect(
        InquiryDialoguePayloadSchema.safeParse({
          ...inquiryPayload(),
          focus: "quiz",
        }).success
      ).toBe(false);
      expect(
        MilestoneCheckPayloadSchema.safeParse(
          milestonePayload([
            observation("obs-a"),
            observation("obs-b"),
            observation("obs-c"),
            observation("obs-d"),
          ])
        ).success
      ).toBe(false);
      expect([...MILESTONE_LEVELS]).toEqual([
        "not_yet",
        "with_prompt",
        "confident",
      ]);
    });

    it("buildMilestoneSkillKey ghép domain.strand.observation", () => {
      const activity = CURRICULUM_CATALOG.activities.find(
        (a): a is MilestoneAct => a.kind === "milestone-check"
      );
      expect(activity).toBeDefined();
      if (!activity) {
        return;
      }
      const first = activity.payload.observations[0];
      expect(first).toBeDefined();
      if (!first) {
        return;
      }
      expect(buildMilestoneSkillKey(activity, first.observation_key)).toBe(
        `${activity.domain_key}.${activity.strand_key}.${first.observation_key}`
      );
    });

    it("inquiry: câu hỏi không trùng và phải kết thúc bằng ?", () => {
      expect(checkInquiry(inquiryPayload()).issues).toEqual([]);
      expect(
        codes(
          checkInquiry(
            inquiryPayload({
              open_questions: ["Bé nghĩ sao?", " Bé nghĩ sao? ", "Vì sao vậy?"],
            })
          )
        )
      ).toContain("INVALID_INQUIRY_QUESTIONS");
      expect(
        codes(
          checkInquiry(
            inquiryPayload({
              open_questions: ["Bé nghĩ sao?", "Hãy kể đi.", "Vì sao vậy?"],
            })
          )
        )
      ).toContain("INVALID_INQUIRY_QUESTIONS");
    });

    it("inquiry: thought_starters không trùng, scene_symbols không vượt trần nấc tuổi", () => {
      expect(
        codes(
          checkInquiry(
            inquiryPayload({ thought_starters: ["Chia sẻ", "Chia sẻ"] })
          )
        )
      ).toContain("DUPLICATE_KEY");
      expect(
        codes(
          checkInquiry(
            inquiryPayload({ scene_symbols: ["🚒", "🧒", "🧸", "🌳"] }),
            "toddler-2-3"
          )
        )
      ).toContain("COGNITIVE_CEILING_EXCEEDED");
    });

    it("milestone: observation_key không trùng, 3 mô tả mức khác nhau", () => {
      expect(
        checkMilestone(
          milestonePayload([observation("obs-a"), observation("obs-b")])
        ).issues
      ).toEqual([]);
      expect(
        codes(
          checkMilestone(
            milestonePayload([observation("obs-a"), observation("obs-a")])
          )
        )
      ).toContain("DUPLICATE_KEY");
      expect(
        codes(
          checkMilestone(
            milestonePayload([
              observation("obs-a", {
                not_yet_vi: "Giống nhau",
                with_prompt_vi: "Giống nhau",
                confident_vi: "Khác",
              }),
            ])
          )
        )
      ).toContain("INVALID_MILESTONE_LEVELS");
    });

    it("milestone: skill_key suy ra phải khớp mẫu của @mindkid/shared (không chữ số)", () => {
      const result = checkMilestone(
        milestonePayload([observation("obs-a"), observation("obs-2")])
      );
      expect(codes(result)).toContain("INVALID_MILESTONE_SKILL_KEY");
      const bad = result.issues.filter(
        (i) => i.code === "INVALID_MILESTONE_SKILL_KEY"
      );
      expect(bad).toHaveLength(1);
      expect(bad[0]?.path).toContain("observations[1]");
    });

    it("milestone: skill_key suy ra phải duy nhất giữa các hoạt động trong catalog", () => {
      const base = CURRICULUM_CATALOG.activities.find(
        (a): a is MilestoneAct => a.kind === "milestone-check"
      );
      if (!base) {
        throw new Error("thiếu mẫu milestone-check");
      }
      const firstObservation = base.payload.observations[0];
      if (!firstObservation) {
        throw new Error("mẫu milestone-check không có observation");
      }
      const clone: MilestoneAct = {
        ...base,
        key: "gate-milestone-duplicate-skill",
        payload: {
          ...base.payload,
          observations: [firstObservation],
        },
      };
      const result = validateCatalog({
        ...CURRICULUM_CATALOG,
        activities: [...CURRICULUM_CATALOG.activities, clone],
      });
      const dup = result.issues.filter(
        (i) =>
          i.code === "DUPLICATE_KEY" &&
          i.message.includes("gate-milestone-duplicate-skill")
      );
      expect(dup).toHaveLength(1);
    });

    it("milestone: gói free bị chặn vì guest không lưu được quan sát", () => {
      expect(
        codes(checkMilestone(milestonePayload([observation("obs-a")]), "free"))
      ).toContain("MILESTONE_CHECK_REQUIRES_LOGIN");
    });

    it("có mẫu inquiry (>= 3 focus, >= 2 nấc tuổi) và milestone (>= 2 nấc tuổi, login), catalog sạch", () => {
      const inquiries = CURRICULUM_CATALOG.activities.filter(
        (a): a is InquiryAct => a.kind === "inquiry-dialogue"
      );
      const milestones = CURRICULUM_CATALOG.activities.filter(
        (a): a is MilestoneAct => a.kind === "milestone-check"
      );
      expect(inquiries.length).toBeGreaterThanOrEqual(3);
      expect(
        new Set(inquiries.map((a) => a.payload.focus)).size
      ).toBeGreaterThanOrEqual(3);
      expect(
        new Set(inquiries.map((a) => a.age_stage)).size
      ).toBeGreaterThanOrEqual(2);
      expect(milestones.length).toBeGreaterThanOrEqual(2);
      expect(
        new Set(milestones.map((a) => a.age_stage)).size
      ).toBeGreaterThanOrEqual(2);
      expect(milestones.every((a) => a.access_tier !== "free")).toBe(true);
      const usedKeys = new Set(
        CURRICULUM_CATALOG.units.flatMap((u) => u.activity_keys)
      );
      for (const activity of [...inquiries, ...milestones]) {
        expect(usedKeys.has(activity.key)).toBe(true);
      }
      expect(validateCatalog().issues).toEqual([]);
    });
  });
  describe("luật cấp unit trong validateCatalog (UNIT_PHASE_ORDER / UNIT_STAGE_MISMATCH / UNIT_TIER_BELOW_ACTIVITY)", () => {
    const issueCodes = (catalog: CurriculumCatalog): string[] =>
      validateCatalog(catalog).issues.map((issue) => issue.code);

    const activityOf = (key: string): Activity => {
      const found = CURRICULUM_CATALOG.activities.find((a) => a.key === key);
      if (!found) {
        throw new Error(`fixture: thiếu activity ${key}`);
      }
      return found;
    };

    const replaceUnit = (
      unitKey: string,
      patch: Partial<LearningUnit>
    ): CurriculumCatalog => ({
      ...CURRICULUM_CATALOG,
      units: CURRICULUM_CATALOG.units.map((unit) =>
        unit.key === unitKey ? { ...unit, ...patch } : unit
      ),
    });

    it("catalog gốc không dính mã luật cấp unit", () => {
      const codes = issueCodes(CURRICULUM_CATALOG);
      expect(codes).not.toContain("UNIT_PHASE_ORDER");
      expect(codes).not.toContain("UNIT_STAGE_MISMATCH");
      expect(codes).not.toContain("UNIT_TIER_BELOW_ACTIVITY");
      expect(codes).not.toContain("UNIT_MINUTES_MISMATCH");
      expect(codes).not.toContain("UNIT_MINUTES_OVER_SESSION");
      expect(codes).not.toContain("KIND_PHASE_MISMATCH");
      expect(codes).not.toContain("REAL_WORLD_DURATION_MISMATCH");
      expect(codes).not.toContain("DUPLICATE_LITERACY_TARGET");
    });

    it("UNIT_PHASE_ORDER khi activity_keys của unit đảo thứ tự phase", () => {
      const unit = CURRICULUM_CATALOG.units.find(
        (u) =>
          new Set(u.activity_keys.map((key) => activityOf(key).phase)).size > 1
      );
      expect(unit).toBeDefined();
      if (!unit) {
        return;
      }
      const catalog = replaceUnit(unit.key, {
        activity_keys: [...unit.activity_keys].reverse(),
      });
      expect(issueCodes(catalog)).toContain("UNIT_PHASE_ORDER");
    });

    it("UNIT_STAGE_MISMATCH khi activity khác nấc tuổi với unit", () => {
      const unit = CURRICULUM_CATALOG.units[0];
      const activityKey = unit?.activity_keys[0];
      expect(unit && activityKey).toBeTruthy();
      if (!(unit && activityKey)) {
        return;
      }
      const otherStage = unit.age_stage === "mam-3-4" ? "choi-4-5" : "mam-3-4";
      const catalog: CurriculumCatalog = {
        ...CURRICULUM_CATALOG,
        activities: CURRICULUM_CATALOG.activities.map((a) =>
          a.key === activityKey ? { ...a, age_stage: otherStage } : a
        ),
      };
      expect(issueCodes(catalog)).toContain("UNIT_STAGE_MISMATCH");
    });

    it("UNIT_TIER_BELOW_ACTIVITY khi unit free chứa activity hạng cao hơn", () => {
      const unit = CURRICULUM_CATALOG.units.find((u) =>
        u.activity_keys.some((key) => activityOf(key).access_tier !== "free")
      );
      expect(unit).toBeDefined();
      if (!unit) {
        return;
      }
      const catalog = replaceUnit(unit.key, { access_tier: "free" });
      expect(issueCodes(catalog)).toContain("UNIT_TIER_BELOW_ACTIVITY");
    });

    const withMinutes = (
      minutesByActivity: ReadonlyMap<string, number>,
      unitKey: string,
      unitMinutes: number
    ): CurriculumCatalog => ({
      ...CURRICULUM_CATALOG,
      activities: CURRICULUM_CATALOG.activities.map((activity) => {
        const minutes = minutesByActivity.get(activity.key);
        return minutes === undefined
          ? activity
          : { ...activity, estimated_minutes: minutes };
      }),
      units: CURRICULUM_CATALOG.units.map((unit) =>
        unit.key === unitKey
          ? { ...unit, estimated_minutes: unitMinutes }
          : unit
      ),
    });

    it("UNIT_MINUTES_MISMATCH khi estimated_minutes của unit khác tổng activity", () => {
      const unit = CURRICULUM_CATALOG.units[0];
      expect(unit).toBeDefined();
      if (!unit) {
        return;
      }
      const catalog = replaceUnit(unit.key, {
        estimated_minutes: unit.estimated_minutes + 1,
      });
      expect(issueCodes(catalog)).toContain("UNIT_MINUTES_MISMATCH");
    });

    it("UNIT_MINUTES_OVER_SESSION khi tổng phút vượt trần phiên của nấc (dù unit khai đúng tổng)", () => {
      const unit = CURRICULUM_CATALOG.units.find(
        (u) => u.age_stage === "toddler-2-3"
      );
      expect(unit).toBeDefined();
      if (!unit) {
        return;
      }
      const ceiling = AGE_STAGES.find((stage) => stage.key === unit.age_stage)
        ?.session_minutes_range[1];
      expect(ceiling).toBeDefined();
      if (ceiling === undefined) {
        return;
      }
      const minutesByActivity = new Map<string, number>();
      unit.activity_keys.forEach((key, index) => {
        minutesByActivity.set(key, index === 0 ? ceiling + 1 : 1);
      });
      const total = ceiling + 1 + (unit.activity_keys.length - 1);
      const codes = validateCatalog(
        withMinutes(minutesByActivity, unit.key, total)
      )
        .issues.filter((issue) => issue.message.includes(`"${unit.key}"`))
        .map((issue) => issue.code);
      expect(codes).toContain("UNIT_MINUTES_OVER_SESSION");
      expect(codes).not.toContain("UNIT_MINUTES_MISMATCH");
    });

    it("core programs: unit free/login đứng trước mọi unit standard/premium", () => {
      const tierOf = (key: string): number => {
        const found = CURRICULUM_CATALOG.units.find((u) => u.key === key);
        return found &&
          found.access_tier !== "free" &&
          found.access_tier !== "login"
          ? 1
          : 0;
      };
      for (const program of PROGRAMS.filter((p) => p.group === "core")) {
        const flags = program.unit_keys.map(tierOf);
        const firstPaid = flags.indexOf(1);
        if (firstPaid !== -1) {
          expect(
            flags.slice(firstPaid).every((flag) => flag === 1),
            `chương trình "${program.key}"`
          ).toBe(true);
        }
      }
    });

    it("UNIT_MINUTES_OVER_SESSION đọc trần phiên từ catalog truyền vào, không từ AGE_STAGES toàn cục", () => {
      const withCeiling = (
        stageKey: string,
        ceiling: number
      ): CurriculumCatalog => ({
        ...CURRICULUM_CATALOG,
        age_stages: CURRICULUM_CATALOG.age_stages.map((stage) =>
          stage.key === stageKey
            ? { ...stage, session_minutes_range: [3, ceiling] }
            : stage
        ),
      });
      const overToddler = validateCatalog(withCeiling("toddler-2-3", 4))
        .issues.filter((issue) => issue.code === "UNIT_MINUTES_OVER_SESSION")
        .map((issue) => issue.message);
      expect(overToddler.length).toBeGreaterThan(0);
      const relaxed = validateCatalog(withCeiling("pre-k-5-6", 30)).issues;
      expect(
        relaxed.filter((issue) => issue.code === "UNIT_MINUTES_OVER_SESSION")
      ).toEqual([]);
    });

    it("REAL_WORLD_DURATION_MISMATCH khi payload.duration_minutes khác estimated_minutes", () => {
      const activity = CURRICULUM_CATALOG.activities.find(
        (a) => a.kind === "real-world"
      );
      expect(activity).toBeDefined();
      if (activity?.kind !== "real-world") {
        return;
      }
      const catalog: CurriculumCatalog = {
        ...CURRICULUM_CATALOG,
        activities: CURRICULUM_CATALOG.activities.map((a) =>
          a.key === activity.key && a.kind === "real-world"
            ? {
                ...a,
                payload: {
                  ...a.payload,
                  duration_minutes: a.estimated_minutes + 1,
                },
              }
            : a
        ),
      };
      expect(issueCodes(catalog)).toContain("REAL_WORLD_DURATION_MISMATCH");
    });

    it("KIND_PHASE_MISMATCH khi explore-card không ở phase discover", () => {
      const activity = CURRICULUM_CATALOG.activities.find(
        (a) => a.kind === "explore-card"
      );
      expect(activity).toBeDefined();
      if (!activity) {
        return;
      }
      const catalog: CurriculumCatalog = {
        ...CURRICULUM_CATALOG,
        activities: CURRICULUM_CATALOG.activities.map((a) =>
          a.key === activity.key ? { ...a, phase: "play-create" } : a
        ),
      };
      expect(issueCodes(catalog)).toContain("KIND_PHASE_MISMATCH");
    });

    it("KIND_PHASE_MISMATCH khi milestone-check không ở phase apply-reflect", () => {
      const activity = CURRICULUM_CATALOG.activities.find(
        (a) => a.kind === "milestone-check"
      );
      expect(activity).toBeDefined();
      if (!activity) {
        return;
      }
      const catalog: CurriculumCatalog = {
        ...CURRICULUM_CATALOG,
        activities: CURRICULUM_CATALOG.activities.map((a) =>
          a.key === activity.key ? { ...a, phase: "discover" } : a
        ),
      };
      expect(issueCodes(catalog)).toContain("KIND_PHASE_MISMATCH");
    });

    it("DUPLICATE_LITERACY_TARGET khi hai literacy-trace cùng (mode, đích)", () => {
      const toneActivities = CURRICULUM_CATALOG.activities.filter(
        (a) => a.kind === "literacy-trace" && a.payload.mode === "tone-mark"
      );
      const [first, second] = toneActivities;
      expect(first && second).toBeTruthy();
      if (
        !(first && second) ||
        first.kind !== "literacy-trace" ||
        first.payload.mode !== "tone-mark"
      ) {
        return;
      }
      const duplicatedSyllable = first.payload.base_syllable;
      const catalog: CurriculumCatalog = {
        ...CURRICULUM_CATALOG,
        activities: CURRICULUM_CATALOG.activities.map((a) =>
          a.key === second.key &&
          a.kind === "literacy-trace" &&
          a.payload.mode === "tone-mark"
            ? {
                ...a,
                payload: { ...a.payload, base_syllable: duplicatedSyllable },
              }
            : a
        ),
      };
      expect(issueCodes(catalog)).toContain("DUPLICATE_LITERACY_TARGET");
    });
  });
});
