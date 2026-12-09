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
  StoryRhymeActivity,
  StoryRhymePage,
  ThinkPlayActivity,
  ThinkPlayItem,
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

function tpItem(
  item_key: string,
  label: string,
  fallback: ActivityFallback,
  extra: Partial<ThinkPlayItem> = {}
): ThinkPlayItem {
  return { item_key, label, ...extra, fallback };
}

function choice(
  choice_key: string,
  grapheme: string,
  is_target: boolean
): LiteracyTraceChoice {
  return { choice_key, grapheme, spoken_text: grapheme, is_target };
}

function storyPage(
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

const THINK_FEEDBACK = {
  success_feedback_vi: "Bé đã thử thật chăm chú!",
  gentle_hint_vi: "Không sao đâu, bé nhìn lại rồi thử cách khác nhé!",
};

const LITERACY_FEEDBACK = {
  success_feedback_vi: "Bé đã thử thật chăm chú!",
  gentle_hint_vi: "Không sao đâu, mình nghe lại rồi thử lần nữa nhé!",
};

// ---------------------------------------------------------------------------
// Toddler 2-3 (FREE) — lần đầu làm quen màu sắc món ăn và lời cảm ơn
// ---------------------------------------------------------------------------

const TODDLER_EXPLORE_COLORS: ExploreCardActivity = {
  key: "toddler-food-explore-colors",
  title_vi: "Chạm nghe món ăn nhiều màu",
  summary_vi:
    "Bé chạm vào thẻ lớn để nghe tên quả chuối vàng, cà chua đỏ và bát cơm trắng thơm.",
  kind: "explore-card",
  phase: "discover",
  domain_key: "physical-health",
  strand_key: "shokuiku-nutrition",
  age_stage: "toddler-2-3",
  disposition_keys: ["curiosity"],
  access_tier: "free",
  estimated_minutes: 2,
  cognitive_load: {
    object_count: 3,
    criteria_count: 1,
    step_count: 1,
    difficulty: 1,
  },
  fallback: fb("circle", "warm-sun", "🍌", "Món ăn nhiều màu"),
  payload: {
    cards: [
      {
        card_key: "food-banana",
        title: "Chuối vàng",
        spoken_text: "Quả chuối vàng, thơm ngọt. Bé ăn chuối nhé!",
        fun_fact: "Quả chuối mềm và ngọt nên rất hợp với bé đang tập nhai.",
        adult_prompt:
          "Cầm quả chuối thật cho bé sờ và ngửi, rồi cùng bé nói chậm: chuối vàng. Chỉ để bé sờ và ngửi, không ép bé ăn.",
        fallback: fb("sun", "warm-sun", "🍌", "Thẻ chuối vàng", "bell-happy"),
      },
      {
        card_key: "food-tomato",
        title: "Cà chua đỏ",
        spoken_text: "Cà chua đỏ, tròn tròn. Bé chạm cà chua nào!",
        fun_fact: "Cà chua chín có màu đỏ tươi và nhiều nước mọng.",
        adult_prompt:
          "Cho bé lăn nhẹ quả cà chua đã rửa sạch trên bàn rồi cùng gọi tên màu đỏ; chỉ để bé sờ, không bắt bé ăn nếu bé chưa muốn.",
        fallback: fb(
          "circle",
          "coral-peach",
          "🍅",
          "Thẻ cà chua đỏ",
          "tap-wood"
        ),
      },
      {
        card_key: "food-rice",
        title: "Cơm trắng",
        spoken_text: "Cơm trắng nóng hổi. Bé ăn cơm no bụng nhé!",
        fun_fact: "Mỗi hạt cơm nhỏ xíu là một hạt gạo được nấu chín.",
        adult_prompt:
          "Chỉ vào bát cơm trong bữa ăn và cùng bé nói: cơm ngon quá.",
        fallback: fb("rounded-square", "sand-cream", "🍚", "Thẻ bát cơm trắng"),
      },
    ],
  },
};

const TODDLER_THINK_PICK: ThinkPlayActivity = {
  key: "toddler-food-think-pick-banana",
  title_vi: "Chạm vào quả chuối vàng",
  summary_vi: "Bé chạm chọn quả chuối vàng giữa ba món ăn quen thuộc.",
  kind: "think-play",
  phase: "play-create",
  domain_key: "thinking-ef",
  strand_key: "detail-observation",
  age_stage: "toddler-2-3",
  disposition_keys: ["curiosity"],
  access_tier: "free",
  estimated_minutes: 1,
  cognitive_load: {
    object_count: 3,
    criteria_count: 1,
    step_count: 1,
    difficulty: 1,
  },
  fallback: fb("circle", "warm-sun", "🍌", "Chạm chuối vàng"),
  payload: {
    template: "pick",
    prompt_vi: "Bé chạm vào quả chuối vàng nào!",
    items: [
      tpItem(
        "banana",
        "Quả chuối",
        fb("sun", "warm-sun", "🍌", "Quả chuối", "bell-happy"),
        { is_target: true }
      ),
      tpItem(
        "tomato",
        "Quả cà chua",
        fb("circle", "coral-peach", "🍅", "Quả cà chua", "tap-wood")
      ),
      tpItem(
        "broccoli",
        "Bông súp lơ",
        fb("cloud", "meadow-green", "🥦", "Bông súp lơ", "marimba-up")
      ),
    ],
    ...THINK_FEEDBACK,
  },
};

const TODDLER_REAL_WORLD: RealWorldActivity = {
  key: "toddler-food-thank-you-real-world",
  title_vi: "Mời cơm và nói cảm ơn",
  summary_vi:
    "Trước bữa ăn, bé rửa tay cùng người lớn, gọi tên một món ăn và nói lời cảm ơn.",
  kind: "real-world",
  phase: "apply-reflect",
  domain_key: "sel-life-skills",
  strand_key: "montessori-self-care",
  age_stage: "toddler-2-3",
  disposition_keys: ["empathy-agency"],
  access_tier: "free",
  estimated_minutes: 2,
  cognitive_load: {
    object_count: 3,
    criteria_count: 1,
    step_count: 1,
    difficulty: 1,
  },
  fallback: fb("heart", "coral-peach", "🍽️", "Mời cơm cảm ơn", "bell-happy"),
  payload: {
    duration_minutes: 2,
    materials: [
      "Bát cơm hoặc một món ăn quen thuộc của bữa ăn gia đình",
      "Khăn lau tay nhỏ cho bé",
    ],
    steps: [
      "Cùng bé rửa tay và lau khô tay trước khi ngồi vào bàn ăn.",
      "Chỉ vào một món ăn và cùng bé nói chậm tên món đó (cơm, chuối, cà chua).",
      "Cùng bé chắp tay hoặc vẫy tay và nói: Con mời cả nhà ăn cơm, cảm ơn mẹ.",
    ],
    taiwa_questions: [
      "Hôm nay bé thích món nào nhất nhỉ?",
      "Món này màu gì hả bé?",
    ],
    safety_note:
      "Luôn ngồi cạnh bé khi ăn, cắt nhỏ thức ăn (bỏ hạt, bỏ xương) phù hợp với độ tuổi và không mời món bé đang bị dị ứng.",
    fallback: fb("heart", "coral-peach", "🍽️", "Minh họa mời cơm", "bell-happy"),
  },
};

// ---------------------------------------------------------------------------
// Mầm 3-4 (LOGIN) — hạt gạo thành bữa cơm, món ăn đến từ đâu, thử món mới
// ---------------------------------------------------------------------------

const MAM_RHYME_RICE: StoryRhymeActivity = {
  key: "mam-food-rhyme-rice",
  title_vi: "Bài đồng dao hạt gạo thơm",
  summary_vi:
    "Bé nghe bài vè ngắn về hạt lúa, bác nông dân và nồi cơm thơm của mẹ rồi chạm cùng các nhân vật.",
  kind: "story-rhyme",
  phase: "discover",
  domain_key: "vietnamese-language",
  strand_key: "folk-rhymes-phonics",
  age_stage: "mam-3-4",
  disposition_keys: ["multiliteracy", "empathy-agency"],
  access_tier: "login",
  estimated_minutes: 3,
  cognitive_load: {
    object_count: 4,
    criteria_count: 1,
    step_count: 2,
    difficulty: 1,
  },
  fallback: fb("leaf", "warm-sun", "🌾", "Vè hạt gạo thơm"),
  payload: {
    mode: "rhyme",
    pages: [
      storyPage(
        "rice-seed",
        "Hạt lúa nằm ngủ đất mềm, nắng mưa chăm sóc mỗi đêm mỗi ngày.",
        "Bé chạm vào bác nông dân để chào bác nhé!",
        "Bác nông dân",
        "Bác cười và vẫy tay chào bé.",
        "👨‍🌾",
        "leaf",
        "meadow-green"
      ),
      storyPage(
        "rice-harvest",
        "Lúa lên xanh biếc rồi vàng, bác nông dân gặt rộn ràng cả đồng.",
        "Bé chạm vào bông lúa vàng nhé!",
        "Bông lúa vàng",
        "Bông lúa đung đưa theo gió.",
        "🌾",
        "sun",
        "warm-sun"
      ),
      storyPage(
        "rice-cook",
        "Nồi cơm sôi, khói thơm lừng, mẹ gọi cả nhà vui mừng ăn cơm.",
        "Bé chạm vào nồi cơm để ngửi hương thơm nào!",
        "Nồi cơm nóng",
        "Nồi cơm bốc khói thơm phức.",
        "🍚",
        "rounded-square",
        "sand-cream"
      ),
      storyPage(
        "rice-thanks",
        "Bé chắp tay nói dịu dàng, cảm ơn bác, cảm ơn mẹ, cơm thơm ngon ghê.",
        "Bé chạm vào mẹ rồi cùng nói lời cảm ơn nhé!",
        "Mẹ yêu",
        "Mẹ mỉm cười và ôm bé thật chặt.",
        "👩",
        "heart",
        "coral-peach"
      ),
    ],
    closing_questions: [
      "Hạt gạo đi qua những ai rồi mới thành bát cơm của bé?",
      "Trước khi ăn cơm, bé muốn nói gì với mẹ?",
    ],
    emotion_choices: [
      {
        choice_key: "feel-thankful",
        label_vi: "Bé thấy biết ơn",
        response_vi:
          "Lời cảm ơn của bé làm mọi người thật vui. Mình cùng kể cho bố mẹ nghe nhé!",
        fallback: fb(
          "heart",
          "berry-rose",
          "🙏",
          "Bé thấy biết ơn",
          "bell-happy"
        ),
      },
      {
        choice_key: "feel-hungry",
        label_vi: "Bé thấy đói bụng",
        response_vi:
          "Bụng bé reo ọc ọc rồi! Mình cùng rửa tay để ăn cơm thôi nào.",
        fallback: fb("sun", "warm-sun", "😋", "Bé thấy đói bụng"),
      },
    ],
  },
};

const MAM_THINK_PAIR: ThinkPlayActivity = {
  key: "mam-food-think-pair-source",
  title_vi: "Món ăn đến từ đâu?",
  summary_vi:
    "Bé ghép bông lúa với bát cơm và bò sữa với ly sữa để biết món ăn từ đâu mà có.",
  kind: "think-play",
  phase: "play-create",
  domain_key: "science-steam",
  strand_key: "living-things-ecology",
  age_stage: "mam-3-4",
  disposition_keys: ["curiosity"],
  access_tier: "login",
  estimated_minutes: 3,
  cognitive_load: {
    object_count: 4,
    criteria_count: 1,
    step_count: 2,
    difficulty: 2,
  },
  fallback: fb("leaf", "meadow-green", "🥛", "Món ăn đến từ đâu"),
  payload: {
    template: "pair-match",
    prompt_vi: "Chạm vào món ăn rồi chạm vào nơi nó được làm ra nhé!",
    items: [
      tpItem(
        "rice-plant",
        "Bông lúa",
        fb("leaf", "warm-sun", "🌾", "Bông lúa"),
        {
          match_key: "rice-bowl",
        }
      ),
      tpItem(
        "rice-bowl",
        "Bát cơm",
        fb("rounded-square", "sand-cream", "🍚", "Bát cơm", "bell-happy"),
        { match_key: "rice-plant" }
      ),
      tpItem("cow", "Bò sữa", fb("circle", "sky-blue", "🐄", "Bò sữa"), {
        match_key: "milk-glass",
      }),
      tpItem(
        "milk-glass",
        "Ly sữa",
        fb("cloud", "lavender-soft", "🥛", "Ly sữa", "bell-happy"),
        { match_key: "cow" }
      ),
    ],
    ...THINK_FEEDBACK,
  },
};

const MAM_CREATIVE_DRAW: CreativeLabActivity = {
  key: "mam-food-creative-draw-meal",
  title_vi: "Vẽ bữa cơm của bé",
  summary_vi:
    "Bé tự do vẽ đĩa thức ăn nhiều màu mà bé thích bằng ba màu rực rỡ.",
  kind: "creative-lab",
  phase: "play-create",
  domain_key: "visual-arts",
  strand_key: "drawing-composition",
  age_stage: "mam-3-4",
  disposition_keys: ["creativity"],
  access_tier: "login",
  estimated_minutes: 3,
  cognitive_load: {
    object_count: 4,
    criteria_count: 1,
    step_count: 2,
    difficulty: 1,
  },
  fallback: fb("circle", "coral-peach", "🍽️", "Vẽ bữa cơm"),
  payload: {
    studio: "free-draw",
    prompt_vi:
      "Bé hãy vẽ những món ngon trên đĩa của bé bằng các màu bé thích nhé!",
    palette_tokens: ["warm-sun", "meadow-green", "coral-peach"],
    completion_message_vi: "Bé đã vẽ bữa cơm thật chăm chú!",
    brush_sizes: [18],
    background_symbol: "🍽️",
  },
};

const MAM_INQUIRY_NEW_DISH: InquiryDialogueActivity = {
  key: "mam-food-inquiry-new-dish",
  title_vi: "Món lạ trên đĩa của Bông",
  summary_vi:
    "Bé và người lớn trò chuyện về cảm giác khi gặp một món ăn chưa từng thử.",
  kind: "inquiry-dialogue",
  phase: "apply-reflect",
  domain_key: "sel-life-skills",
  strand_key: "emotion-regulation",
  age_stage: "mam-3-4",
  disposition_keys: ["empathy-agency", "growth-mindset"],
  access_tier: "login",
  estimated_minutes: 3,
  cognitive_load: {
    object_count: 3,
    criteria_count: 1,
    step_count: 2,
    difficulty: 1,
  },
  fallback: fb("heart", "meadow-green", "💬", "Món lạ trên đĩa"),
  payload: {
    scenario_vi:
      "Trên đĩa của bạn Bông hôm nay có một loại rau lạ mà Bông chưa từng ăn bao giờ.",
    focus: "sel",
    scene_symbols: ["🥦", "🧒", "🍽️"],
    open_questions: [
      "Bé nghĩ bạn Bông đang cảm thấy thế nào khi nhìn món lạ?",
      "Bạn Bông có thể làm gì để thử món lạ một cách nhẹ nhàng?",
      "Khi gặp món mới, bé đã làm gì?",
    ],
    thought_starters: [
      "Ngửi thử trước",
      "Cắn một miếng nhỏ",
      "Hỏi mẹ món này tên gì",
    ],
    adult_facilitation_tip_vi:
      "Gọi tên cảm xúc của bé (bé hơi lạ nhỉ), không ép bé ăn; chấp nhận cả khi bé chỉ muốn ngửi hoặc nhìn. Hỏi trước về món bé bị dị ứng.",
    closing_message_vi:
      "Cảm ơn bé đã kể! Thử món mới cần một chút can đảm, và bé có thể thử theo cách của mình.",
  },
};

// ---------------------------------------------------------------------------
// Chồi 4-5 (LOGIN) — bốn nhóm thức ăn trong mâm cơm Việt
// ---------------------------------------------------------------------------

const CHOI_EXPLORE_GROUPS: ExploreCardActivity = {
  key: "choi-food-explore-four-groups",
  title_vi: "Bốn nhóm thức ăn trong mâm cơm",
  summary_vi:
    "Bé làm quen với nhóm bột đường, đạm, chất béo, rau củ và trái cây qua những món quen thuộc của mâm cơm Việt.",
  kind: "explore-card",
  phase: "discover",
  domain_key: "physical-health",
  strand_key: "shokuiku-nutrition",
  age_stage: "choi-4-5",
  disposition_keys: ["curiosity", "reflectiveness"],
  access_tier: "login",
  estimated_minutes: 3,
  cognitive_load: {
    object_count: 4,
    criteria_count: 2,
    step_count: 2,
    difficulty: 2,
  },
  fallback: fb("rounded-square", "sand-cream", "🍱", "Bốn nhóm thức ăn"),
  payload: {
    cards: [
      {
        card_key: "group-starch",
        title: "Nhóm bột đường",
        spoken_text:
          "Cơm, bún và bánh mì cho bé nhiều sức lực để chạy nhảy cả ngày.",
        fun_fact: "Hạt gạo được gặt từ cây lúa trên cánh đồng rộng.",
        adult_prompt: "Hỏi bé hôm nay bé đã ăn món nào thuộc nhóm bột đường.",
        fallback: fb("rounded-square", "sand-cream", "🍚", "Nhóm bột đường"),
      },
      {
        card_key: "group-protein",
        title: "Nhóm đạm",
        spoken_text: "Cá, trứng và đậu hũ giúp cơ thể bé cao lên và khỏe mạnh.",
        fun_fact:
          "Chất đạm trong thức ăn giúp cơ bắp và xương của bé lớn lên mỗi ngày.",
        adult_prompt: "Cùng bé kể xem trong bữa tối nhà mình có món đạm nào.",
        fallback: fb("circle", "coral-peach", "🐟", "Nhóm đạm", "tap-wood"),
      },
      {
        card_key: "group-fat",
        title: "Nhóm chất béo",
        spoken_text:
          "Dầu ăn và mỡ giúp bé ấm bụng, có sức và giúp cơ thể dùng được vitamin.",
        fun_fact:
          "Chỉ cần một chút dầu ăn trong món xào là cơ thể đã hấp thu vitamin từ rau dễ hơn.",
        adult_prompt:
          "Cùng bé tìm xem món xào hay món chiên nhà mình nấu bằng gì: dầu ăn.",
        fallback: fb("circle", "warm-sun", "🫒", "Nhóm chất béo", "bell-happy"),
      },
      {
        card_key: "group-veggie-fruit",
        title: "Nhóm rau củ và trái cây",
        spoken_text:
          "Rau muống, cà rốt, chuối và cam chứa nhiều vitamin và chất khoáng, giúp bụng bé dễ chịu và mắt bé sáng.",
        fun_fact:
          "Rau xanh, củ cam, quả đỏ mỗi màu mang một món quà khác nhau.",
        adult_prompt: "Mời bé đếm xem trên mâm có mấy màu rau củ và trái cây.",
        fallback: fb(
          "leaf",
          "meadow-green",
          "🥬",
          "Nhóm rau củ và trái cây",
          "marimba-up"
        ),
      },
    ],
  },
};

const CHOI_THINK_SORT: ThinkPlayActivity = {
  key: "choi-food-think-sort-plate",
  title_vi: "Xếp món ăn vào đúng nhóm",
  summary_vi:
    "Bé xếp cơm, bánh mì, con cá, dầu ăn, rau cải và quả cam vào bốn nhóm: bột đường, đạm, chất béo, rau củ và trái cây.",
  kind: "think-play",
  phase: "play-create",
  domain_key: "mathematics",
  strand_key: "classification-sets",
  age_stage: "choi-4-5",
  disposition_keys: ["persistence"],
  access_tier: "login",
  estimated_minutes: 4,
  cognitive_load: {
    object_count: 6,
    criteria_count: 2,
    step_count: 2,
    difficulty: 2,
  },
  fallback: fb("rounded-square", "meadow-green", "🍱", "Xếp nhóm món ăn"),
  payload: {
    template: "sort-groups",
    prompt_vi: "Đặt mỗi món ăn vào đúng nhóm của nó nhé!",
    items: [
      tpItem("rice", "Cơm", fb("rounded-square", "sand-cream", "🍚", "Cơm"), {
        group: "Bột đường",
      }),
      tpItem("bread", "Bánh mì", fb("heart", "warm-sun", "🍞", "Bánh mì"), {
        group: "Bột đường",
      }),
      tpItem("fish", "Con cá", fb("wave", "sky-blue", "🐟", "Con cá"), {
        group: "Đạm",
      }),
      tpItem("oil", "Dầu ăn", fb("circle", "warm-sun", "🫒", "Dầu ăn"), {
        group: "Chất béo",
      }),
      tpItem(
        "cabbage",
        "Rau cải",
        fb("leaf", "meadow-green", "🥬", "Rau cải"),
        {
          group: "Rau củ và trái cây",
        }
      ),
      tpItem("orange", "Quả cam", fb("sun", "coral-peach", "🍊", "Quả cam"), {
        group: "Rau củ và trái cây",
      }),
    ],
    ...THINK_FEEDBACK,
  },
};

const CHOI_CREATIVE_COLLAGE: CreativeLabActivity = {
  key: "choi-food-creative-collage-plate",
  title_vi: "Ghép mâm cơm cân bằng",
  summary_vi:
    "Bé chọn và đặt các hình dán cơm, cá, dầu ăn và rau để tự bày một mâm cơm đủ bốn nhóm.",
  kind: "creative-lab",
  phase: "play-create",
  domain_key: "visual-arts",
  strand_key: "crafts-modeling",
  age_stage: "choi-4-5",
  disposition_keys: ["creativity", "empathy-agency"],
  access_tier: "login",
  estimated_minutes: 4,
  cognitive_load: {
    object_count: 6,
    criteria_count: 1,
    step_count: 2,
    difficulty: 2,
  },
  fallback: fb("sun", "warm-sun", "🥗", "Ghép mâm cơm"),
  payload: {
    studio: "collage-mix",
    prompt_vi:
      "Bé chọn những món bé thích để bày thành mâm cơm của riêng mình nhé!",
    palette_tokens: ["warm-sun", "meadow-green"],
    completion_message_vi: "Bé đã chọn món thật chăm chú để bày mâm cơm!",
    stickers: [
      { sticker_key: "sticker-rice", label: "Bát cơm", symbol: "🍚" },
      { sticker_key: "sticker-fish", label: "Con cá", symbol: "🐟" },
      { sticker_key: "sticker-oil", label: "Dầu ăn", symbol: "🫒" },
      { sticker_key: "sticker-veggie", label: "Rau xanh", symbol: "🥬" },
    ],
  },
};

const CHOI_MILESTONE_VARIETY: MilestoneCheckActivity = {
  key: "choi-food-milestone-variety",
  title_vi: "Quan sát ăn đa dạng",
  summary_vi:
    "Ghi nhận bé thử món mới và gọi tên nhóm thức ăn trong bữa cơm gia đình.",
  kind: "milestone-check",
  phase: "apply-reflect",
  domain_key: "physical-health",
  strand_key: "shokuiku-nutrition",
  age_stage: "choi-4-5",
  disposition_keys: ["growth-mindset", "reflectiveness"],
  access_tier: "login",
  estimated_minutes: 2,
  cognitive_load: {
    object_count: 2,
    criteria_count: 1,
    step_count: 1,
    difficulty: 1,
  },
  fallback: fb(
    "star",
    "meadow-green",
    "📝",
    "Quan sát ăn đa dạng",
    "breeze-gentle"
  ),
  payload: {
    domain_context_vi:
      "Quan sát vài thói quen ăn uống quen thuộc của bé trong tuần qua. Chỉ để bố mẹ theo dõi, không dùng để so sánh hay chấm điểm bé.",
    observations: [
      {
        observation_key: "try-one-bite",
        behavior_vi: "Bé thử một miếng nhỏ khi gặp món ăn mới.",
        levels: {
          not_yet_vi: "Chưa thấy bé muốn thử món mới.",
          with_prompt_vi:
            "Bé thử một miếng khi người lớn cùng ăn và động viên.",
          confident_vi: "Bé tự thử món mới mà không cần nhắc.",
        },
      },
      {
        observation_key: "name-food-group",
        behavior_vi:
          "Bé gọi được tên nhóm của một món ăn (bột đường, đạm, chất béo, rau củ và trái cây).",
        levels: {
          not_yet_vi: "Chưa thấy bé gọi tên nhóm thức ăn.",
          with_prompt_vi: "Bé gọi tên nhóm khi người lớn gợi ý bằng câu hỏi.",
          confident_vi: "Bé tự nói món này thuộc nhóm nào.",
        },
      },
    ],
  },
};

// ---------------------------------------------------------------------------
// Lá 5-6 (STANDARD) — hành trình hạt gạo, đi chợ, không lãng phí thức ăn
// ---------------------------------------------------------------------------

const PREK_STORY_MARKET: StoryRhymeActivity = {
  key: "prek-food-story-market-day",
  title_vi: "Bông đi chợ cùng bà",
  summary_vi:
    "Câu chuyện bé Bông cùng bà đi chợ chọn rau, cá, gạo và học cách trân trọng từng món ăn.",
  kind: "story-rhyme",
  phase: "discover",
  domain_key: "vietnamese-language",
  strand_key: "storytelling-expression",
  age_stage: "pre-k-5-6",
  disposition_keys: ["multiliteracy", "empathy-agency"],
  access_tier: "standard",
  estimated_minutes: 5,
  cognitive_load: {
    object_count: 4,
    criteria_count: 2,
    step_count: 3,
    difficulty: 2,
  },
  fallback: fb("house", "meadow-green", "🧺", "Bông đi chợ cùng bà"),
  payload: {
    mode: "story",
    pages: [
      storyPage(
        "market-morning",
        "Sáng sớm, bà dắt bé Bông đi chợ. Bà bảo: hôm nay mình mua đủ rau, cá và gạo cho cả nhà.",
        "Bé chạm vào chiếc giỏ của bà nhé!",
        "Chiếc giỏ đi chợ",
        "Giỏ mây khẽ đung đưa, đang chờ được đầy.",
        "🧺",
        "house",
        "sand-cream"
      ),
      storyPage(
        "market-veggie",
        "Bà chọn bó rau muống xanh tươi. Cô bán rau cười: rau này vừa hái sáng nay đấy.",
        "Bé chạm vào bó rau muống để nghe cô bán rau nói nhé!",
        "Cô bán rau",
        "Cô gói rau thật cẩn thận cho bà.",
        "🥬",
        "leaf",
        "meadow-green"
      ),
      storyPage(
        "market-fish",
        "Chú bán cá chỉ vào con cá lấp lánh. Bông hỏi: cá từ sông hay từ biển ạ?",
        "Bé chạm vào con cá để xem chú bán cá trả lời nhé!",
        "Chú bán cá",
        "Chú kể cá được các bác ngư dân đánh bắt từ rất sớm.",
        "🐟",
        "wave",
        "sky-blue"
      ),
      storyPage(
        "market-home",
        "Về nhà, cả nhà cùng nấu bữa cơm. Bông nói: cảm ơn các cô chú đã mang thức ăn đến cho nhà mình.",
        "Bé chạm vào mâm cơm rồi cùng nói lời cảm ơn nhé!",
        "Mâm cơm nhà Bông",
        "Mâm cơm đầy đặn, cả nhà cùng cười vui.",
        "🍲",
        "sun",
        "warm-sun"
      ),
    ],
    closing_questions: [
      "Những món nào bà đã mua ở chợ hôm nay?",
      "Ai đã giúp thức ăn đến được mâm cơm nhà Bông?",
    ],
  },
};

const PREK_LITERACY_BLEND: LiteracyTraceActivity = {
  key: "prek-food-literacy-blend-com",
  title_vi: "Ghép vần: c + ơm",
  summary_vi: "Bé nghe từng mảnh âm rồi ghép thành tiếng “cơm”.",
  kind: "literacy-trace",
  phase: "play-create",
  domain_key: "vietnamese-language",
  strand_key: "syllable-blending",
  age_stage: "pre-k-5-6",
  disposition_keys: ["multiliteracy", "persistence"],
  access_tier: "standard",
  estimated_minutes: 5,
  cognitive_load: {
    object_count: 4,
    criteria_count: 2,
    step_count: 3,
    difficulty: 3,
  },
  fallback: fb("rounded-square", "sand-cream", "🍚", "Ghép vần cơm"),
  payload: {
    mode: "syllable-blend",
    ...LITERACY_FEEDBACK,
    target_grapheme: "cơm",
    spoken_phoneme: "cơm",
    prompt_vi:
      "Bé chạm hai mảnh “c” và “ơm” đặt vào hai ô để ghép thành tiếng nhé!",
    example_words: [
      {
        word: "cơm",
        spoken_text: "bát cơm",
        fallback: fb("circle", "sand-cream", "🍚", "cơm"),
      },
    ],
    blend: {
      onset: "c",
      spoken_onset: "cờ",
      rime: "ơm",
      spoken_rime: "ơm",
      result: "cơm",
      spoken_result: "cơm",
    },
    distractor_parts: [
      { text: "b", spoken_text: "bờ" },
      { text: "ao", spoken_text: "ao" },
    ],
  },
};

const PREK_THINK_SEQUENCE: ThinkPlayActivity = {
  key: "prek-food-think-rice-sequence",
  title_vi: "Từ hạt mạ đến bát cơm",
  summary_vi: "Bé sắp xếp năm bước để cây lúa trở thành bát cơm trên mâm.",
  kind: "think-play",
  phase: "play-create",
  domain_key: "mathematics",
  strand_key: "patterns-rules",
  age_stage: "pre-k-5-6",
  disposition_keys: ["reflectiveness", "persistence"],
  access_tier: "standard",
  estimated_minutes: 5,
  cognitive_load: {
    object_count: 5,
    criteria_count: 1,
    step_count: 4,
    difficulty: 3,
  },
  fallback: fb("leaf", "warm-sun", "🌾", "Hành trình hạt gạo"),
  payload: {
    template: "sequence-pattern",
    prompt_vi: "Chạm lần lượt từ cây mạ non đến bát cơm nóng nhé!",
    items: [
      tpItem(
        "rice-seedling",
        "Gieo mạ",
        fb("leaf", "meadow-green", "🌱", "Gieo mạ"),
        {
          order_index: 0,
        }
      ),
      tpItem(
        "rice-ripe",
        "Lúa chín vàng",
        fb("sun", "warm-sun", "🌾", "Lúa chín vàng"),
        {
          order_index: 1,
        }
      ),
      tpItem(
        "rice-harvest",
        "Gặt lúa",
        fb("house", "sand-cream", "🧺", "Gặt lúa"),
        {
          order_index: 2,
        }
      ),
      tpItem(
        "rice-grain",
        "Hạt gạo trắng",
        fb("circle", "sand-cream", "🥣", "Hạt gạo trắng"),
        {
          order_index: 3,
        }
      ),
      tpItem(
        "rice-cooked",
        "Bát cơm nóng",
        fb("rounded-square", "coral-peach", "🍚", "Bát cơm nóng", "bell-happy"),
        { order_index: 4 }
      ),
    ],
    ...THINK_FEEDBACK,
  },
};

const PREK_INQUIRY_LEFTOVER: InquiryDialogueActivity = {
  key: "prek-food-inquiry-leftover-rice",
  title_vi: "Bát cơm còn thừa",
  summary_vi:
    "Bé và người lớn cùng nghĩ về lý do ta nên ăn hết phần mình và biết ơn người làm ra thức ăn.",
  kind: "inquiry-dialogue",
  phase: "apply-reflect",
  domain_key: "sel-life-skills",
  strand_key: "emotion-regulation",
  age_stage: "pre-k-5-6",
  disposition_keys: ["reflectiveness", "empathy-agency"],
  access_tier: "standard",
  estimated_minutes: 4,
  cognitive_load: {
    object_count: 3,
    criteria_count: 2,
    step_count: 2,
    difficulty: 2,
  },
  fallback: fb("heart", "meadow-green", "💬", "Bát cơm còn thừa"),
  payload: {
    scenario_vi:
      "Bạn Na đã no nhưng trong bát vẫn còn vài thìa cơm. Na đang phân vân không biết nên làm gì.",
    focus: "p4c",
    scene_symbols: ["🍚", "🧒", "🌾"],
    open_questions: [
      "Bé nghĩ bát cơm của Na đã đi qua những bàn tay nào?",
      "Nếu Na đã no, bạn ấy có thể làm gì với phần cơm còn lại?",
      "Lần sau, làm thế nào để bé lấy phần ăn vừa đủ với mình?",
    ],
    thought_starters: [
      "Lấy ít một chút rồi xin thêm",
      "Hỏi mẹ có thể cất phần còn lại không",
      "Cảm ơn bác nông dân",
    ],
    adult_facilitation_tip_vi:
      "Đặt câu hỏi và chờ bé nghĩ, không giảng đạo lý; ghi nhận mọi ý tưởng của bé như một cách nhìn riêng.",
    closing_message_vi:
      "Cảm ơn bé đã chia sẻ! Mỗi hạt cơm đều có hành trình dài, và bé đã nghĩ rất sâu về điều đó.",
  },
};

const PREK_LITERACY_TONE: LiteracyTraceActivity = {
  key: "prek-food-literacy-tone-ro",
  title_vi: "Nghe dấu hỏi: rổ",
  summary_vi:
    "Bé nghe tiếng “rổ” rồi chọn đúng tiếng có dấu hỏi trong sáu tiếng gần giống nhau.",
  kind: "literacy-trace",
  phase: "play-create",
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
  fallback: fb("rounded-square", "sky-blue", "🧺", "Nghe dấu hỏi rổ"),
  payload: {
    mode: "tone-mark",
    ...LITERACY_FEEDBACK,
    target_grapheme: "rổ",
    spoken_phoneme: "rổ",
    base_syllable: "rô",
    prompt_vi: "Bé nghe tiếng “rổ” rồi chọn đúng tiếng có dấu hỏi nhé!",
    example_words: [
      {
        word: "rổ",
        spoken_text: "cái rổ",
        fallback: fb("wave", "sky-blue", "🧺", "rổ"),
      },
    ],
    choices: [
      choice("tone-ngang", "rô", false),
      choice("tone-sac", "rố", false),
      choice("tone-huyen", "rồ", false),
      choice("tone-hoi", "rổ", true),
      choice("tone-nga", "rỗ", false),
      choice("tone-nang", "rộ", false),
    ],
  },
};

const PREK_CREATIVE_MUSIC: CreativeLabActivity = {
  key: "prek-food-creative-kitchen-music",
  title_vi: "Nhạc bếp vui",
  summary_vi:
    "Bé chạm phím ngũ cung và gõ nhịp thớt, nhịp trống để sáng tác bản nhạc nấu ăn của riêng mình.",
  kind: "creative-lab",
  phase: "play-create",
  domain_key: "music-rhythm",
  strand_key: "pentatonic-melody",
  age_stage: "pre-k-5-6",
  disposition_keys: ["creativity"],
  access_tier: "login",
  estimated_minutes: 5,
  cognitive_load: {
    object_count: 7,
    criteria_count: 1,
    step_count: 2,
    difficulty: 2,
  },
  fallback: fb("star", "warm-sun", "🎶", "Nhạc bếp vui", "marimba-up"),
  payload: {
    studio: "music-pad",
    prompt_vi:
      "Bé chạm các phím màu và gõ nhịp để tạo bản nhạc giống tiếng bếp vui nhé!",
    palette_tokens: [
      "warm-sun",
      "meadow-green",
      "sky-blue",
      "coral-peach",
      "lavender-soft",
    ],
    completion_message_vi: "Bé đã gõ nhịp thật chăm chú cho bản nhạc bếp!",
    notes: [
      {
        note_key: "note-do",
        label_vi: "Đô",
        pitch: "do",
        octave: 4,
        palette_token: "warm-sun",
      },
      {
        note_key: "note-re",
        label_vi: "Rê",
        pitch: "re",
        octave: 4,
        palette_token: "meadow-green",
      },
      {
        note_key: "note-mi",
        label_vi: "Mi",
        pitch: "mi",
        octave: 4,
        palette_token: "sky-blue",
      },
      {
        note_key: "note-sol",
        label_vi: "Son",
        pitch: "sol",
        octave: 4,
        palette_token: "coral-peach",
      },
      {
        note_key: "note-la",
        label_vi: "La",
        pitch: "la",
        octave: 4,
        palette_token: "lavender-soft",
      },
    ],
    rhythm_pads: [
      { pad_key: "pad-board", label_vi: "Gõ thớt", cue: "tap-wood" },
      { pad_key: "pad-pot", label_vi: "Gõ nồi", cue: "drum-warm" },
    ],
  },
};

const PREK_REAL_WORLD_MARKET: RealWorldActivity = {
  key: "prek-food-market-real-world",
  title_vi: "Đi chợ chọn ba màu rau",
  summary_vi:
    "Bé cùng người lớn đi chợ hoặc siêu thị, tìm ba màu rau củ và nói lời cảm ơn người bán hàng.",
  kind: "real-world",
  phase: "apply-reflect",
  domain_key: "world-culture",
  strand_key: "jobs-professions",
  age_stage: "pre-k-5-6",
  disposition_keys: ["empathy-agency", "curiosity"],
  access_tier: "login",
  estimated_minutes: 12,
  cognitive_load: {
    object_count: 5,
    criteria_count: 2,
    step_count: 3,
    difficulty: 3,
  },
  fallback: fb("house", "meadow-green", "🧺", "Đi chợ ba màu rau"),
  payload: {
    duration_minutes: 12,
    materials: [
      "Giỏ hoặc túi đi chợ có thể tái sử dụng",
      "Danh sách ba món rau củ vẽ bằng hình (ví dụ cà chua, rau cải, cà rốt)",
    ],
    steps: [
      "Cùng bé xem danh sách hình ba món rau củ cần mua và đoán màu của từng món.",
      "Để bé tự tìm từng món trong khu rau củ, cầm bỏ vào giỏ và nói tên món đó.",
      "Bé nói lời cảm ơn người bán hàng, rồi về nhà cùng bày ba màu rau lên đĩa.",
    ],
    taiwa_questions: [
      "Theo bé, rau củ này đã đi từ đâu để đến được quầy hàng?",
      "Ba món bé chọn hôm nay có những màu gì?",
    ],
    safety_note:
      "Bé luôn nắm tay người lớn khi đi chợ và không tự đi xa khỏi tầm mắt người lớn.",
    fallback: fb(
      "house",
      "meadow-green",
      "🧺",
      "Minh họa đi chợ",
      "bell-happy"
    ),
  },
};

export const FOOD_NUTRITION_SHOKUIKU_ACTIVITIES: readonly Activity[] = [
  TODDLER_EXPLORE_COLORS,
  TODDLER_THINK_PICK,
  TODDLER_REAL_WORLD,
  MAM_RHYME_RICE,
  MAM_THINK_PAIR,
  MAM_CREATIVE_DRAW,
  MAM_INQUIRY_NEW_DISH,
  CHOI_EXPLORE_GROUPS,
  CHOI_THINK_SORT,
  CHOI_CREATIVE_COLLAGE,
  CHOI_MILESTONE_VARIETY,
  PREK_STORY_MARKET,
  PREK_LITERACY_BLEND,
  PREK_THINK_SEQUENCE,
  PREK_INQUIRY_LEFTOVER,
  PREK_LITERACY_TONE,
  PREK_CREATIVE_MUSIC,
  PREK_REAL_WORLD_MARKET,
];

export const FOOD_NUTRITION_SHOKUIKU_UNITS: readonly LearningUnit[] = [
  {
    key: "toddler-food-first-bites",
    title_vi: "Món Ăn Nhiều Màu Của Bé",
    summary_vi:
      "Nhịp học–chơi nhẹ nhàng cho bé 2–3 tuổi: chạm nghe tên món ăn quen thuộc và thực hành lời mời cơm, lời cảm ơn trong bữa ăn.",
    theme_key: "food-nutrition-shokuiku",
    age_stage: "toddler-2-3",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "thinking-ef", "sel-life-skills"],
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "free",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-food-explore-colors",
      "toddler-food-think-pick-banana",
      "toddler-food-thank-you-real-world",
    ],
    adult_guidance_vi:
      "Ngồi cạnh bé, nói tên món ăn thật chậm và để bé chạm, ngửi, sờ thức ăn thật. Không ép bé ăn; chỉ cần bé làm quen và vui.",
    fallback: fb("circle", "warm-sun", "🍌", "Món ăn nhiều màu 2–3 tuổi"),
  },
  {
    key: "mam-food-thank-you-meal",
    title_vi: "Hạt Gạo Thơm Và Món Lạ Trên Đĩa",
    summary_vi: "Bé 3–4 tuổi nghe vè hạt gạo rồi ghép món ăn với nơi nó đến.",
    theme_key: "food-nutrition-shokuiku",
    age_stage: "mam-3-4",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "vietnamese-language", "science-steam"],
    disposition_keys: ["empathy-agency", "curiosity"],
    access_tier: "login",
    estimated_minutes: 6,
    activity_keys: ["mam-food-rhyme-rice", "mam-food-think-pair-source"],
    adult_guidance_vi:
      "Đọc vè thật chậm và để bé chạm cùng từng nhân vật; để bé tự nói món ăn đến từ đâu trước khi gợi ý.",
    fallback: fb(
      "leaf",
      "warm-sun",
      "🌾",
      "Hạt gạo thơm 3–4 tuổi",
      "marimba-up"
    ),
  },
  {
    key: "mam-food-draw-new-dish",
    title_vi: "Vẽ Bữa Cơm Và Món Lạ Trên Đĩa",
    summary_vi:
      "Bé 3–4 tuổi vẽ bữa cơm nhiều màu rồi trò chuyện về cảm giác khi gặp một món ăn chưa từng thử.",
    theme_key: "food-nutrition-shokuiku",
    age_stage: "mam-3-4",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "visual-arts", "vietnamese-language"],
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 6,
    activity_keys: ["mam-food-creative-draw-meal", "mam-food-inquiry-new-dish"],
    adult_guidance_vi:
      "Khi nói về món lạ, hãy chấp nhận mọi phản ứng của bé, kể cả khi bé chưa muốn thử; không ép bé ăn và luôn hỏi về dị ứng thức ăn của bé trước khi mời món mới.",
    fallback: fb(
      "leaf",
      "warm-sun",
      "🍽️",
      "Bữa cơm và món lạ 3–4 tuổi",
      "marimba-up"
    ),
  },
  {
    key: "choi-food-balanced-plate",
    title_vi: "Mâm Cơm Đủ Nhóm Của Bé",
    summary_vi:
      "Bé 4–5 tuổi làm quen bốn nhóm thức ăn, tự xếp nhóm, ghép một mâm cơm cân bằng và được ghi nhận thói quen ăn đa dạng.",
    theme_key: "food-nutrition-shokuiku",
    age_stage: "choi-4-5",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "mathematics", "visual-arts"],
    disposition_keys: ["curiosity", "creativity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 13,
    activity_keys: [
      "choi-food-explore-four-groups",
      "choi-food-think-sort-plate",
      "choi-food-creative-collage-plate",
      "choi-food-milestone-variety",
    ],
    adult_guidance_vi:
      "Dùng đúng món trong bữa cơm nhà để bé gọi tên nhóm. Phần quan sát cuối chỉ để bố mẹ theo dõi, không dùng để so sánh hay chấm điểm bé.",
    fallback: fb(
      "rounded-square",
      "sand-cream",
      "🍱",
      "Mâm cơm đủ nhóm 4–5 tuổi"
    ),
  },
  {
    key: "prek-food-rice-journey",
    title_vi: "Hành Trình Hạt Gạo Và Bát Cơm Biết Ơn",
    summary_vi:
      "Bé 5–6 tuổi nghe chuyện đi chợ cùng bà, ghép vần chữ cơm, sắp xếp hành trình hạt gạo và suy nghĩ về việc trân trọng thức ăn.",
    theme_key: "food-nutrition-shokuiku",
    age_stage: "pre-k-5-6",
    primary_domain_key: "vietnamese-language",
    domain_keys: [
      "vietnamese-language",
      "mathematics",
      "sel-life-skills",
      "physical-health",
    ],
    disposition_keys: ["multiliteracy", "reflectiveness", "empathy-agency"],
    access_tier: "standard",
    estimated_minutes: 19,
    activity_keys: [
      "prek-food-story-market-day",
      "prek-food-literacy-blend-com",
      "prek-food-think-rice-sequence",
      "prek-food-inquiry-leftover-rice",
    ],
    adult_guidance_vi:
      "Cùng bé đọc to từng tiếng khi ghép vần và dành thời gian lắng nghe ý nghĩ của bé ở phần trò chuyện, không vội đưa câu trả lời đúng.",
    fallback: fb(
      "leaf",
      "meadow-green",
      "🍚",
      "Hạt gạo biết ơn 5–6 tuổi",
      "bell-happy"
    ),
  },
  {
    key: "prek-food-market-words",
    title_vi: "Từ Vựng Ở Chợ Và Nhạc Bếp Vui",
    summary_vi:
      "Bé 5–6 tuổi phân biệt dấu hỏi qua tiếng rổ, sáng tác nhạc bếp vui và đi chợ chọn ba màu rau củ cùng người lớn.",
    theme_key: "food-nutrition-shokuiku",
    age_stage: "pre-k-5-6",
    primary_domain_key: "vietnamese-language",
    domain_keys: ["vietnamese-language", "music-rhythm", "world-culture"],
    disposition_keys: ["multiliteracy", "creativity", "curiosity"],
    access_tier: "login",
    estimated_minutes: 22,
    activity_keys: [
      "prek-food-literacy-tone-ro",
      "prek-food-creative-kitchen-music",
      "prek-food-market-real-world",
    ],
    adult_guidance_vi:
      "Cho bé tự gõ nhịp theo cách của bé trước khi gợi ý. Khi đi chợ, để bé chủ động tìm và nói tên món, người lớn chỉ hỗ trợ khi bé cần.",
    fallback: fb(
      "star",
      "warm-sun",
      "🧺",
      "Chợ và nhạc bếp 5–6 tuổi",
      "marimba-up"
    ),
  },
];
