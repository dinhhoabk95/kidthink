import type {
  Activity,
  CreativeLabActivity,
  ExploreCardActivity,
  InquiryDialogueActivity,
  LearningUnit,
  LiteracyTraceActivity,
  LiteracyTraceChoice,
  MilestoneCheckActivity,
  RealWorldActivity,
  ThinkPlayActivity,
} from "#src/schema/activity";
import type {
  ActivityFallback,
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

function choice(
  choice_key: string,
  grapheme: string,
  is_target: boolean
): LiteracyTraceChoice {
  return { choice_key, grapheme, spoken_text: grapheme, is_target };
}

// ---------------------------------------------------------------------------
// Nhà trẻ 2–3 tuổi — chủ yếu thẻ khám phá và trải nghiệm đời thực (>= 60%)
// ---------------------------------------------------------------------------

const TODDLER_LOAD = {
  object_count: 3,
  criteria_count: 1,
  step_count: 1,
  difficulty: 1,
} as const;

const TODDLER_EXPLORE_CARDS: readonly ExploreCardActivity[] = [
  {
    key: "toddler-animals-pets-explore-card",
    title_vi: "Chào bạn mèo, cún và gà con",
    summary_vi:
      "Bé nghe tiếng kêu và nhìn ba bạn vật nuôi quen thuộc cùng người lớn.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity", "multiliteracy"],
    access_tier: "free",
    estimated_minutes: 3,
    cognitive_load: TODDLER_LOAD,
    fallback: fb("circle", "warm-sun", "🐾", "Ba bạn vật nuôi"),
    payload: {
      cards: [
        {
          card_key: "pet-cat",
          title: "Mèo con",
          spoken_text: "Meo meo! Chào bạn mèo con.",
          fun_fact: "Mèo con có bộ lông mềm và đôi chân bước rất êm.",
          adult_prompt: "Cùng bé kêu thật nhỏ: meo meo.",
          fallback: fb("circle", "coral-peach", "🐱", "Bạn mèo con"),
        },
        {
          card_key: "pet-dog",
          title: "Cún con",
          spoken_text: "Gâu gâu! Chào bạn cún con.",
          fun_fact: "Cún con vẫy đuôi khi gặp người quen.",
          adult_prompt: "Mời bé vẫy tay chào bạn cún nhé.",
          fallback: fb("rounded-square", "warm-sun", "🐶", "Bạn cún con"),
        },
        {
          card_key: "pet-chick",
          title: "Gà con",
          spoken_text: "Chíp chíp! Chào bạn gà con.",
          fun_fact: "Gà con có bộ lông vàng mịn như bông.",
          adult_prompt: "Cùng bé chụm ngón tay làm mỏ gà: chíp chíp.",
          fallback: fb("sun", "warm-sun", "🐥", "Bạn gà con"),
        },
      ],
    },
  },
  {
    key: "toddler-animals-voices-explore-card",
    title_vi: "Ai kêu thế nhỉ?",
    summary_vi:
      "Bé nghe tiếng kêu của bò, ếch và chim rồi bắt chước theo người lớn.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "music-rhythm",
    strand_key: "sound-instruments",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity", "creativity"],
    access_tier: "free",
    estimated_minutes: 2,
    cognitive_load: TODDLER_LOAD,
    fallback: fb("wave", "sky-blue", "🔔", "Ai kêu thế nhỉ"),
    payload: {
      cards: [
        {
          card_key: "voice-cow",
          title: "Bò sữa",
          spoken_text: "Ùm bò! Bò sữa kêu to và trầm.",
          fun_fact: "Bò sữa có tiếng kêu trầm vang xa.",
          adult_prompt: "Hạ giọng thật trầm: ùm bò, cùng bé nhé.",
          fallback: fb("rounded-square", "meadow-green", "🐮", "Bạn bò sữa"),
        },
        {
          card_key: "voice-frog",
          title: "Ếch xanh",
          spoken_text: "Ộp ộp! Ếch xanh nhảy lên bờ ao.",
          fun_fact: "Ếch xanh kêu ộp ộp vào những hôm trời sắp mưa.",
          adult_prompt: "Cùng bé nhún hai chân nhảy ộp ộp thật nhẹ.",
          fallback: fb("leaf", "meadow-green", "🐸", "Bạn ếch xanh"),
        },
        {
          card_key: "voice-bird",
          title: "Chim sẻ",
          spoken_text: "Chích chích! Chim sẻ hót trên cành cây.",
          fun_fact: "Chim sẻ nhỏ xíu và hót líu lo mỗi sáng.",
          adult_prompt: "Mời bé vẫy hai tay làm cánh chim: chích chích.",
          fallback: fb("cloud", "sky-blue", "🐦", "Bạn chim sẻ"),
        },
      ],
    },
  },
];

const TODDLER_REAL_WORLD: readonly RealWorldActivity[] = [
  {
    key: "toddler-animals-feed-real-world",
    title_vi: "Cho bạn thú bông ăn",
    summary_vi:
      "Bé giả vờ đút ăn cho thú bông, luyện bàn tay và học chăm sóc nhẹ nhàng.",
    kind: "real-world",
    phase: "play-create",
    domain_key: "physical-health",
    strand_key: "fine-motor",
    age_stage: "toddler-2-3",
    disposition_keys: ["empathy-agency", "creativity"],
    access_tier: "free",
    estimated_minutes: 3,
    cognitive_load: TODDLER_LOAD,
    fallback: fb("heart", "coral-peach", "🧸", "Cho bạn thú bông ăn"),
    payload: {
      duration_minutes: 3,
      materials: ["Một con thú bông", "Một chiếc thìa nhựa nhỏ", "Một cái bát"],
      steps: [
        "Người lớn đặt thú bông ngồi cạnh bé và nói: bạn ấy đói rồi.",
        "Bé cầm thìa, múc vào bát rồi đút cho bạn thú bông.",
        "Cùng bé nói: bạn ăn ngon nhé, rồi vỗ nhẹ lên lưng bạn.",
      ],
      taiwa_questions: [
        "Bạn thú bông ăn có ngon không?",
        "Bé đút cho bạn bằng tay nào?",
      ],
      safety_note:
        "Chỉ dùng đồ chơi và thìa nhựa mềm, không dùng thức ăn thật cho thú bông.",
      fallback: fb("heart", "coral-peach", "🥣", "Cho thú bông ăn"),
    },
  },
  {
    key: "toddler-animals-greet-real-world",
    title_vi: "Chào bạn vật nuôi thật nhẹ nhàng",
    summary_vi:
      "Bé tập chào và vuốt ve nhẹ nhàng bạn vật nuôi hoặc thú bông cùng người lớn.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "emotion-regulation",
    age_stage: "toddler-2-3",
    disposition_keys: ["empathy-agency", "reflectiveness"],
    access_tier: "free",
    estimated_minutes: 2,
    cognitive_load: TODDLER_LOAD,
    fallback: fb("heart", "berry-rose", "🤲", "Chào bạn thật nhẹ nhàng"),
    payload: {
      duration_minutes: 2,
      materials: ["Một thú bông hoặc bạn vật nuôi hiền lành của nhà bé"],
      steps: [
        "Người lớn ngồi xuống cùng bé và nói: mình chào bạn thật khẽ nhé.",
        "Bé xòe bàn tay, vuốt nhẹ lên lưng bạn từ đầu đến đuôi.",
        "Bé vẫy tay chào tạm biệt và nói: hẹn gặp lại bạn.",
      ],
      taiwa_questions: [
        "Bạn ấy mềm hay cứng nhỉ?",
        "Bé thấy vui không khi vuốt bạn?",
      ],
      safety_note:
        "Chỉ cho bé lại gần vật nuôi hiền lành đã quen, luôn có người lớn ngồi cạnh bé; không để bé ôm, hôn hay kéo đuôi vật nuôi và rửa tay sạch sau khi chạm.",
      fallback: fb("heart", "berry-rose", "🤲", "Vuốt ve nhẹ nhàng"),
    },
  },
];

// ---------------------------------------------------------------------------
// Chồi 4–5 tuổi
// ---------------------------------------------------------------------------

const CHOI_EXPLORE_CARDS: readonly ExploreCardActivity[] = [
  {
    key: "choi-animals-habitat-explore-card",
    title_vi: "Nhà của các bạn động vật",
    summary_vi:
      "Bé khám phá nơi ở của cá, chim, thỏ và ếch rồi tìm hiểu vì sao mỗi bạn chọn nhà khác nhau.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("house", "meadow-green", "🏡", "Nhà của các bạn động vật"),
    payload: {
      cards: [
        {
          card_key: "habitat-fish",
          title: "Cá sống ở sông và biển",
          spoken_text: "Cá bơi trong nước, thở bằng mang.",
          fun_fact: "Cá không cần lên bờ vì mang giúp cá lấy hơi từ nước.",
          adult_prompt: "Hỏi bé: nếu cá lên bờ thì chuyện gì sẽ xảy ra nhỉ?",
          fallback: fb("wave", "sky-blue", "🐟", "Bạn cá"),
        },
        {
          card_key: "habitat-bird",
          title: "Chim làm tổ trên cây",
          spoken_text: "Chim tha cành khô và lá để làm tổ trên cao.",
          fun_fact: "Tổ chim giúp chim con ấm áp và an toàn.",
          adult_prompt: "Hỏi bé: vì sao chim làm tổ trên cao?",
          fallback: fb("cloud", "sky-blue", "🐦", "Bạn chim"),
        },
        {
          card_key: "habitat-rabbit",
          title: "Thỏ sống trong hang",
          spoken_text: "Thỏ đào hang dưới đất để trốn mưa và nắng.",
          fun_fact: "Hang thỏ có nhiều ngả đường nhỏ bên trong.",
          adult_prompt: "Mời bé thử bò như thỏ vào hang nhỏ làm bằng gối.",
          fallback: fb("circle", "sand-cream", "🐰", "Bạn thỏ"),
        },
        {
          card_key: "habitat-frog",
          title: "Ếch ở bờ ao",
          spoken_text: "Ếch sống ở nơi có nước và cỏ ẩm.",
          fun_fact: "Ếch vừa sống được dưới nước vừa nhảy trên cạn.",
          adult_prompt: "Hỏi bé: ếch thích nơi khô hay nơi ẩm?",
          fallback: fb("leaf", "meadow-green", "🐸", "Bạn ếch"),
        },
      ],
    },
  },
];

const CHOI_THINK_PLAY: readonly ThinkPlayActivity[] = [
  {
    key: "choi-animals-sort-think-play",
    title_vi: "Xếp bạn về đúng nhà",
    summary_vi:
      "Bé phân loại sáu bạn động vật vào nhóm sống dưới nước hoặc trên cạn.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "mathematics",
    strand_key: "classification-sets",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "persistence"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 6,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("diamond", "lavender-soft", "🧺", "Xếp bạn về đúng nhà"),
    payload: {
      template: "sort-groups",
      prompt_vi: "Bé kéo mỗi bạn về nhà dưới nước hoặc nhà trên cạn nhé!",
      items: [
        {
          item_key: "sort-fish",
          label: "Cá",
          group: "Dưới nước",
          fallback: fb("wave", "sky-blue", "🐟", "Cá"),
        },
        {
          item_key: "sort-shrimp",
          label: "Tôm",
          group: "Dưới nước",
          fallback: fb("wave", "coral-peach", "🦐", "Tôm"),
        },
        {
          item_key: "sort-crab",
          label: "Cua",
          group: "Dưới nước",
          fallback: fb("wave", "berry-rose", "🦀", "Cua"),
        },
        {
          item_key: "sort-cat",
          label: "Mèo",
          group: "Trên cạn",
          fallback: fb("circle", "warm-sun", "🐱", "Mèo"),
        },
        {
          item_key: "sort-chicken",
          label: "Gà",
          group: "Trên cạn",
          fallback: fb("sun", "warm-sun", "🐔", "Gà"),
        },
        {
          item_key: "sort-buffalo",
          label: "Trâu",
          group: "Trên cạn",
          fallback: fb("rounded-square", "sand-cream", "🐃", "Trâu"),
        },
      ],
      success_feedback_vi:
        "Bé đã suy nghĩ thật chăm chú, các bạn đã về đúng nhà rồi.",
      gentle_hint_vi: "Bé nghĩ xem bạn ấy thở và sống ở đâu nhé, thử lại nào!",
    },
  },
];

const CHOI_CREATIVE: readonly CreativeLabActivity[] = [
  {
    key: "choi-animals-collage-creative-lab",
    title_vi: "Dán bức tranh khu vườn thú nhỏ",
    summary_vi:
      "Bé chọn màu nền rồi dán các bạn động vật vào bức tranh của riêng mình.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "visual-arts",
    strand_key: "drawing-composition",
    age_stage: "choi-4-5",
    disposition_keys: ["creativity", "multiliteracy"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 6,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("diamond", "meadow-green", "🖼️", "Khu vườn thú nhỏ"),
    payload: {
      studio: "collage-mix",
      prompt_vi:
        "Bé chọn màu nền rồi dán các bạn động vật vào khu vườn thú của bé nhé!",
      palette_tokens: ["meadow-green", "sky-blue"],
      completion_message_vi:
        "Bé đã chọn và sắp xếp thật chăm chú cho khu vườn thú nhỏ!",
      stickers: [
        { sticker_key: "sticker-fish", label: "Con cá", symbol: "🐟" },
        { sticker_key: "sticker-bird", label: "Con chim", symbol: "🐦" },
        { sticker_key: "sticker-rabbit", label: "Con thỏ", symbol: "🐰" },
        { sticker_key: "sticker-frog", label: "Con ếch", symbol: "🐸" },
      ],
    },
  },
];

const CHOI_INQUIRY: readonly InquiryDialogueActivity[] = [
  {
    key: "choi-animals-care-inquiry",
    title_vi: "Chú mèo con lạc đường",
    summary_vi:
      "Bé cùng người lớn trò chuyện về cách chăm sóc và giúp đỡ một bạn mèo con đang lạc.",
    kind: "inquiry-dialogue",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "p4c-tokkatsu",
    age_stage: "choi-4-5",
    disposition_keys: ["empathy-agency", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 3,
      difficulty: 2,
    },
    fallback: fb("heart", "lavender-soft", "🐱", "Chú mèo con lạc đường"),
    payload: {
      scenario_vi:
        "Trước cổng nhà bé có một chú mèo con đang kêu meo meo, trông chú ấy rất đói và sợ.",
      focus: "p4c",
      scene_symbols: ["🐱", "🏠", "💧"],
      open_questions: [
        "Theo bé, chú mèo con đang cảm thấy thế nào?",
        "Bé có thể giúp chú mèo bằng những cách nào?",
        "Vì sao chúng ta cần nhẹ nhàng với các bạn động vật?",
      ],
      thought_starters: [
        "Gọi người lớn đến giúp",
        "Nói nhỏ và không làm chú sợ",
        "Cho chú một ít nước sạch",
      ],
      adult_facilitation_tip_vi:
        "Hỏi thêm vì sao thay vì đưa đáp án; nhắc bé nhờ người lớn khi gặp con vật lạ.",
      closing_message_vi:
        "Cảm ơn bé đã chia sẻ! Biết quan tâm và nhẹ nhàng với bạn động vật thật đáng quý.",
    },
  },
];

// ---------------------------------------------------------------------------
// Tiền Tiểu Học 5–6 tuổi
// ---------------------------------------------------------------------------

const PREK_LITERACY: readonly LiteracyTraceActivity[] = [
  {
    key: "prek-animals-fish-literacy-tone",
    title_vi: "Nghe dấu sắc: cá",
    summary_vi:
      "Bé nghe tiếng “cá” rồi chọn đúng tiếng có dấu sắc trong các tiếng gần giống nhau.",
    kind: "literacy-trace",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "vietnamese-letters-tones",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "persistence"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 6,
      criteria_count: 2,
      step_count: 2,
      difficulty: 3,
    },
    fallback: fb("rounded-square", "sky-blue", "🐟", "Nghe dấu sắc: cá"),
    payload: {
      mode: "tone-mark",
      success_feedback_vi: "Bé đã nghe thật chăm chú tiếng “cá”!",
      gentle_hint_vi:
        "Không sao đâu, mình nghe lại tiếng “cá” rồi thử lần nữa nhé!",
      target_grapheme: "cá",
      spoken_phoneme: "cá",
      base_syllable: "ca",
      prompt_vi:
        "Con cá bơi trong bể. Bé nghe tiếng “cá” rồi chọn tiếng có dấu sắc nhé!",
      example_words: [
        {
          word: "cá",
          spoken_text: "con cá",
          fallback: fb("wave", "sky-blue", "🐟", "Con cá"),
        },
      ],
      choices: [
        choice("tone-ca-ngang", "ca", false),
        choice("tone-ca-sac", "cá", true),
        choice("tone-ca-huyen", "cà", false),
        choice("tone-ca-hoi", "cả", false),
        choice("tone-ca-nga", "cã", false),
        choice("tone-ca-nang", "cạ", false),
      ],
    },
  },
];

const PREK_THINK_PLAY: readonly ThinkPlayActivity[] = [
  {
    key: "prek-animals-frog-cycle-think-play",
    title_vi: "Vòng đời của ếch con",
    summary_vi:
      "Bé sắp xếp bốn hình theo thứ tự ếch lớn lên từ trứng đến ếch trưởng thành.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "pre-k-5-6",
    disposition_keys: ["curiosity", "persistence"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("leaf", "meadow-green", "🐸", "Vòng đời của ếch con"),
    payload: {
      template: "sequence-pattern",
      prompt_vi:
        "Bé xếp các hình theo thứ tự ếch lớn lên: từ bé nhất đến lớn nhất nhé!",
      items: [
        {
          item_key: "frog-egg",
          label: "Trứng ếch",
          order_index: 0,
          fallback: fb("circle", "sand-cream", "🥚", "Trứng ếch"),
        },
        {
          item_key: "frog-tadpole",
          label: "Nòng nọc",
          order_index: 1,
          fallback: fb("wave", "sky-blue", "🐟", "Nòng nọc"),
        },
        {
          item_key: "frog-young",
          label: "Ếch con",
          order_index: 2,
          fallback: fb("leaf", "meadow-green", "🐸", "Ếch con"),
        },
        {
          item_key: "frog-adult",
          label: "Ếch trưởng thành",
          order_index: 3,
          fallback: fb("leaf", "meadow-green", "🐸", "Ếch trưởng thành"),
        },
      ],
      success_feedback_vi:
        "Bé đã suy nghĩ thật chăm chú để xếp cách ếch lớn lên.",
      gentle_hint_vi: "Bé nghĩ xem hình nào nhỏ nhất, thử xếp lại nhé!",
    },
  },
];

const PREK_INQUIRY: readonly InquiryDialogueActivity[] = [
  {
    key: "prek-animals-favorite-inquiry",
    title_vi: "Kể về bạn động vật bé yêu thích",
    summary_vi:
      "Show and Tell: bé kể về một bạn động vật bé thích và vì sao bé thích bạn ấy.",
    kind: "inquiry-dialogue",
    phase: "apply-reflect",
    domain_key: "vietnamese-language",
    strand_key: "show-and-tell",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("star", "warm-sun", "🦁", "Kể về bạn động vật bé yêu thích"),
    payload: {
      scenario_vi:
        "Bé hãy nghĩ về một bạn động vật bé yêu thích nhất, ở nhà, ở sở thú hoặc trong sách truyện.",
      focus: "show-tell",
      scene_symbols: ["🐶", "🐘", "🦁", "🐧"],
      open_questions: [
        "Bạn động vật bé thích nhất là bạn nào?",
        "Bạn ấy trông như thế nào và kêu ra sao?",
        "Vì sao bé thích bạn ấy hơn các bạn khác?",
      ],
      thought_starters: [
        "Bạn ấy có lông mềm",
        "Bạn ấy kêu rất to",
        "Bạn ấy sống ở rừng",
      ],
      adult_facilitation_tip_vi:
        "Để bé tự kể, gợi mở bằng câu hỏi vì sao và tiếp theo thì sao; không sửa lời nói của bé.",
      closing_message_vi:
        "Cảm ơn bé đã kể thật chăm chú! Mỗi bạn động vật đều có điều đặc biệt riêng.",
    },
  },
];

const PREK_MILESTONE: readonly MilestoneCheckActivity[] = [
  {
    key: "prek-animals-care-milestone",
    title_vi: "Quan sát: hiểu và chăm sóc bạn động vật",
    summary_vi:
      "Người lớn ghi nhận bé hiểu nhu cầu, nơi ở và cách đối xử nhẹ nhàng với động vật.",
    kind: "milestone-check",
    phase: "apply-reflect",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "pre-k-5-6",
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 3,
      difficulty: 2,
    },
    fallback: fb("heart", "coral-peach", "📋", "Quan sát bạn động vật"),
    payload: {
      domain_context_vi:
        "Quan sát cách bé nói về nhu cầu, nơi ở và cách đối xử với các bạn động vật trong sinh hoạt hằng ngày.",
      observations: [
        {
          observation_key: "animal-needs-naming",
          behavior_vi:
            "Bé nói được con vật cần gì để sống khỏe (nước, thức ăn, nhà).",
          levels: {
            not_yet_vi: "Bé chưa nói được điều con vật cần để sống.",
            with_prompt_vi: "Bé nói được một điều khi có người lớn gợi ý.",
            confident_vi: "Bé tự nói được ít nhất hai điều con vật cần.",
          },
        },
        {
          observation_key: "animal-habitat-matching",
          behavior_vi: "Bé chỉ đúng nơi sống của một số con vật quen thuộc.",
          levels: {
            not_yet_vi: "Bé chưa chỉ được nơi sống của con vật.",
            with_prompt_vi: "Bé chỉ đúng nơi sống khi có gợi ý bằng hình ảnh.",
            confident_vi: "Bé tự nói đúng nơi sống của nhiều con vật.",
          },
        },
        {
          observation_key: "animal-gentle-handling",
          behavior_vi: "Bé đối xử nhẹ nhàng, không làm đau hay dọa con vật.",
          levels: {
            not_yet_vi: "Bé còn chạm mạnh hoặc đuổi con vật.",
            with_prompt_vi: "Bé nhẹ nhàng hơn khi được nhắc.",
            confident_vi: "Bé tự giữ nhẹ nhàng và biết nhờ người lớn khi cần.",
          },
        },
      ],
    },
  },
];

export const ANIMALS_AROUND_ACTIVITIES: readonly Activity[] = [
  ...TODDLER_EXPLORE_CARDS,
  ...TODDLER_REAL_WORLD,
  ...CHOI_EXPLORE_CARDS,
  ...CHOI_THINK_PLAY,
  ...CHOI_CREATIVE,
  ...CHOI_INQUIRY,
  ...PREK_LITERACY,
  ...PREK_THINK_PLAY,
  ...PREK_INQUIRY,
  ...PREK_MILESTONE,
];

export const ANIMALS_AROUND_UNITS: readonly LearningUnit[] = [
  {
    key: "toddler-animals-pets-free",
    title_vi: "Làm Quen Bạn Vật Nuôi",
    summary_vi:
      "Bé 2–3 tuổi nghe tiếng kêu của các bạn vật nuôi và bạn ở nông trại cùng người lớn.",
    theme_key: "animals-around",
    age_stage: "toddler-2-3",
    primary_domain_key: "science-steam",
    domain_keys: ["science-steam", "music-rhythm"],
    disposition_keys: ["curiosity", "multiliteracy"],
    access_tier: "free",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-animals-pets-explore-card",
      "toddler-animals-voices-explore-card",
    ],
    adult_guidance_vi:
      "Ngồi cạnh bé, nói chậm và lặp lại tiếng kêu của từng bạn; để bé tự chạm và bắt chước theo nhịp của bé.",
    fallback: fb(
      "circle",
      "warm-sun",
      "🐾",
      "Làm quen bạn vật nuôi",
      "bell-happy"
    ),
  },
  {
    key: "toddler-animals-care-free",
    title_vi: "Chăm Sóc Bạn Thú Nhẹ Nhàng",
    summary_vi:
      "Bé 2–3 tuổi đút ăn cho thú bông rồi tập chào và vuốt ve nhẹ nhàng cùng người lớn.",
    theme_key: "animals-around",
    age_stage: "toddler-2-3",
    primary_domain_key: "sel-life-skills",
    domain_keys: ["sel-life-skills", "physical-health"],
    disposition_keys: ["empathy-agency"],
    access_tier: "free",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-animals-feed-real-world",
      "toddler-animals-greet-real-world",
    ],
    adult_guidance_vi:
      "Ngồi cạnh bé, làm mẫu động tác nhẹ nhàng trước; để bé tự thử theo nhịp của bé và luôn giữ khoảng cách an toàn với vật nuôi thật.",
    fallback: fb("circle", "warm-sun", "🧸", "Chăm sóc bạn thú", "bell-happy"),
  },
  {
    key: "choi-animals-habitat-login",
    title_vi: "Nhà Của Các Bạn Động Vật",
    summary_vi:
      "Bé 4–5 tuổi khám phá nơi ở của loài vật, phân loại, sáng tạo tranh dán và trò chuyện về cách chăm sóc.",
    theme_key: "animals-around",
    age_stage: "choi-4-5",
    primary_domain_key: "science-steam",
    domain_keys: [
      "science-steam",
      "mathematics",
      "visual-arts",
      "sel-life-skills",
    ],
    disposition_keys: ["curiosity", "creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 15,
    activity_keys: [
      "choi-animals-habitat-explore-card",
      "choi-animals-sort-think-play",
      "choi-animals-collage-creative-lab",
      "choi-animals-care-inquiry",
    ],
    adult_guidance_vi:
      "Để bé tự nêu dự đoán về nơi ở của từng bạn, sau đó cùng bé trò chuyện về cách giúp đỡ động vật mà không áp đặt đáp án.",
    fallback: fb(
      "house",
      "meadow-green",
      "🏡",
      "Nhà của các bạn động vật",
      "bell-happy"
    ),
  },
  {
    key: "prek-animals-life-standard",
    title_vi: "Bạn Động Vật Lớn Lên Và Được Yêu Thương",
    summary_vi:
      "Bé 5–6 tuổi nghe dấu thanh của từ “cá”, xếp vòng đời ếch, kể về bạn động vật yêu thích và cùng người lớn nhìn lại điều đã học.",
    theme_key: "animals-around",
    age_stage: "pre-k-5-6",
    primary_domain_key: "science-steam",
    domain_keys: ["science-steam", "vietnamese-language"],
    disposition_keys: ["curiosity", "multiliteracy", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 20,
    activity_keys: [
      "prek-animals-fish-literacy-tone",
      "prek-animals-frog-cycle-think-play",
      "prek-animals-favorite-inquiry",
      "prek-animals-care-milestone",
    ],
    adult_guidance_vi:
      "Cho bé tự thử và nghe lại thoải mái; khen sự cố gắng và lắng nghe câu chuyện của bé trước khi ghi nhận quan sát.",
    fallback: fb(
      "star",
      "sky-blue",
      "🐸",
      "Bạn động vật lớn lên",
      "bell-happy"
    ),
  },
];
