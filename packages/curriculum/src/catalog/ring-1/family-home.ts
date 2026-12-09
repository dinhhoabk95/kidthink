import type {
  Activity,
  LearningUnit,
  LiteracyTraceChoice,
  LiteracyTraceExampleWord,
  StoryRhymePage,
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

function exampleWord(
  word: string,
  spoken_text: string,
  symbol: string
): LiteracyTraceExampleWord {
  return {
    word,
    spoken_text,
    fallback: fb("circle", "coral-peach", symbol, word),
  };
}

function choice(
  choice_key: string,
  grapheme: string,
  is_target: boolean
): LiteracyTraceChoice {
  return { choice_key, grapheme, spoken_text: grapheme, is_target };
}

const SAFE_TEXT = {
  success_feedback_vi: "Bé đã thử thật chăm chú!",
  gentle_hint_vi: "Không sao đâu, mình nhìn lại rồi thử cách khác nhé!",
};

const LITERACY_TEXT = {
  success_feedback_vi: "Bé đã thử thật chăm chú!",
  gentle_hint_vi: "Không sao đâu, mình nghe lại rồi thử lần nữa nhé!",
};

function levels(
  notYet: string,
  withPrompt: string,
  confident: string
): {
  readonly not_yet_vi: string;
  readonly with_prompt_vi: string;
  readonly confident_vi: string;
} {
  return {
    not_yet_vi: notYet,
    with_prompt_vi: withPrompt,
    confident_vi: confident,
  };
}

export const FAMILY_HOME_ACTIVITIES: readonly Activity[] = [
  // ---------------------------------------------------------------- Toddler
  {
    key: "toddler-family-home-things-explore",
    title_vi: "Đồ dùng quen thuộc trong nhà",
    summary_vi:
      "Cùng bé chạm nghe tên chiếc giường, cái cốc và đôi dép, những món đồ bé gặp mỗi ngày.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "world-culture",
    strand_key: "self-and-family",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity", "multiliteracy"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("house", "sand-cream", "🛏️", "Đồ dùng trong nhà"),
    payload: {
      cards: [
        {
          card_key: "home-bed",
          title: "Chiếc giường êm",
          spoken_text: "Giường êm ơi! Bé nằm ngủ ngoan nhé.",
          fun_fact:
            "Mỗi tối, giường là nơi bé được ôm gối và nghe bố mẹ hát ru.",
          adult_prompt:
            "Chỉ vào chiếc giường thật của bé và cùng bé vỗ nhẹ lên gối ba nhịp.",
          fallback: fb(
            "rounded-square",
            "lavender-soft",
            "🛏️",
            "Thẻ chiếc giường"
          ),
        },
        {
          card_key: "home-cup",
          title: "Cái cốc nhỏ",
          spoken_text: "Cốc ơi! Bé uống nước mát nào.",
          fun_fact:
            "Cái cốc nhỏ giúp bé tập tự cầm và uống nước như một bạn lớn.",
          adult_prompt:
            "Đưa cho bé chiếc cốc nhựa của bé và hỏi: cốc của con đây phải không?",
          fallback: fb("circle", "sky-blue", "🥛", "Thẻ cái cốc", "tap-wood"),
        },
        {
          card_key: "home-slippers",
          title: "Đôi dép xinh",
          spoken_text: "Dép ơi! Bé xỏ dép đi chơi thôi.",
          fun_fact:
            "Đôi dép luôn có hai chiếc đi cùng nhau, một bên trái và một bên phải.",
          adult_prompt:
            "Đặt hai chiếc dép cạnh nhau và để bé chạm vào từng chiếc khi bạn đếm: một, hai.",
          fallback: fb(
            "heart",
            "coral-peach",
            "🩴",
            "Thẻ đôi dép",
            "bell-happy"
          ),
        },
      ],
    },
  },
  {
    key: "toddler-family-find-cup-think-pick",
    title_vi: "Chạm vào chiếc cốc của bé",
    summary_vi:
      "Bé 2–3 tuổi tìm và chạm vào chiếc cốc giữa ba món đồ quen thuộc trong nhà.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "detail-observation",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity"],
    access_tier: "login",
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("circle", "sky-blue", "🥛", "Tìm chiếc cốc"),
    payload: {
      template: "pick",
      prompt_vi: "Bé chạm vào chiếc cốc uống nước nào!",
      items: [
        tpItem(
          "cup",
          "Chiếc cốc",
          fb("circle", "sky-blue", "🥛", "Chiếc cốc", "bell-happy"),
          { is_target: true }
        ),
        tpItem(
          "slipper",
          "Chiếc dép",
          fb("heart", "coral-peach", "🩴", "Chiếc dép", "tap-wood")
        ),
        tpItem(
          "pillow",
          "Chiếc gối",
          fb("cloud", "lavender-soft", "🛌", "Chiếc gối", "breeze-gentle")
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    key: "toddler-family-lullaby-music-pad",
    title_vi: "Ba phím nhạc ru bé ngủ",
    summary_vi:
      "Bé chạm ba phím nhạc màu sắc để tạo giai điệu ru dịu dàng như bố mẹ hát mỗi tối.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "music-rhythm",
    strand_key: "sound-instruments",
    age_stage: "toddler-2-3",
    disposition_keys: ["creativity", "curiosity"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("star", "lavender-soft", "🎶", "Nhạc ru bé ngủ", "marimba-up"),
    payload: {
      studio: "music-pad",
      prompt_vi: "Bé chạm từng phím màu để hát ru cho gấu bông ngủ nhé!",
      palette_tokens: ["warm-sun", "meadow-green", "sky-blue"],
      completion_message_vi: "Gấu bông ngủ ngon rồi, bé đã hát thật dịu dàng!",
      notes: [
        {
          note_key: "lullaby-do",
          label_vi: "Đô",
          pitch: "do",
          octave: 4,
          palette_token: "warm-sun",
        },
        {
          note_key: "lullaby-mi",
          label_vi: "Mi",
          pitch: "mi",
          octave: 4,
          palette_token: "meadow-green",
        },
        {
          note_key: "lullaby-sol",
          label_vi: "Son",
          pitch: "sol",
          octave: 4,
          palette_token: "sky-blue",
        },
      ],
      rhythm_pads: [],
    },
  },
  {
    key: "toddler-family-slippers-real-world",
    title_vi: "Xếp dép gọn cùng bố mẹ",
    summary_vi:
      "Hoạt động ngoài màn hình 2 phút: bé cùng người lớn xếp từng đôi dép ngay ngắn cạnh cửa.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "montessori-self-care",
    age_stage: "toddler-2-3",
    disposition_keys: ["empathy-agency", "persistence"],
    access_tier: "login",
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("house", "meadow-green", "🩴", "Xếp dép gọn gàng"),
    payload: {
      duration_minutes: 2,
      materials: [
        "Hai đôi dép của các thành viên trong nhà",
        "Một góc cạnh cửa hoặc một chiếc kệ thấp",
      ],
      steps: [
        "Ngồi cạnh bé, đặt các đôi dép lộn xộn trước mặt và nói: nhà mình cùng xếp dép nhé.",
        "Đưa cho bé từng chiếc dép và chỉ vào chiếc còn lại để bé ghép thành một đôi.",
        "Cùng bé đặt đôi dép vào góc cửa rồi vỗ tay khen: dép của cả nhà đã ngủ ngoan rồi.",
      ],
      taiwa_questions: [
        "Đôi dép này là của ai nhỉ, của bố hay của mẹ?",
        "Bé thấy góc cửa nhà mình gọn gàng chưa?",
      ],
      safety_note:
        "Chọn dép mềm, không có phần nhọn và để bé ngồi hoặc đứng vững khi xếp.",
      fallback: fb("house", "meadow-green", "🩴", "Minh họa xếp dép"),
    },
  },

  // -------------------------------------------------------------------- Mầm
  {
    key: "mam-family-story-grandma-visit",
    title_vi: "Bà đến chơi nhà",
    summary_vi:
      "Truyện ngắn bốn trang về buổi bà đến thăm, bé chạm vào từng nhân vật để nghe phản hồi dịu dàng.",
    kind: "story-rhyme",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "storytelling-expression",
    age_stage: "mam-3-4",
    disposition_keys: ["multiliteracy", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("heart", "coral-peach", "👵", "Bà đến chơi nhà", "marimba-up"),
    payload: {
      mode: "story",
      pages: [
        storyPage(
          "visit-1",
          "Cộc cộc cộc! Bà đến thăm nhà bé.",
          "Chạm vào cánh cửa để mở cho bà nhé.",
          "Cánh cửa",
          "Cót két! Cửa mở rồi, bà đang mỉm cười ngoài kia.",
          "🚪",
          "rounded-square",
          "sand-cream"
        ),
        storyPage(
          "visit-2",
          "Bà mang theo một giỏ quả ngọt cho cả nhà.",
          "Chạm vào giỏ quả của bà.",
          "Giỏ quả",
          "Thơm quá! Bà chọn những quả chín nhất cho bé.",
          "🧺",
          "leaf",
          "meadow-green"
        ),
        storyPage(
          "visit-3",
          "Bé xin bà một cái ôm thật chặt.",
          "Chạm vào bà để ôm bà nào.",
          "Bà",
          "Bà ôm bé thật ấm và thì thầm: bà nhớ bé lắm.",
          "👵",
          "heart",
          "berry-rose"
        ),
        storyPage(
          "visit-4",
          "Cả nhà ngồi quây quần ăn quả và cười thật vui.",
          "Chạm vào chiếc bàn của cả nhà.",
          "Bàn ăn",
          "Cả nhà ngồi bên nhau, vui như ngày hội!",
          "🍎",
          "sun",
          "warm-sun"
        ),
      ],
      closing_questions: [
        "Bé thích nhất lúc nào khi bà đến chơi?",
        "Bé muốn tặng bà điều gì?",
      ],
      emotion_choices: [
        {
          choice_key: "feel-happy-grandma",
          label_vi: "Bé thấy vui",
          response_vi:
            "Bé vui vì được gặp bà. Mình cùng kể cho bố mẹ nghe nhé!",
          fallback: fb("sun", "warm-sun", "😊", "Bé thấy vui", "bell-happy"),
        },
        {
          choice_key: "feel-loved-grandma",
          label_vi: "Bé thấy được yêu thương",
          response_vi: "Được bà ôm thật ấm áp. Bé hãy ôm lại bà một cái nhé!",
          fallback: fb("heart", "coral-peach", "🤗", "Bé thấy được yêu thương"),
        },
      ],
    },
  },
  {
    key: "mam-family-pair-match-home-things",
    title_vi: "Món đồ đi đôi trong nhà",
    summary_vi:
      "Bé 3–4 tuổi ghép mỗi món đồ với người bạn đồng hành của nó như bàn chải với kem đánh răng.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "working-memory",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "persistence"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("house", "sky-blue", "🔑", "Món đồ đi đôi"),
    payload: {
      template: "pair-match",
      prompt_vi: "Chạm một món đồ rồi chạm bạn đi cùng của nó nhé!",
      items: [
        tpItem(
          "toothbrush",
          "Bàn chải",
          fb("rounded-square", "sky-blue", "🪥", "Bàn chải"),
          { match_key: "toothpaste" }
        ),
        tpItem(
          "toothpaste",
          "Kem đánh răng",
          fb("circle", "meadow-green", "🧴", "Kem đánh răng", "tap-wood"),
          { match_key: "toothbrush" }
        ),
        tpItem(
          "key",
          "Chìa khóa",
          fb("diamond", "warm-sun", "🔑", "Chìa khóa", "bell-happy"),
          { match_key: "door" }
        ),
        tpItem(
          "door",
          "Cánh cửa",
          fb("house", "coral-peach", "🚪", "Cánh cửa", "bell-happy"),
          { match_key: "key" }
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    key: "mam-family-draw-my-home",
    title_vi: "Vẽ ngôi nhà của bé",
    summary_vi:
      "Bé chọn màu và vẽ ngôi nhà có những người thân yêu theo cách riêng của mình.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "visual-arts",
    strand_key: "drawing-composition",
    age_stage: "mam-3-4",
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 1,
    },
    fallback: fb("house", "coral-peach", "🏠", "Vẽ ngôi nhà của bé"),
    payload: {
      studio: "free-draw",
      prompt_vi:
        "Bé hãy vẽ ngôi nhà của mình và những người bé yêu quý bằng màu bé thích nhé!",
      palette_tokens: ["coral-peach", "warm-sun", "sky-blue"],
      completion_message_vi:
        "Bé đã vẽ ngôi nhà thật chăm chú và nhiều màu sắc!",
      brush_sizes: [16],
      background_symbol: "🏡",
    },
  },
  {
    key: "mam-family-inquiry-helping-home",
    title_vi: "Cả nhà cùng làm việc nhà",
    summary_vi:
      "Bé và người lớn trò chuyện về việc mỗi người giúp nhà gọn gàng và cảm giác khi cùng làm.",
    kind: "inquiry-dialogue",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "p4c-tokkatsu",
    age_stage: "mam-3-4",
    disposition_keys: ["empathy-agency", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 1,
    },
    fallback: fb("heart", "berry-rose", "💬", "Cả nhà cùng làm việc nhà"),
    payload: {
      scenario_vi:
        "Ăn cơm xong, bố rửa bát, mẹ lau bàn còn em bé ngồi nhìn cả nhà làm việc.",
      focus: "sel",
      scene_symbols: ["🍽️", "👨", "👩"],
      open_questions: [
        "Mỗi người trong nhà đang giúp việc gì nhỉ?",
        "Bé có thể giúp một việc nhỏ nào cho cả nhà?",
        "Khi cả nhà cùng làm việc, bé cảm thấy thế nào?",
      ],
      thought_starters: [
        "Bé có thể lau bàn",
        "Bé có thể xếp thìa",
        "Bé muốn làm cùng mẹ",
      ],
      adult_facilitation_tip_vi:
        "Lắng nghe trọn câu trả lời của bé, nhắc lại ý của bé bằng lời của bạn và tránh đánh giá đúng sai.",
      closing_message_vi:
        "Cảm ơn bé đã chia sẻ! Việc nhỏ của bé làm cho cả nhà vui hơn nhiều.",
    },
  },

  // ------------------------------------------------------------------- Chồi
  {
    key: "choi-family-roles-explore",
    title_vi: "Mỗi người một vai trong gia đình",
    summary_vi:
      "Bé khám phá bốn nhóm người thân và những việc mỗi người làm để chăm sóc cả nhà.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "world-culture",
    strand_key: "self-and-family",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 7,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("heart", "berry-rose", "👨‍👩‍👧‍👦", "Vai trò trong gia đình"),
    payload: {
      cards: [
        {
          card_key: "role-grandparents",
          title: "Ông bà",
          spoken_text: "Ông bà kể chuyện xưa và dạy bé nhiều điều hay.",
          fun_fact:
            "Nhiều bài đồng dao và câu chuyện cổ tích được ông bà truyền lại qua nhiều thế hệ.",
          adult_prompt:
            "Hỏi bé: ông bà thường kể cho bé nghe câu chuyện gì? Rồi cùng nhắc lại một câu.",
          fallback: fb("sun", "warm-sun", "👴", "Thẻ ông bà", "bell-happy"),
        },
        {
          card_key: "role-parents",
          title: "Bố mẹ",
          spoken_text: "Bố mẹ đi làm và chăm sóc bé mỗi ngày.",
          fun_fact:
            "Bố mẹ có thể làm nhiều công việc khác nhau, nhưng ai cũng muốn bé khỏe mạnh và vui vẻ.",
          adult_prompt:
            "Kể cho bé nghe một việc bạn làm trong ngày và hỏi bé thấy việc đó giúp ích cho ai.",
          fallback: fb("heart", "coral-peach", "👪", "Thẻ bố mẹ"),
        },
        {
          card_key: "role-siblings",
          title: "Anh chị em",
          spoken_text: "Anh chị em cùng chơi và cùng chia sẻ đồ chơi.",
          fun_fact:
            "Anh chị em là những người bạn đầu tiên giúp bé học cách chờ đến lượt và chia sẻ.",
          adult_prompt:
            "Hỏi bé: bé và anh chị em hay chơi trò gì cùng nhau? Nếu bé là con một, hãy nhắc đến bạn thân.",
          fallback: fb(
            "star",
            "sky-blue",
            "🧒",
            "Thẻ anh chị em",
            "marimba-up"
          ),
        },
        {
          card_key: "role-relatives",
          title: "Cô dì chú bác",
          spoken_text: "Cô dì chú bác là họ hàng thân thiết của bé.",
          fun_fact:
            "Mỗi người họ hàng có một cách xưng hô riêng như cô, dì, chú, bác, cậu, mợ.",
          adult_prompt:
            "Cho bé xem ảnh một người họ hàng và cùng gọi đúng cách xưng hô của người đó.",
          fallback: fb("diamond", "lavender-soft", "🧑‍🤝‍🧑", "Thẻ họ hàng"),
        },
      ],
    },
  },
  {
    key: "choi-family-sort-rooms-think-sort",
    title_vi: "Đồ dùng nào ở phòng nào?",
    summary_vi: "Bé phân loại sáu món đồ vào hai nhóm: phòng bếp và phòng ngủ.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "mathematics",
    strand_key: "classification-sets",
    age_stage: "choi-4-5",
    disposition_keys: ["persistence", "curiosity"],
    access_tier: "login",
    estimated_minutes: 7,
    cognitive_load: {
      object_count: 6,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("rounded-square", "sand-cream", "🧺", "Phân loại đồ dùng"),
    payload: {
      template: "sort-groups",
      prompt_vi:
        "Bé đặt mỗi món đồ vào đúng phòng của nó: phòng bếp hoặc phòng ngủ nhé!",
      items: [
        tpItem("bowl", "Cái bát", fb("circle", "sand-cream", "🥣", "Cái bát"), {
          group: "Phòng bếp",
        }),
        tpItem(
          "pot",
          "Cái nồi",
          fb("circle", "coral-peach", "🍲", "Cái nồi", "tap-wood"),
          { group: "Phòng bếp" }
        ),
        tpItem(
          "spoon",
          "Cái thìa",
          fb("leaf", "sky-blue", "🥄", "Cái thìa", "tap-wood"),
          { group: "Phòng bếp" }
        ),
        tpItem(
          "pillow-sort",
          "Chiếc gối",
          fb("cloud", "lavender-soft", "🛌", "Chiếc gối", "breeze-gentle"),
          { group: "Phòng ngủ" }
        ),
        tpItem(
          "blanket",
          "Cái chăn",
          fb("wave", "sky-blue", "🛏️", "Cái chăn", "breeze-gentle"),
          { group: "Phòng ngủ" }
        ),
        tpItem(
          "teddy",
          "Gấu bông",
          fb("heart", "warm-sun", "🧸", "Gấu bông", "bell-happy"),
          { group: "Phòng ngủ" }
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    key: "choi-family-music-pad-home-song",
    title_vi: "Bài hát của ngôi nhà mình",
    summary_vi:
      "Bé chạm năm phím ngũ cung và một trống nhỏ để sáng tác giai điệu tặng người thân.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "music-rhythm",
    strand_key: "pentatonic-melody",
    age_stage: "choi-4-5",
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 7,
    cognitive_load: {
      object_count: 6,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb(
      "star",
      "warm-sun",
      "🎵",
      "Bài hát của nhà mình",
      "marimba-up"
    ),
    payload: {
      studio: "music-pad",
      prompt_vi:
        "Bé chạm các phím màu để sáng tác một bài hát tặng người thân nhé!",
      palette_tokens: [
        "warm-sun",
        "meadow-green",
        "sky-blue",
        "coral-peach",
        "lavender-soft",
      ],
      completion_message_vi:
        "Bé đã sáng tác bài hát tặng người thân thật chăm chú!",
      notes: [
        {
          note_key: "home-do",
          label_vi: "Đô",
          pitch: "do",
          octave: 4,
          palette_token: "warm-sun",
        },
        {
          note_key: "home-re",
          label_vi: "Rê",
          pitch: "re",
          octave: 4,
          palette_token: "meadow-green",
        },
        {
          note_key: "home-mi",
          label_vi: "Mi",
          pitch: "mi",
          octave: 4,
          palette_token: "sky-blue",
        },
        {
          note_key: "home-sol",
          label_vi: "Son",
          pitch: "sol",
          octave: 4,
          palette_token: "coral-peach",
        },
        {
          note_key: "home-la",
          label_vi: "La",
          pitch: "la",
          octave: 4,
          palette_token: "lavender-soft",
        },
      ],
      rhythm_pads: [
        { pad_key: "home-drum", label_vi: "Trống nhỏ", cue: "drum-warm" },
      ],
    },
  },
  {
    key: "choi-milestone-family-roles",
    title_vi: "Quan sát hiểu về gia đình",
    summary_vi:
      "Ghi nhận cách bé gọi tên người thân, kể về nếp sinh hoạt và chia sẻ việc nhà.",
    kind: "milestone-check",
    phase: "apply-reflect",
    domain_key: "world-culture",
    strand_key: "self-and-family",
    age_stage: "choi-4-5",
    disposition_keys: ["reflectiveness", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("heart", "berry-rose", "📝", "Quan sát hiểu về gia đình"),
    payload: {
      domain_context_vi:
        "Quan sát cách bé nói về gia đình trong những lúc trò chuyện hằng ngày. Đây là ghi chú để bố mẹ đồng hành cùng bé, không phải bài kiểm tra.",
      observations: [
        {
          observation_key: "name-family-members",
          behavior_vi:
            "Bé gọi đúng tên và cách xưng hô của người thân trong nhà.",
          levels: levels(
            "Chưa thấy bé gọi tên người thân khi được hỏi.",
            "Bé gọi được vài người thân khi có hình ảnh hoặc gợi ý.",
            "Bé tự gọi đúng cách xưng hô của nhiều người thân."
          ),
        },
        {
          observation_key: "tell-home-routine",
          behavior_vi: "Bé kể được một việc cả nhà thường làm mỗi ngày.",
          levels: levels(
            "Chưa thấy bé kể về nếp sinh hoạt của nhà.",
            "Bé kể được khi người lớn hỏi từng bước như bữa sáng, đi ngủ.",
            "Bé tự kể trọn câu về nếp sinh hoạt của gia đình."
          ),
        },
        {
          observation_key: "share-family-chore",
          behavior_vi: "Bé nhận và làm một việc nhà vừa sức cùng người thân.",
          levels: levels(
            "Chưa thấy bé tham gia việc nhà.",
            "Bé làm việc nhà khi người lớn mời và hướng dẫn.",
            "Bé chủ động xin làm một việc nhà vừa sức."
          ),
        },
      ],
    },
  },

  // ------------------------------------------------------------ Lá (pre-k)
  {
    key: "prek-family-rhyme-home-evening",
    title_vi: "Vần thơ buổi tối của nhà bé",
    summary_vi:
      "Bốn câu lục bát về mẹ nấu cơm, bố quét sân, bà kể chuyện và cả nhà quây quần.",
    kind: "story-rhyme",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "folk-rhymes-phonics",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("heart", "coral-peach", "🏡", "Vần thơ nhà bé", "marimba-up"),
    payload: {
      mode: "rhyme",
      pages: [
        storyPage(
          "family-verse-1",
          "Mẹ nấu cơm tối trong nhà,",
          "Chạm vào nồi cơm thơm của mẹ.",
          "Nồi cơm",
          "Nồi cơm sôi nhè nhẹ, thơm cả căn bếp.",
          "🍚",
          "circle",
          "sand-cream"
        ),
        storyPage(
          "family-verse-2",
          "Bố quét sân gọn, nở hoa nắng chiều.",
          "Chạm vào cây chổi của bố.",
          "Cây chổi",
          "Xoạt xoạt xoạt! Sân nhà sạch bong rồi.",
          "🧹",
          "leaf",
          "meadow-green"
        ),
        storyPage(
          "family-verse-3",
          "Bà ngồi kể chuyện thật nhiều,",
          "Chạm vào bà đang kể chuyện.",
          "Bà",
          "Bà kể chuyện xưa, giọng bà ấm và chậm rãi.",
          "👵",
          "heart",
          "berry-rose"
        ),
        storyPage(
          "family-verse-4",
          "Bé nghe chăm chú, mến yêu cả nhà.",
          "Chạm vào bé đang cười.",
          "Bé",
          "Tiếng cười của bé làm cả nhà thêm vui.",
          "😄",
          "sun",
          "warm-sun"
        ),
      ],
      closing_questions: [
        "Hai tiếng nào trong bài thơ nghe vần với nhau?",
        "Buổi tối ở nhà bé, mỗi người làm gì?",
      ],
      emotion_choices: [
        {
          choice_key: "feel-cozy-home",
          label_vi: "Bé thấy ấm cúng",
          response_vi:
            "Cảm giác ấm cúng thật dễ chịu. Bé hãy kể cho người thân nghe nhé!",
          fallback: fb("heart", "coral-peach", "🏠", "Bé thấy ấm cúng"),
        },
        {
          choice_key: "feel-cheerful-home",
          label_vi: "Bé thấy vui",
          response_vi:
            "Bé vui thì cả nhà cũng vui. Mình cùng đọc lại bài thơ nhé!",
          fallback: fb("sun", "warm-sun", "😊", "Bé thấy vui", "bell-happy"),
        },
      ],
    },
  },
  {
    key: "prek-family-literacy-tone-ba",
    title_vi: "Nghe dấu huyền: bà",
    summary_vi:
      "Bé nghe tiếng “bà” rồi chọn đúng tiếng có dấu huyền trong sáu dấu thanh.",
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
    fallback: fb("rounded-square", "coral-peach", "👵", "Nghe dấu huyền"),
    payload: {
      mode: "tone-mark",
      ...LITERACY_TEXT,
      target_grapheme: "bà",
      spoken_phoneme: "bà",
      base_syllable: "ba",
      prompt_vi: "Bé nghe tiếng “bà” rồi chọn đúng tiếng có dấu huyền nhé!",
      example_words: [exampleWord("bà", "bà ngoại", "👵")],
      choices: [
        choice("tone-ba-ngang", "ba", false),
        choice("tone-ba-sac", "bá", false),
        choice("tone-ba-huyen", "bà", true),
        choice("tone-ba-hoi", "bả", false),
        choice("tone-ba-nga", "bã", false),
        choice("tone-ba-nang", "bạ", false),
      ],
    },
  },
  {
    key: "prek-family-literacy-blend-bo",
    title_vi: "Ghép vần: b + ố",
    summary_vi: "Bé nghe từng mảnh âm rồi ghép thành tiếng “bố”.",
    kind: "literacy-trace",
    phase: "play-create",
    domain_key: "vietnamese-language",
    strand_key: "syllable-blending",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "persistence"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("rounded-square", "sky-blue", "👨", "Ghép vần bố"),
    payload: {
      mode: "syllable-blend",
      ...LITERACY_TEXT,
      target_grapheme: "bố",
      spoken_phoneme: "bố",
      prompt_vi:
        "Bé chạm hai mảnh “b” và “ố” đặt vào hai ô để ghép thành tiếng nhé!",
      example_words: [exampleWord("bố", "bố yêu", "👨")],
      blend: {
        onset: "b",
        spoken_onset: "bờ",
        rime: "ố",
        spoken_rime: "ố",
        result: "bố",
        spoken_result: "bố",
      },
      distractor_parts: [
        { text: "m", spoken_text: "mờ" },
        { text: "ẹ", spoken_text: "ẹ" },
      ],
    },
  },
  {
    key: "prek-family-literacy-trace-o",
    title_vi: "Tô chữ o trong “lọ”",
    summary_vi:
      "Bé tô nét cong kín của chữ o theo mũi tên dẫn hướng, như trong tiếng “lọ”.",
    kind: "literacy-trace",
    phase: "play-create",
    domain_key: "vietnamese-language",
    strand_key: "grid-stroke-tracing",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "multiliteracy"],
    access_tier: "login",
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("rounded-square", "warm-sun", "✏️", "Tô chữ o"),
    payload: {
      mode: "stroke-trace",
      ...LITERACY_TEXT,
      target_grapheme: "o",
      spoken_phoneme: "o",
      prompt_vi: "Bé đặt ngón tay lên chấm xanh rồi tô theo mũi tên nhé!",
      example_words: [exampleWord("lọ", "lọ hoa", "🏺")],
      guide: { cols: 4, rows: 3 },
      strokes: [
        {
          stroke_key: "stroke-round",
          direction_vi:
            "Nét cong kín: bắt đầu ở bên phải, vòng ngược lên trên rồi khép lại",
          points: [
            { x: 2.6, y: 1.1 },
            { x: 2, y: 0.7 },
            { x: 1.4, y: 1.1 },
            { x: 1.2, y: 1.7 },
            { x: 1.5, y: 2.3 },
            { x: 2, y: 2.5 },
            { x: 2.6, y: 2.2 },
            { x: 2.8, y: 1.6 },
            { x: 2.6, y: 1.1 },
          ],
        },
      ],
    },
  },
  {
    key: "prek-family-grid-way-home",
    title_vi: "Đưa bé về nhà an toàn",
    summary_vi:
      "Bé 5–6 tuổi xếp các mũi tên để bạn nhỏ đi vòng qua hai chậu cây về tới ngôi nhà.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "unplugged-coding",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "creativity"],
    access_tier: "standard",
    estimated_minutes: 7,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 4,
      difficulty: 4,
    },
    fallback: fb("house", "meadow-green", "🧒", "Đường về nhà"),
    payload: {
      template: "grid-command",
      prompt_vi: "Xếp các mũi tên rồi bấm Chạy để bạn nhỏ đi về ngôi nhà nhé!",
      items: [
        tpItem("kid", "Bạn nhỏ", fb("circle", "sky-blue", "🧒", "Bạn nhỏ")),
        tpItem(
          "home",
          "Ngôi nhà",
          fb("house", "coral-peach", "🏠", "Ngôi nhà", "bell-happy")
        ),
        tpItem(
          "plant-pot",
          "Chậu cây",
          fb("leaf", "meadow-green", "🪴", "Chậu cây", "tap-wood")
        ),
      ],
      grid: {
        rows: 4,
        cols: 4,
        start: { row: 3, col: 0 },
        goal: { row: 0, col: 3 },
        obstacles: [
          { row: 1, col: 1 },
          { row: 2, col: 2 },
        ],
        max_commands: 8,
      },
      ...SAFE_TEXT,
    },
  },
  {
    key: "prek-family-draw-family-tree",
    title_vi: "Vẽ cây gia đình của bé",
    summary_vi:
      "Bé vẽ cây gia đình với ông bà, bố mẹ và các thành viên bằng màu sắc riêng của mình.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "visual-arts",
    strand_key: "drawing-composition",
    age_stage: "pre-k-5-6",
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 7,
    cognitive_load: {
      object_count: 7,
      criteria_count: 1,
      step_count: 2,
      difficulty: 1,
    },
    fallback: fb("leaf", "meadow-green", "🌳", "Cây gia đình"),
    payload: {
      studio: "free-draw",
      prompt_vi:
        "Bé hãy vẽ một cái cây, rồi vẽ từng người thân của bé trên cành cây nhé!",
      palette_tokens: ["meadow-green", "warm-sun", "coral-peach", "sky-blue"],
      completion_message_vi:
        "Bé đã vẽ cây gia đình thật chăm chú, trên cây có nhiều người thương bé!",
      brush_sizes: [8, 16, 28],
      background_symbol: "🌳",
    },
  },
  {
    key: "prek-family-inquiry-quiet-evening",
    title_vi: "Khi bà cần nghỉ ngơi",
    summary_vi:
      "Bé và người lớn cùng suy nghĩ khi mong muốn của bé và nhu cầu nghỉ ngơi của bà khác nhau.",
    kind: "inquiry-dialogue",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "p4c-tokkatsu",
    age_stage: "pre-k-5-6",
    disposition_keys: ["empathy-agency", "reflectiveness", "growth-mindset"],
    access_tier: "standard",
    estimated_minutes: 7,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("heart", "lavender-soft", "💬", "Khi bà cần nghỉ ngơi"),
    payload: {
      scenario_vi:
        "Bé muốn bật nhạc to để nhảy múa, nhưng bà đang nằm nghỉ vì hơi mệt.",
      focus: "p4c",
      scene_symbols: ["🎵", "👵", "🛋️", "🧒"],
      open_questions: [
        "Bé nghĩ bà đang cảm thấy thế nào?",
        "Có cách nào để bé vẫn vui chơi mà bà vẫn được nghỉ ngơi?",
        "Nếu bé là bà, bé sẽ muốn mọi người làm gì?",
      ],
      thought_starters: [
        "Bé có thể nhảy nhẹ nhàng",
        "Bé có thể đợi bà dậy",
        "Bé có thể hỏi bà cần gì",
        "Bé có thể vẽ tranh bên cạnh bà",
      ],
      adult_facilitation_tip_vi:
        "Hãy hỏi thêm vì sao khi bé trả lời, chấp nhận nhiều cách giải quyết khác nhau và không áp đặt câu trả lời đúng.",
      closing_message_vi:
        "Cảm ơn bé đã suy nghĩ cùng mình! Biết nghĩ cho người thân là một điều rất đáng quý.",
    },
  },
  {
    key: "prek-milestone-family-chores",
    title_vi: "Quan sát tự lập trong nhà",
    summary_vi:
      "Ghi nhận cách bé tham gia việc nhà, giữ góc riêng gọn gàng và nói lời cảm ơn người thân.",
    kind: "milestone-check",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "montessori-self-care",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("heart", "berry-rose", "📝", "Quan sát tự lập trong nhà"),
    payload: {
      domain_context_vi:
        "Quan sát cách bé tự lập và quan tâm người thân trong sinh hoạt hằng ngày ở nhà. Đây là ghi chú để bố mẹ đồng hành, không phải bài kiểm tra.",
      observations: [
        {
          observation_key: "set-family-table",
          behavior_vi: "Bé giúp bày thìa đũa hoặc bát cho cả nhà trước bữa ăn.",
          levels: levels(
            "Chưa thấy bé tham gia chuẩn bị bữa ăn.",
            "Bé bày bát đũa khi người lớn nhắc và chỉ chỗ đặt.",
            "Bé tự bày bát đũa đủ cho các thành viên."
          ),
        },
        {
          observation_key: "keep-own-corner",
          behavior_vi: "Bé giữ góc đồ chơi hoặc góc học của mình gọn gàng.",
          levels: levels(
            "Chưa thấy bé tự dọn góc của mình.",
            "Bé dọn góc của mình khi người lớn nhắc.",
            "Bé tự dọn góc của mình sau khi chơi xong."
          ),
        },
        {
          observation_key: "thank-family-members",
          behavior_vi: "Bé nói lời cảm ơn khi được người thân giúp đỡ.",
          levels: levels(
            "Chưa thấy bé nói lời cảm ơn người thân.",
            "Bé nói cảm ơn khi người lớn nhắc nhẹ.",
            "Bé tự nói cảm ơn và nhìn vào mắt người thân."
          ),
        },
      ],
    },
  },
];

export const FAMILY_HOME_UNITS: readonly LearningUnit[] = [
  {
    key: "toddler-family-home-play",
    title_vi: "Chơi cùng đồ dùng trong nhà",
    summary_vi:
      "Bé 2–3 tuổi làm quen đồ dùng quen thuộc trong nhà rồi chơi tìm chiếc cốc của mình.",
    theme_key: "family-home",
    age_stage: "toddler-2-3",
    primary_domain_key: "world-culture",
    domain_keys: ["world-culture", "thinking-ef"],
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-family-home-things-explore",
      "toddler-family-find-cup-think-pick",
    ],
    adult_guidance_vi:
      "Ngồi cạnh bé, chơi thật chậm. Hãy cầm đồ thật trong nhà cho bé chạm khi nói tên món đồ.",
    fallback: fb("house", "sand-cream", "🛏️", "Đồ dùng trong nhà 2–3 tuổi"),
  },
  {
    key: "toddler-family-home-lullaby-slippers",
    title_vi: "Hát ru gấu bông và xếp dép",
    summary_vi:
      "Bé 2–3 tuổi chạm phím nhạc hát ru gấu bông rồi cùng bố mẹ xếp dép ngay ngắn cạnh cửa.",
    theme_key: "family-home",
    age_stage: "toddler-2-3",
    primary_domain_key: "music-rhythm",
    domain_keys: ["music-rhythm", "sel-life-skills"],
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-family-lullaby-music-pad",
      "toddler-family-slippers-real-world",
    ],
    adult_guidance_vi:
      "Hát ru cùng bé thật khẽ, sau đó chuyển sang xếp dép như một trò chơi nhỏ. Có thể chơi hai phần vào hai lúc khác nhau trong ngày.",
    fallback: fb("house", "lavender-soft", "🧸", "Hát ru và xếp dép 2–3 tuổi"),
  },
  {
    key: "mam-family-helping-hands",
    title_vi: "Đôi tay nhỏ giúp ngôi nhà",
    summary_vi:
      "Bé 3–4 tuổi nghe truyện bà đến chơi, ghép các món đồ đi đôi, vẽ ngôi nhà và trò chuyện về việc nhà.",
    theme_key: "family-home",
    age_stage: "mam-3-4",
    primary_domain_key: "vietnamese-language",
    domain_keys: [
      "vietnamese-language",
      "thinking-ef",
      "visual-arts",
      "sel-life-skills",
    ],
    disposition_keys: ["multiliteracy", "creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 10,
    activity_keys: [
      "mam-family-story-grandma-visit",
      "mam-family-pair-match-home-things",
    ],
    adult_guidance_vi:
      "Sau truyện hãy hỏi bé một câu mở rồi chờ bé trả lời, để bé tự nghĩ ra cặp đồ đi đôi trước khi gợi ý.",
    fallback: fb("house", "coral-peach", "🏠", "Ngôi nhà yêu thương 3–4 tuổi"),
  },
  {
    key: "mam-family-draw-helping-home",
    title_vi: "Vẽ nhà mình và việc nhà của bé",
    summary_vi:
      "Bé 3–4 tuổi vẽ ngôi nhà có người thân yêu rồi trò chuyện về việc mỗi người giúp nhà gọn gàng.",
    theme_key: "family-home",
    age_stage: "mam-3-4",
    primary_domain_key: "visual-arts",
    domain_keys: ["visual-arts", "vietnamese-language", "sel-life-skills"],
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 10,
    activity_keys: [
      "mam-family-draw-my-home",
      "mam-family-inquiry-helping-home",
    ],
    adult_guidance_vi:
      "Để bé tự chọn màu khi vẽ. Sau khi vẽ xong, hỏi bé một câu mở về việc nhà rồi chờ bé trả lời, không đánh giá đúng sai.",
    fallback: fb("house", "coral-peach", "🖍️", "Vẽ nhà và việc nhà 3–4 tuổi"),
  },
  {
    key: "choi-family-roles-home-song",
    title_vi: "Mỗi người một vai, cả nhà một bài hát",
    summary_vi:
      "Bé 4–5 tuổi khám phá vai trò người thân, phân loại đồ dùng theo phòng và sáng tác bài hát tặng gia đình.",
    theme_key: "family-home",
    age_stage: "choi-4-5",
    primary_domain_key: "world-culture",
    domain_keys: [
      "world-culture",
      "mathematics",
      "music-rhythm",
      "sel-life-skills",
    ],
    disposition_keys: ["curiosity", "creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 14,
    activity_keys: [
      "choi-family-roles-explore",
      "choi-family-sort-rooms-think-sort",
    ],
    adult_guidance_vi:
      "Cho bé kể về người thân thật của bé trước khi chơi trò phân loại đồ dùng theo phòng.",
    fallback: fb(
      "heart",
      "berry-rose",
      "👨‍👩‍👧‍👦",
      "Vai trò gia đình 4–5 tuổi"
    ),
  },
  {
    key: "choi-family-home-song-milestone",
    title_vi: "Bài hát tặng gia đình",
    summary_vi:
      "Bé 4–5 tuổi sáng tác giai điệu tặng người thân, sau đó người lớn ghi quan sát nhẹ nhàng về vai trò trong gia đình.",
    theme_key: "family-home",
    age_stage: "choi-4-5",
    primary_domain_key: "music-rhythm",
    domain_keys: ["music-rhythm", "world-culture", "sel-life-skills"],
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 11,
    activity_keys: [
      "choi-family-music-pad-home-song",
      "choi-milestone-family-roles",
    ],
    adult_guidance_vi:
      "Cho bé hát lại bài vừa sáng tác tặng người thân. Cuối hoạt động, người lớn ghi lại quan sát nhẹ nhàng, không so sánh bé với bạn khác.",
    fallback: fb("heart", "berry-rose", "🎶", "Bài hát tặng gia đình 4–5 tuổi"),
  },
  {
    key: "prek-family-home-words",
    title_vi: "Chữ và vần của những người thân",
    summary_vi:
      "Bé 5–6 tuổi đọc vần thơ về gia đình, nghe dấu huyền trong “bà”, ghép vần “bố” và tô chữ o trong “lọ”.",
    theme_key: "family-home",
    age_stage: "pre-k-5-6",
    primary_domain_key: "vietnamese-language",
    domain_keys: ["vietnamese-language"],
    disposition_keys: ["multiliteracy", "persistence", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 22,
    activity_keys: [
      "prek-family-rhyme-home-evening",
      "prek-family-literacy-tone-ba",
      "prek-family-literacy-blend-bo",
      "prek-family-literacy-trace-o",
    ],
    adult_guidance_vi:
      "Đọc bài thơ cùng bé trước, rồi chơi từng trò chữ. Nếu bé mệt, hãy dừng và chơi tiếp vào buổi khác; khuyến khích bé nói to từng âm.",
    fallback: fb(
      "rounded-square",
      "coral-peach",
      "🔤",
      "Chữ về gia đình 5–6 tuổi"
    ),
  },
  {
    key: "prek-family-home-project",
    title_vi: "Dự án nhỏ: Ngôi nhà của chúng mình",
    summary_vi:
      "Bé 5–6 tuổi lập trình đường về nhà, vẽ cây gia đình, suy nghĩ về nhu cầu của người thân và tự ghi nhận sự tự lập.",
    theme_key: "family-home",
    age_stage: "pre-k-5-6",
    primary_domain_key: "sel-life-skills",
    domain_keys: ["sel-life-skills", "thinking-ef", "visual-arts"],
    disposition_keys: ["reflectiveness", "empathy-agency", "persistence"],
    access_tier: "standard",
    estimated_minutes: 25,
    activity_keys: [
      "prek-family-grid-way-home",
      "prek-family-draw-family-tree",
      "prek-family-inquiry-quiet-evening",
      "prek-milestone-family-chores",
    ],
    adult_guidance_vi:
      "Dành cho buổi chơi dài hơn, có thể chia làm hai lần. Sau phần suy nghĩ, hãy để bé tự nói ý của mình và chỉ ghi quan sát sau khi bé đã chơi xong.",
    fallback: fb("house", "lavender-soft", "🏡", "Dự án ngôi nhà 5–6 tuổi"),
  },
];
