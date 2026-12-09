import type {
  Activity,
  StoryRhymeActivity,
  StoryRhymeEmotionChoice,
  StoryRhymePage,
  ThinkPlayActivity,
  ThinkPlayItem,
} from "#src/schema/activity";
import type {
  ActivityFallback,
  AgeStageKey,
  FallbackAudioCue,
  FallbackPaletteToken,
  FallbackSvgShape,
} from "#src/schema/primitives";

function fb(
  svg_shape: FallbackSvgShape,
  palette_token: FallbackPaletteToken,
  symbol: string,
  label: string,
  audio_cue: FallbackAudioCue = "chime-soft"
): ActivityFallback {
  return { svg_shape, palette_token, symbol, label, audio_cue };
}

function tpItem(
  item_key: string,
  label: string,
  fallback: ActivityFallback,
  extra: Partial<ThinkPlayItem> = {}
): ThinkPlayItem {
  return { item_key, label, ...extra, fallback };
}

function page(
  page_key: string,
  text_vi: string,
  interactive_prompt_vi: string,
  character_vi: string,
  reaction_vi: string,
  symbol: string,
  shape: FallbackSvgShape,
  palette: FallbackPaletteToken
): StoryRhymePage {
  return {
    page_key,
    text_vi,
    spoken_text: text_vi,
    interactive_prompt_vi,
    hotspots: [
      {
        hotspot_key: `${page_key}-friend`,
        character_vi,
        reaction_vi,
        fallback: fb(shape, palette, symbol, character_vi, "bell-happy"),
      },
    ],
    fallback: fb(shape, palette, symbol, character_vi),
  };
}

const THINK_BASE = {
  kind: "think-play",
  phase: "play-create",
  access_tier: "login",
} as const;

const STORY_BASE = {
  kind: "story-rhyme",
  phase: "discover",
  access_tier: "login",
} as const;

const SAFE_TEXT = {
  success_feedback_vi: "Hoan hô! Bé đã làm được rồi, giỏi lắm!",
  gentle_hint_vi: "Chưa đúng đâu, bé nhìn lại rồi thử cách khác nhé!",
};

function buildEmotionChoices(
  fallbackSymbol: string
): readonly StoryRhymeEmotionChoice[] {
  return [
    {
      choice_key: "feel-happy",
      label_vi: "Bé thấy vui",
      response_vi:
        "Bé vui thì cả nhà cũng vui! Mình cùng kể lại cho bố mẹ nghe nhé.",
      fallback: fb(
        "sun",
        "warm-sun",
        fallbackSymbol,
        "Bé thấy vui",
        "bell-happy"
      ),
    },
    {
      choice_key: "feel-warm",
      label_vi: "Bé thấy ấm áp",
      response_vi: "Cảm giác ấm áp thật dễ chịu. Bé hãy ôm bố mẹ một cái nhé!",
      fallback: fb("heart", "coral-peach", "🤗", "Bé thấy ấm áp"),
    },
  ];
}

const THINK_PLAY_SAMPLES: readonly ThinkPlayActivity[] = [
  {
    ...THINK_BASE,
    key: "toddler-think-pick",
    title_vi: "Chạm vào quả táo đỏ",
    summary_vi: "Bé 2–3 tuổi chạm chọn quả táo giữa ba món đồ quen thuộc.",
    domain_key: "thinking-ef",
    strand_key: "detail-observation",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity"],
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("circle", "coral-peach", "🍎", "Quả táo đỏ"),
    payload: {
      template: "pick",
      prompt_vi: "Bé chạm vào quả táo đỏ nào!",
      items: [
        tpItem(
          "apple",
          "Quả táo",
          fb("circle", "coral-peach", "🍎", "Quả táo", "bell-happy"),
          { is_target: true }
        ),
        tpItem(
          "shoe",
          "Chiếc giày",
          fb("rounded-square", "sand-cream", "👟", "Chiếc giày", "tap-wood")
        ),
        tpItem(
          "ball",
          "Quả bóng",
          fb("sun", "sky-blue", "⚽", "Quả bóng", "marimba-up")
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    ...THINK_BASE,
    key: "mam-think-pair-match",
    title_vi: "Tìm nhà cho bạn nhỏ",
    summary_vi: "Bé 3–4 tuổi ghép mỗi bạn thú với ngôi nhà của bạn ấy.",
    domain_key: "thinking-ef",
    strand_key: "working-memory",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity"],
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("house", "sky-blue", "🏠", "Ngôi nhà của bạn"),
    payload: {
      template: "pair-match",
      prompt_vi: "Chạm bạn thú rồi chạm ngôi nhà của bạn ấy nhé!",
      items: [
        tpItem("bird", "Chim non", fb("cloud", "sky-blue", "🐦", "Chim non"), {
          match_key: "nest",
        }),
        tpItem("nest", "Tổ chim", fb("leaf", "meadow-green", "🪺", "Tổ chim"), {
          match_key: "bird",
        }),
        tpItem(
          "bee",
          "Ong mật",
          fb("sun", "warm-sun", "🐝", "Ong mật", "bell-happy"),
          { match_key: "hive" }
        ),
        tpItem(
          "hive",
          "Tổ ong",
          fb("house", "coral-peach", "🍯", "Tổ ong", "bell-happy"),
          { match_key: "bee" }
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    ...THINK_BASE,
    key: "mam-think-memory-cards",
    title_vi: "Lật thẻ tìm đôi bạn",
    summary_vi: "Bé 3–4 tuổi lật thẻ để tìm hai thẻ giống hệt nhau.",
    domain_key: "thinking-ef",
    strand_key: "working-memory",
    age_stage: "mam-3-4",
    disposition_keys: ["persistence"],
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("heart", "berry-rose", "🃏", "Thẻ ghi nhớ"),
    payload: {
      template: "memory-cards",
      prompt_vi: "Lật hai thẻ để tìm đôi bạn giống nhau nhé!",
      items: [
        tpItem("cat", "Chú mèo", fb("heart", "berry-rose", "🐱", "Chú mèo")),
        tpItem("fish", "Chú cá", fb("wave", "sky-blue", "🐟", "Chú cá")),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    ...THINK_BASE,
    key: "mam-think-shape-puzzle",
    title_vi: "Ghép hình vào bóng",
    summary_vi: "Bé 3–4 tuổi đặt mỗi mảnh hình vào đúng chỗ bóng của nó.",
    domain_key: "mathematics",
    strand_key: "shapes-solids",
    age_stage: "mam-3-4",
    disposition_keys: ["persistence"],
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("diamond", "lavender-soft", "🧩", "Ghép hình"),
    payload: {
      template: "shape-puzzle",
      prompt_vi: "Chạm một mảnh rồi chạm chỗ bóng giống mảnh đó nhé!",
      items: [
        tpItem(
          "shape-circle",
          "Hình tròn",
          fb("circle", "sky-blue", "🔵", "Hình tròn")
        ),
        tpItem(
          "shape-star",
          "Ngôi sao",
          fb("star", "warm-sun", "⭐", "Ngôi sao")
        ),
        tpItem(
          "shape-heart",
          "Trái tim",
          fb("heart", "berry-rose", "❤️", "Trái tim")
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    ...THINK_BASE,
    key: "choi-think-sort-groups",
    title_vi: "Phân loại giỏ thu hoạch",
    summary_vi: "Bé 4–5 tuổi chia quả ngọt và rau xanh vào hai giỏ.",
    domain_key: "mathematics",
    strand_key: "classification-sets",
    age_stage: "choi-4-5",
    disposition_keys: ["persistence"],
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("leaf", "meadow-green", "🧺", "Giỏ thu hoạch"),
    payload: {
      template: "sort-groups",
      prompt_vi: "Đặt quả ngọt và rau xanh vào đúng giỏ nhé!",
      items: [
        tpItem(
          "mango",
          "Quả xoài",
          fb("circle", "warm-sun", "🥭", "Quả xoài"),
          { group: "Quả ngọt" }
        ),
        tpItem(
          "spinach",
          "Rau cải",
          fb("leaf", "meadow-green", "🥬", "Rau cải"),
          { group: "Rau xanh" }
        ),
        tpItem("guava", "Quả ổi", fb("heart", "berry-rose", "🍐", "Quả ổi"), {
          group: "Quả ngọt",
        }),
        tpItem(
          "broccoli",
          "Bông cải",
          fb("cloud", "meadow-green", "🥦", "Bông cải"),
          { group: "Rau xanh" }
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    ...THINK_BASE,
    key: "choi-think-sequence-pattern",
    title_vi: "Hạt mầm lớn lên thành hoa",
    summary_vi: "Bé 4–5 tuổi sắp xếp bốn bước lớn lên của cây theo thứ tự.",
    domain_key: "mathematics",
    strand_key: "patterns-rules",
    age_stage: "choi-4-5",
    disposition_keys: ["reflectiveness"],
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("leaf", "meadow-green", "🌱", "Cây lớn lên"),
    payload: {
      template: "sequence-pattern",
      prompt_vi: "Chạm lần lượt từ hạt giống đến bông hoa nở nhé!",
      items: [
        tpItem(
          "seed",
          "Hạt giống",
          fb("circle", "sand-cream", "🌰", "Hạt giống"),
          { order_index: 0 }
        ),
        tpItem(
          "sprout",
          "Mầm nhỏ",
          fb("leaf", "meadow-green", "🌱", "Mầm nhỏ"),
          { order_index: 1 }
        ),
        tpItem("bud", "Nụ hoa", fb("heart", "coral-peach", "🌷", "Nụ hoa"), {
          order_index: 2,
        }),
        tpItem(
          "flower",
          "Hoa nở",
          fb("sun", "warm-sun", "🌻", "Hoa nở", "bell-happy"),
          { order_index: 3 }
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    ...THINK_BASE,
    key: "prek-think-grid-command",
    title_vi: "Lập trình đường đi cho robot",
    summary_vi:
      "Bé 5–6 tuổi xếp các mũi tên để robot đi vòng qua tảng đá tới lá cờ.",
    domain_key: "thinking-ef",
    strand_key: "unplugged-coding",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "creativity"],
    estimated_minutes: 8,
    cognitive_load: {
      object_count: 2,
      criteria_count: 2,
      step_count: 4,
      difficulty: 4,
    },
    fallback: fb("rounded-square", "sky-blue", "🤖", "Robot nhỏ"),
    payload: {
      template: "grid-command",
      prompt_vi: "Xếp các mũi tên rồi bấm Chạy để robot tới lá cờ nhé!",
      items: [
        tpItem(
          "robot",
          "Robot nhỏ",
          fb("rounded-square", "sky-blue", "🤖", "Robot nhỏ")
        ),
        tpItem(
          "flag",
          "Lá cờ đích",
          fb("star", "warm-sun", "🚩", "Lá cờ đích", "bell-happy")
        ),
      ],
      grid: {
        rows: 3,
        cols: 3,
        start: { row: 2, col: 0 },
        goal: { row: 0, col: 2 },
        obstacles: [{ row: 1, col: 1 }],
        max_commands: 6,
      },
      ...SAFE_TEXT,
    },
  },
];

function storyActivity(
  key: string,
  title_vi: string,
  summary_vi: string,
  ageStage: AgeStageKey,
  mode: "story" | "rhyme",
  pages: readonly StoryRhymePage[],
  load: StoryRhymeActivity["cognitive_load"],
  symbol: string,
  estimatedMinutes = 6
): StoryRhymeActivity {
  return {
    ...STORY_BASE,
    key,
    title_vi,
    summary_vi,
    domain_key: "vietnamese-language",
    strand_key:
      mode === "rhyme" ? "folk-rhymes-phonics" : "storytelling-expression",
    age_stage: ageStage,
    disposition_keys: ["multiliteracy", "empathy-agency"],
    estimated_minutes: estimatedMinutes,
    cognitive_load: load,
    fallback: fb("cloud", "lavender-soft", symbol, title_vi, "marimba-up"),
    payload: {
      mode,
      pages: [...pages],
      closing_questions: ["Bé thích nhất đoạn nào trong câu chuyện?"],
      emotion_choices: [...buildEmotionChoices(symbol)],
    },
  };
}

const STORY_RHYME_SAMPLES: readonly StoryRhymeActivity[] = [
  storyActivity(
    "toddler-story-little-duck",
    "Vịt con đi tìm mẹ",
    "Truyện ngắn bốn trang về vịt con tìm mẹ bên bờ ao.",
    "toddler-2-3",
    "story",
    [
      page(
        "duck-1",
        "Vịt con ra bờ ao. Quạc quạc!",
        "Chạm vào bạn vịt con nhé.",
        "Vịt con",
        "Quạc quạc! Vịt con chào bé!",
        "🐥",
        "sun",
        "warm-sun"
      ),
      page(
        "duck-2",
        "Vịt con thấy bông sen hồng.",
        "Chạm vào bông sen nào.",
        "Bông sen",
        "Bông sen khẽ đung đưa theo gió.",
        "🪷",
        "heart",
        "berry-rose"
      ),
      page(
        "duck-3",
        "Mẹ vịt gọi: con ơi, về đây!",
        "Chạm vào vịt mẹ nhé.",
        "Vịt mẹ",
        "Mẹ vịt dang cánh ôm vịt con.",
        "🦆",
        "cloud",
        "sky-blue"
      ),
      page(
        "duck-4",
        "Vịt con rúc vào cánh mẹ. Ấm quá!",
        "Chạm vào cái ôm ấm áp.",
        "Cái ôm",
        "Ôm thật chặt, thật ấm!",
        "🤗",
        "heart",
        "coral-peach"
      ),
    ],
    { object_count: 3, criteria_count: 1, step_count: 1, difficulty: 1 },
    "🐥",
    3
  ),
  storyActivity(
    "mam-rhyme-con-co",
    "Đồng dao Con cò bé bé",
    "Đồng dao bốn câu về chú cò nhỏ, có điểm chạm nhân vật.",
    "mam-3-4",
    "rhyme",
    [
      page(
        "co-1",
        "Con cò bé bé",
        "Chạm vào chú cò nhé.",
        "Chú cò",
        "Chú cò nhỏ xíu, đứng thật xinh!",
        "🐦",
        "cloud",
        "sky-blue"
      ),
      page(
        "co-2",
        "Nó đậu cành tre",
        "Chạm vào cành tre.",
        "Cành tre",
        "Cành tre đung đưa nhè nhẹ theo gió.",
        "🎋",
        "leaf",
        "meadow-green"
      ),
      page(
        "co-3",
        "Đi không hỏi mẹ",
        "Chạm vào mẹ cò.",
        "Mẹ cò",
        "Mẹ cò dang cánh gọi con ở lại nhé.",
        "🤱",
        "heart",
        "coral-peach"
      ),
      page(
        "co-4",
        "Biết đi đường nào?",
        "Chạm vào con đường.",
        "Con đường",
        "Con đường làng quanh co, bé nhớ đi cùng mẹ nhé.",
        "🛤️",
        "wave",
        "sand-cream"
      ),
    ],
    { object_count: 4, criteria_count: 1, step_count: 2, difficulty: 2 },
    "🐦",
    5
  ),
  storyActivity(
    "choi-story-moon-friend",
    "Chị Hằng và chú Cuội",
    "Truyện năm trang về tình bạn dưới trăng rằm.",
    "choi-4-5",
    "story",
    [
      page(
        "moon-1",
        "Đêm rằm, chú Cuội ngồi dưới gốc đa nhìn trăng.",
        "Chạm vào chú Cuội.",
        "Chú Cuội",
        "Chú Cuội vẫy tay chào bé.",
        "🧑",
        "star",
        "warm-sun"
      ),
      page(
        "moon-2",
        "Chị Hằng thả chiếc thang ánh sáng xuống.",
        "Chạm vào chiếc thang.",
        "Chiếc thang",
        "Thang sáng lấp lánh như dải sao.",
        "🪜",
        "diamond",
        "lavender-soft"
      ),
      page(
        "moon-3",
        "Cuội mời chị Hằng chia bánh trung thu.",
        "Chạm vào chiếc bánh.",
        "Bánh trung thu",
        "Bánh thơm ngọt, chia đều cho hai bạn.",
        "🥮",
        "circle",
        "coral-peach"
      ),
      page(
        "moon-4",
        "Hai bạn cùng ngắm trăng và cười thật vui.",
        "Chạm vào vầng trăng.",
        "Vầng trăng",
        "Trăng sáng dịu dàng chiếu cả sân.",
        "🌕",
        "sun",
        "warm-sun"
      ),
      page(
        "moon-5",
        "Từ đó đêm rằm nào hai bạn cũng gặp nhau.",
        "Chạm vào ngôi sao.",
        "Ngôi sao",
        "Ngôi sao nhấp nháy chúc bé ngủ ngon.",
        "⭐",
        "star",
        "sky-blue"
      ),
    ],
    { object_count: 5, criteria_count: 2, step_count: 2, difficulty: 3 },
    "🌕",
    5
  ),
  storyActivity(
    "prek-story-robot-friend",
    "Robot nhỏ biết chia sẻ",
    "Truyện bốn trang về robot nhỏ học cách nhường đường cho bạn.",
    "pre-k-5-6",
    "story",
    [
      page(
        "robot-1",
        "Robot nhỏ đi dạo trong khu vườn đầy hoa.",
        "Chạm vào robot nhỏ.",
        "Robot nhỏ",
        "Bíp bíp! Robot chào bé!",
        "🤖",
        "rounded-square",
        "sky-blue"
      ),
      page(
        "robot-2",
        "Trên lối đi có một tảng đá lớn chắn đường.",
        "Chạm vào tảng đá.",
        "Tảng đá",
        "Tảng đá nằm im, robot cần nghĩ cách đi vòng.",
        "🪨",
        "circle",
        "sand-cream"
      ),
      page(
        "robot-3",
        "Robot nhường lối cho bạn bướm bay qua trước.",
        "Chạm vào bạn bướm.",
        "Bạn bướm",
        "Bướm cảm ơn robot và vẫy cánh thật nhẹ.",
        "🦋",
        "cloud",
        "lavender-soft"
      ),
      page(
        "robot-4",
        "Robot đi vòng qua đá, tới bên lá cờ nhỏ.",
        "Chạm vào lá cờ.",
        "Lá cờ",
        "Lá cờ tung bay chúc mừng robot.",
        "🚩",
        "star",
        "warm-sun"
      ),
    ],
    { object_count: 4, criteria_count: 2, step_count: 3, difficulty: 3 },
    "🤖"
  ),
];

export const PLAYER_SAMPLE_ACTIVITIES: readonly Activity[] = [
  ...THINK_PLAY_SAMPLES,
  ...STORY_RHYME_SAMPLES,
];
