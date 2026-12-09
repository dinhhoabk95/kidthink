import type {
  Activity,
  ExploreCardItem,
  LearningUnit,
  StoryRhymePage,
  ThinkPlayItem,
} from "#src/schema/activity";
import type {
  ActivityFallback,
  CognitiveLoad,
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

function load(
  object_count: number,
  criteria_count: number,
  step_count: number,
  difficulty: number
): CognitiveLoad {
  return { object_count, criteria_count, step_count, difficulty };
}

function card(
  card_key: string,
  title: string,
  spoken_text: string,
  fun_fact: string,
  adult_prompt: string,
  fallback: ActivityFallback
): ExploreCardItem {
  return { card_key, title, spoken_text, fun_fact, adult_prompt, fallback };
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
        hotspot_key: `${page_key}-hotspot`,
        character_vi,
        reaction_vi,
        fallback: fb(shape, palette, symbol, character_vi, "bell-happy"),
      },
    ],
    fallback: fb(shape, palette, symbol, character_vi),
  };
}

const SAFE_TEXT = {
  success_feedback_vi: "Bé đã thử thật chăm chú!",
  gentle_hint_vi: "Không sao đâu, mình nhìn lại rồi thử cách khác nhé!",
};

export const SCHOOL_FRIENDS_TOKKATSU_ACTIVITIES: readonly Activity[] = [
  // ───────── Toddler 2–3 · Unit A (free): Chào lớp mới ─────────
  {
    key: "toddler-school-explore-classroom",
    title_vi: "Chạm xem lớp học của bé",
    summary_vi:
      "Bé chạm vào ba thẻ hình quen thuộc ở lớp: cô giáo, chiếc ghế nhỏ và giá để cặp.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "world-culture",
    strand_key: "school-community",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "free",
    estimated_minutes: 2,
    cognitive_load: load(3, 1, 1, 1),
    fallback: fb("house", "sand-cream", "🏫", "Lớp học của bé"),
    payload: {
      cards: [
        card(
          "school-teacher",
          "Cô giáo",
          "Cô ơi! Cô chào bé nhé.",
          "Cô giáo thường ngồi xuống ngang tầm mắt để trò chuyện với các bé.",
          'Chỉ vào thẻ cô giáo rồi cùng bé vẫy tay nói "Chào cô!".',
          fb("heart", "berry-rose", "👩‍🏫", "Cô giáo", "chime-soft")
        ),
        card(
          "school-chair",
          "Ghế nhỏ của bé",
          "Ghế nhỏ ơi! Bé ngồi thật vững nhé.",
          "Ghế ở lớp được làm thấp để chân bé chạm sàn, ngồi thật thoải mái.",
          "Cho bé chạm vào chiếc ghế nhỏ chắc chắn hoặc ghế đồ chơi rồi mời bé ngồi thử, người lớn giữ ghế cho khỏi trượt.",
          fb("rounded-square", "warm-sun", "🪑", "Ghế nhỏ", "tap-wood")
        ),
        card(
          "school-bag-shelf",
          "Giá để cặp",
          "Cặp của bé để ở đây nè.",
          "Mỗi bạn có một chỗ để cặp riêng, nhờ vậy lớp luôn gọn gàng.",
          "Cùng bé đặt chiếc cặp hoặc món đồ nhỏ vào đúng ngăn rồi vỗ tay khen.",
          fb("rounded-square", "sky-blue", "🎒", "Giá để cặp", "bell-happy")
        ),
      ],
    },
  },
  {
    key: "toddler-school-think-pick-friend",
    title_vi: "Bạn nào đang chào bé?",
    summary_vi:
      "Bé chạm vào bạn đang vẫy tay chào giữa ba hình ảnh quen thuộc ở lớp.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "detail-observation",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "free",
    estimated_minutes: 1,
    cognitive_load: load(3, 1, 1, 1),
    fallback: fb("star", "warm-sun", "🙋", "Bạn vẫy tay chào"),
    payload: {
      template: "pick",
      prompt_vi: "Bé tìm bạn đang vẫy tay chào nhé!",
      items: [
        tpItem(
          "friend-waving",
          "Bạn vẫy tay",
          fb("circle", "warm-sun", "🙋", "Bạn vẫy tay", "bell-happy"),
          { is_target: true }
        ),
        tpItem(
          "toy-ball",
          "Quả bóng",
          fb("circle", "coral-peach", "⚽", "Quả bóng")
        ),
        tpItem(
          "school-bag",
          "Chiếc cặp",
          fb("rounded-square", "sky-blue", "🎒", "Chiếc cặp")
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    key: "toddler-school-real-world-put-bag",
    title_vi: "Cất cặp vào chỗ của bé",
    summary_vi:
      "Trò chơi 2 phút để bé tập tự cất cặp hoặc đồ dùng nhỏ vào đúng chỗ của mình.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "montessori-self-care",
    age_stage: "toddler-2-3",
    disposition_keys: ["persistence", "empathy-agency"],
    access_tier: "free",
    estimated_minutes: 2,
    cognitive_load: load(2, 1, 1, 1),
    fallback: fb("rounded-square", "meadow-green", "🎒", "Cất cặp gọn gàng"),
    payload: {
      duration_minutes: 2,
      materials: [
        "Một chiếc cặp nhỏ hoặc túi vải của bé",
        "Một chỗ để đồ thấp vừa tầm bé, như giỏ hoặc ngăn kệ",
      ],
      steps: [
        "Ngồi ngang tầm mắt bé, cho bé cầm cặp và chỉ vào chỗ để cặp của bé.",
        "Mời bé tự bước tới và đặt cặp vào chỗ, bạn chỉ nhắc nhẹ: cặp ở đây nè.",
        'Cùng bé vỗ tay và nói: "Cặp đã về nhà rồi!", sau đó đổi vai để bé nhắc bạn cất đồ.',
      ],
      taiwa_questions: [
        "Cặp của bé ở đâu rồi nhỉ?",
        "Bé muốn cất thêm món đồ nào vào chỗ này nữa?",
      ],
      safety_note:
        "Chọn cặp nhẹ, không có dây dài hay khóa nhỏ để bé không vướng dây hoặc cho khóa vào miệng.",
      fallback: fb("heart", "coral-peach", "🎒", "Minh họa cất cặp"),
    },
  },

  // ───────── Toddler 2–3 · Unit B (login): Bạn của bé ─────────
  {
    key: "toddler-school-explore-friends",
    title_vi: "Chạm gọi tên bạn nhỏ",
    summary_vi:
      "Bé nhìn ba gương mặt bạn nhỏ, nghe lời chào và tập vẫy tay, nắm tay bạn.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "world-culture",
    strand_key: "school-community",
    age_stage: "toddler-2-3",
    disposition_keys: ["empathy-agency", "curiosity"],
    access_tier: "login",
    estimated_minutes: 2,
    cognitive_load: load(3, 1, 1, 1),
    fallback: fb("heart", "berry-rose", "🧒", "Bạn nhỏ của bé"),
    payload: {
      cards: [
        card(
          "friend-wave",
          "Vẫy tay chào",
          "Chào bạn! Bé vẫy tay nè.",
          "Vẫy tay là cách chào không cần nói, các bé rất dễ bắt chước.",
          "Cùng bé vẫy tay với thẻ hình, rồi vẫy tay với người thân đang ngồi cạnh.",
          fb("sun", "warm-sun", "👋", "Vẫy tay chào", "bell-happy")
        ),
        card(
          "friend-hold-hands",
          "Nắm tay bạn",
          "Nắm tay bạn nào, ấm quá!",
          "Khi nắm tay, các bé cảm nhận được sự an toàn và thân thiết.",
          "Nắm nhẹ tay bé và nói: tay bạn ấm nhỉ, rồi chờ bé phản hồi bằng nụ cười.",
          fb("heart", "coral-peach", "🤝", "Nắm tay bạn", "chime-soft")
        ),
        card(
          "friend-smile",
          "Cười với bạn",
          "Bạn cười, bé cũng cười nhé.",
          "Nụ cười giúp các bạn nhỏ làm quen với nhau nhanh hơn lời nói.",
          "Cùng bé cười với nhau trước gương nhỏ và chỉ vào khuôn mặt cười trên thẻ.",
          fb("star", "sky-blue", "😊", "Cười với bạn", "marimba-up")
        ),
      ],
    },
  },
  {
    key: "toddler-school-rhyme-hello-friend",
    title_vi: "Bài vè chào bạn",
    summary_vi:
      "Bốn câu vè ngắn để bé chạm, vẫy tay và chào từng người bạn trong lớp.",
    kind: "story-rhyme",
    phase: "play-create",
    domain_key: "vietnamese-language",
    strand_key: "folk-rhymes-phonics",
    age_stage: "toddler-2-3",
    disposition_keys: ["multiliteracy", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 1,
    cognitive_load: load(3, 1, 1, 1),
    fallback: fb("cloud", "lavender-soft", "🎶", "Vè chào bạn", "marimba-up"),
    payload: {
      mode: "rhyme",
      pages: [
        page(
          "hello-1",
          "Sáng ra đến lớp, chào cô nào!",
          "Bé chạm vào cô giáo nhé.",
          "Cô giáo",
          "Cô cười: chào bé yêu!",
          "👩‍🏫",
          "heart",
          "berry-rose"
        ),
        page(
          "hello-2",
          "Chào bạn bên cạnh, vẫy tay nào!",
          "Bé chạm vào bạn nhỏ và vẫy tay.",
          "Bạn nhỏ",
          "Bạn vẫy tay chào lại bé.",
          "🧒",
          "sun",
          "warm-sun"
        ),
        page(
          "hello-3",
          "Cùng nhau nắm tay, ấm áp ghê!",
          "Bé chạm vào đôi bàn tay nắm nhau.",
          "Đôi bàn tay",
          "Tay trong tay, thật ấm áp!",
          "🤝",
          "circle",
          "coral-peach"
        ),
        page(
          "hello-4",
          "Cả lớp cùng cười, vui quá đi thôi!",
          "Bé chạm vào các bạn đang cười nhé.",
          "Các bạn cười",
          "Cả lớp cười vang, vui quá!",
          "😄",
          "star",
          "sky-blue"
        ),
      ],
      closing_questions: ["Bé thích chào ai nhất ở lớp?"],
    },
  },
  {
    key: "toddler-school-real-world-share-toy",
    title_vi: "Đưa đồ chơi cho bạn",
    summary_vi:
      "Trò chơi 2 phút để bé tập đưa một món đồ chơi cho bạn hoặc người thân và nghe lời cảm ơn.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "emotion-regulation",
    age_stage: "toddler-2-3",
    disposition_keys: ["empathy-agency", "growth-mindset"],
    access_tier: "login",
    estimated_minutes: 2,
    cognitive_load: load(2, 1, 1, 1),
    fallback: fb("heart", "coral-peach", "🧸", "Đưa đồ chơi cho bạn"),
    payload: {
      duration_minutes: 2,
      materials: [
        "Hai món đồ chơi giống nhau, ví dụ hai khối gỗ hoặc hai gấu bông nhỏ",
        "Một người bạn nhỏ hoặc người thân cùng chơi",
      ],
      steps: [
        "Đưa cho bé một món đồ chơi và giữ món còn lại, chơi cạnh nhau một lúc.",
        'Mời bé đưa món đồ chơi cho bạn hoặc người thân, bạn đón lấy và nói "Cảm ơn bé!".',
        "Đổi lượt: bạn đưa món đồ chơi lại cho bé, cùng cười và vỗ tay nhẹ.",
      ],
      taiwa_questions: [
        "Bé vừa đưa đồ chơi cho ai nhỉ?",
        "Bạn nói gì khi nhận đồ chơi của bé?",
      ],
      safety_note:
        "Chọn đồ chơi lớn, không có chi tiết nhỏ dễ tháo rời để bé không bỏ vào miệng.",
      fallback: fb("heart", "berry-rose", "🧸", "Minh họa chia đồ chơi"),
    },
  },

  // ───────── Mầm 3–4 · Bạn nhỏ trực nhật (login) ─────────
  {
    key: "mam-school-explore-class-jobs",
    title_vi: "Việc nhỏ ở lớp mình",
    summary_vi:
      "Bé khám phá bốn việc nhỏ cả lớp thay phiên làm: lau bàn, tưới cây, xếp dép và phát khăn.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "world-culture",
    strand_key: "school-community",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: load(4, 1, 1, 1),
    fallback: fb("rounded-square", "meadow-green", "🧹", "Việc nhỏ ở lớp"),
    payload: {
      cards: [
        card(
          "duty-wipe-table",
          "Lau bàn",
          "Bạn lau bàn thật sạch, cả lớp ăn cơm vui.",
          "Chiếc khăn ướt vắt thật khô sẽ lau bàn nhanh hơn và không làm ướt tay bé.",
          "Hỏi bé: ở nhà ai thường lau bàn? Rồi cho bé giả vờ lau bàn bằng một chiếc khăn khô.",
          fb("rounded-square", "sky-blue", "🧽", "Lau bàn", "tap-wood")
        ),
        card(
          "duty-water-plant",
          "Tưới cây",
          "Bạn tưới cây, cây xanh uống nước nè.",
          "Cây cần nước mỗi ngày, giống như bé cần uống nước khi khát.",
          "Chỉ vào chậu cây thật hoặc cây trong tranh, hỏi bé: cây đang khát hay no nước?",
          fb("leaf", "meadow-green", "🪴", "Tưới cây", "breeze-gentle")
        ),
        card(
          "duty-line-shoes",
          "Xếp dép",
          "Dép xếp thẳng hàng, nhìn thật gọn.",
          "Dép xếp cạnh nhau giúp mỗi bạn dễ tìm lại dép của mình.",
          "Cho bé xếp hai đôi dép thật cạnh nhau, đếm cùng bé: một đôi, hai đôi.",
          fb("diamond", "warm-sun", "🩴", "Xếp dép", "chime-soft")
        ),
        card(
          "duty-hand-towel",
          "Phát khăn",
          "Mời bạn một chiếc khăn, cảm ơn bạn nhé.",
          "Mỗi bạn có một chiếc khăn riêng, nhờ vậy lớp giữ được vệ sinh.",
          'Mời bé "phát" một chiếc khăn cho người thân và nhắc bé nói "Mời bạn".',
          fb("cloud", "coral-peach", "🧻", "Phát khăn", "bell-happy")
        ),
      ],
    },
  },
  {
    key: "mam-school-think-pair-job-tool",
    title_vi: "Ghép việc với đồ dùng",
    summary_vi:
      "Bé ghép đúng hai cặp: khăn lau với bàn học, bình nước với chậu cây.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "working-memory",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "persistence"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: load(4, 1, 2, 2),
    fallback: fb("diamond", "sky-blue", "🧩", "Ghép việc với đồ dùng"),
    payload: {
      template: "pair-match",
      prompt_vi: "Bé nối đồ dùng với việc cần làm nhé!",
      items: [
        tpItem(
          "tool-cloth",
          "Khăn lau",
          fb("rounded-square", "sky-blue", "🧽", "Khăn lau"),
          { match_key: "place-table" }
        ),
        tpItem(
          "place-table",
          "Bàn học",
          fb("rounded-square", "warm-sun", "🪑", "Bàn học"),
          { match_key: "tool-cloth" }
        ),
        tpItem(
          "tool-water",
          "Nước tưới",
          fb("wave", "sky-blue", "💧", "Nước tưới"),
          { match_key: "place-plant" }
        ),
        tpItem(
          "place-plant",
          "Chậu cây",
          fb("leaf", "meadow-green", "🪴", "Chậu cây"),
          { match_key: "tool-water" }
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    key: "mam-school-creative-draw-my-seat",
    title_vi: "Vẽ chỗ ngồi của bé",
    summary_vi:
      "Bé tự do vẽ chỗ ngồi và các bạn quanh mình, không có đúng hay sai.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "visual-arts",
    strand_key: "drawing-composition",
    age_stage: "mam-3-4",
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: load(4, 1, 1, 1),
    fallback: fb("sun", "warm-sun", "🖍️", "Vẽ chỗ ngồi của bé"),
    payload: {
      studio: "free-draw",
      prompt_vi: "Bé hãy vẽ chỗ ngồi của mình và các bạn bên cạnh nhé!",
      palette_tokens: ["warm-sun", "sky-blue", "berry-rose"],
      completion_message_vi: "Bé đã vẽ lớp mình thật chăm chú!",
      brush_sizes: [16],
      background_symbol: "🏫",
    },
  },
  {
    key: "mam-school-real-world-wipe-table",
    title_vi: "Bé lau bàn giúp lớp",
    summary_vi:
      "Hoạt động 5 phút để bé tập trực nhật nhỏ: lau mặt bàn bằng khăn khô, khen sự cố gắng.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "montessori-self-care",
    age_stage: "mam-3-4",
    disposition_keys: ["persistence", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: load(3, 1, 2, 2),
    fallback: fb("rounded-square", "meadow-green", "🧽", "Bé lau bàn"),
    payload: {
      duration_minutes: 5,
      materials: [
        "Một chiếc khăn lau mềm đã vắt thật khô",
        "Một mặt bàn nhỏ hoặc khay nhựa phẳng",
      ],
      steps: [
        "Cho bé xem cách cầm khăn bằng cả bàn tay và lau từ trái sang phải trên mặt bàn.",
        "Mời bé tự lau một khoảng nhỏ, bạn đứng cạnh nhắc nhẹ: lau chậm từng đường nhé.",
        'Cùng nhìn mặt bàn sạch, khen bé "Con đã giúp lớp mình rồi!" và hỏi bé thấy thế nào.',
      ],
      taiwa_questions: [
        "Bé vừa lau phần nào của bàn nhỉ?",
        "Bé thấy thế nào khi mặt bàn sạch sẽ?",
      ],
      safety_note:
        "Dùng khăn khô hoặc vắt thật kỹ để sàn và bàn không trơn trượt, không dùng chất tẩy rửa.",
      fallback: fb("leaf", "coral-peach", "🧽", "Minh họa bé lau bàn"),
    },
  },

  // ───────── Chồi 4–5 · Unit A (login): Nội quy và phân công ─────────
  {
    key: "choi-school-explore-class-rules",
    title_vi: "Nội quy lớp mình",
    summary_vi:
      "Bé xem ba nội quy gần gũi: xếp hàng, giơ tay xin nói, cất đồ chơi gọn gàng, và nghe lý do vì sao.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "world-culture",
    strand_key: "school-community",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: load(3, 1, 2, 2),
    fallback: fb("star", "sky-blue", "📋", "Nội quy lớp mình"),
    payload: {
      cards: [
        card(
          "rule-line-up",
          "Xếp hàng chờ lượt",
          "Mình xếp hàng, ai cũng đến lượt.",
          "Khi xếp hàng, mọi bạn đều biết lượt của mình nên không ai bị chen lấn.",
          "Hỏi bé: nếu không xếp hàng thì chuyện gì có thể xảy ra? Lắng nghe, đừng sửa câu trả lời.",
          fb("rounded-square", "sky-blue", "🚸", "Xếp hàng", "tap-wood")
        ),
        card(
          "rule-raise-hand",
          "Giơ tay xin nói",
          "Bé giơ tay, cô và các bạn lắng nghe.",
          "Giơ tay giúp mỗi bạn có cơ hội nói mà không bị nói chồng lên nhau.",
          "Cùng bé tập giơ tay rồi chờ đến khi bạn gọi tên, nhắc bé rằng chờ đợi cũng là một việc khó.",
          fb("sun", "warm-sun", "🙋", "Giơ tay xin nói", "bell-happy")
        ),
        card(
          "rule-tidy-toys",
          "Cất đồ chơi gọn gàng",
          "Chơi xong, mình cất đồ chơi về nhà.",
          "Khi mỗi bạn cất vài món, cả lớp dọn xong rất nhanh.",
          "Hỏi bé: món nào bé có thể cất giúp lớp? Rồi cho bé thử cất một món.",
          fb(
            "rounded-square",
            "meadow-green",
            "🧸",
            "Cất đồ chơi",
            "chime-soft"
          )
        ),
      ],
    },
  },
  {
    key: "choi-school-think-sort-duties",
    title_vi: "Việc đầu giờ, việc cuối giờ",
    summary_vi:
      "Bé xếp sáu việc ở lớp vào hai nhóm: việc làm đầu giờ và việc làm cuối buổi.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "mathematics",
    strand_key: "classification-sets",
    age_stage: "choi-4-5",
    disposition_keys: ["persistence", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: load(6, 1, 2, 2),
    fallback: fb("diamond", "lavender-soft", "🗂️", "Việc đầu giờ, cuối giờ"),
    payload: {
      template: "sort-groups",
      prompt_vi: "Bé xếp mỗi việc vào nhóm Đầu giờ hoặc Cuối buổi nhé!",
      items: [
        tpItem(
          "duty-greet-teacher",
          "Chào cô",
          fb("heart", "berry-rose", "👋", "Chào cô"),
          { group: "Đầu giờ" }
        ),
        tpItem(
          "duty-hang-bag",
          "Cất cặp vào ngăn",
          fb("rounded-square", "sky-blue", "🎒", "Cất cặp vào ngăn"),
          { group: "Đầu giờ" }
        ),
        tpItem(
          "duty-greet-friends",
          "Chào các bạn",
          fb("leaf", "meadow-green", "🧒", "Chào các bạn"),
          { group: "Đầu giờ" }
        ),
        tpItem(
          "duty-tidy-toys",
          "Cất đồ chơi",
          fb("rounded-square", "warm-sun", "🧸", "Cất đồ chơi"),
          { group: "Cuối buổi" }
        ),
        tpItem(
          "duty-take-bag-home",
          "Lấy cặp về",
          fb("rounded-square", "sky-blue", "🎒", "Lấy cặp về"),
          { group: "Cuối buổi" }
        ),
        tpItem(
          "duty-push-in-chairs",
          "Xếp ghế vào bàn",
          fb("diamond", "coral-peach", "🪑", "Xếp ghế vào bàn"),
          { group: "Cuối buổi" }
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    key: "choi-school-creative-duty-board",
    title_vi: "Làm bảng trực nhật",
    summary_vi:
      "Bé dán các hình việc nhỏ lên bảng trực nhật của tổ mình theo ý thích.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "visual-arts",
    strand_key: "crafts-modeling",
    age_stage: "choi-4-5",
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: load(6, 1, 2, 2),
    fallback: fb("star", "coral-peach", "🗒️", "Bảng trực nhật"),
    payload: {
      studio: "collage-mix",
      prompt_vi:
        "Bé chọn các hình dán để làm bảng trực nhật cho tổ của mình nhé!",
      palette_tokens: ["sand-cream", "sky-blue"],
      completion_message_vi: "Bé đã làm bảng trực nhật thật chăm chú!",
      stickers: [
        { sticker_key: "sticker-broom", label: "Chổi quét", symbol: "🧹" },
        { sticker_key: "sticker-plant", label: "Chậu cây", symbol: "🪴" },
        { sticker_key: "sticker-cloth", label: "Khăn lau", symbol: "🧽" },
        { sticker_key: "sticker-book", label: "Sách truyện", symbol: "📚" },
      ],
    },
  },
  {
    key: "choi-school-milestone-class-duty",
    title_vi: "Quan sát bé làm việc của lớp",
    summary_vi:
      "Người lớn ghi nhận nhẹ nhàng bé nhận và làm việc trực nhật cùng cách bé giữ nội quy lớp.",
    kind: "milestone-check",
    phase: "apply-reflect",
    domain_key: "world-culture",
    strand_key: "school-community",
    age_stage: "choi-4-5",
    disposition_keys: ["persistence", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 2,
    cognitive_load: load(2, 1, 1, 1),
    fallback: fb("leaf", "meadow-green", "📝", "Quan sát việc của lớp"),
    payload: {
      domain_context_vi:
        "Quan sát vài việc bé làm ở lớp hoặc ở nhà trong tuần qua. Chỉ để người lớn theo dõi, không dùng để so sánh hay chấm điểm bé.",
      observations: [
        {
          observation_key: "do-assigned-duty",
          behavior_vi:
            "Bé nhận và làm xong việc nhỏ được giao, như tưới cây hay lau bàn.",
          levels: {
            not_yet_vi: "Chưa thấy bé nhận việc được giao.",
            with_prompt_vi: "Bé làm việc khi có người lớn nhắc hoặc cùng làm.",
            confident_vi: "Bé tự nhớ và làm xong việc của mình.",
          },
        },
        {
          observation_key: "wait-for-turn-in-line",
          behavior_vi: "Bé xếp hàng và chờ đến lượt mình.",
          levels: {
            not_yet_vi: "Chưa thấy bé chờ lượt trong hàng.",
            with_prompt_vi: "Bé chờ lượt khi có người lớn nhắc.",
            confident_vi: "Bé tự chờ lượt và nhắc bạn cùng chờ.",
          },
        },
      ],
    },
  },

  // ───────── Chồi 4–5 · Unit B (standard): Họp lớp cùng nhau ─────────
  {
    key: "choi-school-story-class-meeting",
    title_vi: "Chuyện họp lớp của tổ Hoa Sen",
    summary_vi:
      "Truyện ngắn về một buổi họp lớp, nơi mỗi bạn được nói ý kiến và cả tổ cùng chọn việc nhẹ nhàng.",
    kind: "story-rhyme",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "storytelling-expression",
    age_stage: "choi-4-5",
    disposition_keys: ["multiliteracy", "empathy-agency"],
    access_tier: "standard",
    estimated_minutes: 6,
    cognitive_load: load(4, 1, 2, 2),
    fallback: fb("cloud", "lavender-soft", "📖", "Chuyện họp lớp"),
    payload: {
      mode: "story",
      pages: [
        page(
          "meeting-1",
          "Cô giáo rung chuông nhỏ, tổ Hoa Sen ngồi thành vòng tròn.",
          "Bé chạm vào vòng tròn của tổ nhé.",
          "Vòng tròn họp lớp",
          "Mọi bạn đều nhìn thấy nhau, thật vui!",
          "⭕",
          "circle",
          "sky-blue"
        ),
        page(
          "meeting-2",
          "Bạn Na giơ tay: tuần này mình ai tưới cây ạ?",
          "Bé chạm vào bạn Na đang giơ tay.",
          "Bạn Na",
          "Cảm ơn Na đã giơ tay hỏi!",
          "🙋",
          "sun",
          "warm-sun"
        ),
        page(
          "meeting-3",
          "Bạn Minh nói: mình muốn tưới cây, còn Na lau bàn nhé.",
          "Bé chạm vào bạn Minh đang nói.",
          "Bạn Minh",
          "Minh chọn việc, Na đồng ý, vui quá!",
          "🧒",
          "heart",
          "coral-peach"
        ),
        page(
          "meeting-4",
          "Cả tổ cùng vỗ tay vì đã chọn việc xong rất nhanh.",
          "Bé chạm vào đôi bàn tay vỗ nhé.",
          "Cả tổ vỗ tay",
          "Tiếng vỗ tay vang lên thật rộn ràng!",
          "👏",
          "star",
          "berry-rose"
        ),
        page(
          "meeting-5",
          "Sau họp, ai cũng biết việc của mình và cười thật tươi.",
          "Bé chạm vào bảng trực nhật.",
          "Bảng trực nhật",
          "Tên mỗi bạn đã có trên bảng rồi!",
          "🗒️",
          "rounded-square",
          "meadow-green"
        ),
      ],
      closing_questions: [
        "Bé thích nhất lúc nào trong buổi họp lớp?",
        "Nếu là bé, bé muốn nhận việc gì trong tuần này?",
      ],
      emotion_choices: [
        {
          choice_key: "feel-proud",
          label_vi: "Tự hào",
          response_vi: "Bé tự hào vì mình đã góp ý, thật tuyệt!",
          fallback: fb("star", "warm-sun", "🥰", "Tự hào"),
        },
        {
          choice_key: "feel-happy-together",
          label_vi: "Vui cùng nhau",
          response_vi: "Cùng nhau làm việc thật vui nhỉ!",
          fallback: fb("heart", "coral-peach", "😊", "Vui cùng nhau"),
        },
      ],
    },
  },
  {
    key: "choi-school-think-sequence-morning",
    title_vi: "Buổi sáng ở lớp mình",
    summary_vi:
      "Bé sắp xếp bốn việc đầu giờ theo thứ tự từ lúc đến lớp tới lúc vào vòng tròn họp.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "planning-steps",
    age_stage: "choi-4-5",
    disposition_keys: ["persistence", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 5,
    cognitive_load: load(4, 1, 3, 3),
    fallback: fb("diamond", "sky-blue", "🔢", "Thứ tự buổi sáng"),
    payload: {
      template: "sequence-pattern",
      prompt_vi: "Bé xếp các việc theo thứ tự đầu giờ ở lớp nhé!",
      items: [
        tpItem(
          "morning-greet",
          "Chào cô và bạn",
          fb("heart", "berry-rose", "👋", "Chào cô và bạn"),
          { order_index: 0 }
        ),
        tpItem(
          "morning-bag",
          "Cất cặp",
          fb("rounded-square", "sky-blue", "🎒", "Cất cặp"),
          { order_index: 1 }
        ),
        tpItem(
          "morning-wash",
          "Rửa tay",
          fb("wave", "sky-blue", "🧼", "Rửa tay"),
          { order_index: 2 }
        ),
        tpItem(
          "morning-circle",
          "Ngồi vòng tròn",
          fb("circle", "warm-sun", "⭕", "Ngồi vòng tròn"),
          { order_index: 3 }
        ),
      ],
      ...SAFE_TEXT,
    },
  },
  {
    key: "choi-school-creative-gathering-song",
    title_vi: "Nhạc gọi cả lớp tập hợp",
    summary_vi:
      "Bé bấm ba nốt và hai pad nhịp để tự sáng tác giai điệu gọi cả lớp ngồi vào vòng tròn.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "music-rhythm",
    strand_key: "pentatonic-melody",
    age_stage: "choi-4-5",
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "standard",
    estimated_minutes: 6,
    cognitive_load: load(5, 1, 2, 2),
    fallback: fb("cloud", "lavender-soft", "🔔", "Nhạc tập hợp", "marimba-up"),
    payload: {
      studio: "music-pad",
      prompt_vi:
        "Bé tự tạo giai điệu nhỏ để gọi các bạn vào vòng tròn họp lớp nhé!",
      palette_tokens: ["warm-sun", "meadow-green", "sky-blue"],
      completion_message_vi:
        "Bé đã sáng tác giai điệu thật chăm chú, cả lớp đang vào vòng tròn!",
      notes: [
        {
          note_key: "note-do",
          label_vi: "Nốt đô",
          pitch: "do",
          octave: 4,
          palette_token: "warm-sun",
        },
        {
          note_key: "note-mi",
          label_vi: "Nốt mi",
          pitch: "mi",
          octave: 4,
          palette_token: "meadow-green",
        },
        {
          note_key: "note-sol",
          label_vi: "Nốt son",
          pitch: "sol",
          octave: 4,
          palette_token: "sky-blue",
        },
      ],
      rhythm_pads: [
        { pad_key: "pad-clap", label_vi: "Vỗ tay", cue: "tap-wood" },
        { pad_key: "pad-drum", label_vi: "Trống nhỏ", cue: "drum-warm" },
      ],
    },
  },
  {
    key: "choi-school-real-world-class-meeting",
    title_vi: "Họp lớp nhỏ ở nhà",
    summary_vi:
      "Cả nhà ngồi vòng tròn 8 phút, mỗi người nói một ý kiến và cùng chọn việc nhà tuần này.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "p4c-tokkatsu",
    age_stage: "choi-4-5",
    disposition_keys: ["empathy-agency", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 8,
    cognitive_load: load(3, 1, 3, 2),
    fallback: fb("heart", "coral-peach", "🗣️", "Họp lớp nhỏ ở nhà"),
    payload: {
      duration_minutes: 8,
      materials: [
        "Một tờ giấy lớn và bút màu",
        "Một vật nhỏ để người cầm được quyền nói, như gấu bông hoặc quả bóng mềm",
      ],
      steps: [
        "Cả nhà ngồi thành vòng tròn, đưa vật nhỏ cho bé để bé mở đầu cuộc họp.",
        "Truyền vật nhỏ lần lượt, ai cầm thì nói một việc muốn làm tuần này, bé giúp vẽ hình việc đó lên giấy.",
        "Cùng đọc lại bảng việc, hỏi bé xem cả nhà thấy ổn chưa rồi vỗ tay kết thúc họp.",
      ],
      taiwa_questions: [
        "Bé muốn nhận việc nào trong tuần này?",
        "Nếu có hai người cùng muốn một việc, mình làm thế nào cho cả hai đều vui?",
      ],
      fallback: fb("star", "sky-blue", "🗒️", "Minh họa họp lớp nhỏ"),
    },
  },

  // ───────── Lá 5–6 · Vai trò trong lớp và từ vựng (login) ─────────
  {
    key: "prek-school-explore-class-roles",
    title_vi: "Các vai trò trong lớp",
    summary_vi:
      "Bé tìm hiểu bốn vai trò: lớp trưởng, tổ trưởng, bạn trực nhật và bạn phụ trách thư viện.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "world-culture",
    strand_key: "school-community",
    age_stage: "pre-k-5-6",
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: load(4, 2, 2, 2),
    fallback: fb("star", "warm-sun", "🧑‍🏫", "Vai trò trong lớp"),
    payload: {
      cards: [
        card(
          "role-class-lead",
          "Lớp trưởng",
          "Lớp trưởng nhắc cả lớp xếp hàng và đại diện lớp chào khách.",
          "Mỗi tuần, lớp có thể chọn một bạn khác nhau làm lớp trưởng để ai cũng có cơ hội thử.",
          "Hỏi bé: bạn nào hợp làm lớp trưởng? Nhắc bé nói lý do, không chọn theo đúng hay sai.",
          fb("star", "warm-sun", "🌟", "Lớp trưởng", "bell-happy")
        ),
        card(
          "role-team-lead",
          "Tổ trưởng",
          "Tổ trưởng nhắc cả tổ cùng giữ gọn bàn và chia việc.",
          "Tổ trưởng không ra lệnh mà cùng cả tổ bàn xem ai làm việc gì.",
          "Hỏi bé: nếu bé là tổ trưởng, bé sẽ hỏi các bạn điều gì trước?",
          fb("diamond", "sky-blue", "🧑‍🤝‍🧑", "Tổ trưởng", "chime-soft")
        ),
        card(
          "role-duty-helper",
          "Bạn trực nhật",
          "Bạn trực nhật lau bàn, tưới cây, giúp lớp sạch đẹp.",
          "Việc trực nhật được thay phiên để bạn nào cũng biết chăm lớp mình.",
          "Hỏi bé: tuần này bé làm được việc gì để giúp lớp, dù chỉ là việc nhỏ?",
          fb("leaf", "meadow-green", "🧹", "Bạn trực nhật", "tap-wood")
        ),
        card(
          "role-library-helper",
          "Bạn phụ trách sách",
          "Bạn phụ trách sách xếp sách ngay ngắn và nhắc bạn cất lại.",
          "Một góc sách gọn gàng giúp các bạn dễ tìm cuốn mình thích.",
          "Cho bé thử xếp ba cuốn sách thẳng hàng rồi hỏi bé thấy thế nào.",
          fb(
            "rounded-square",
            "lavender-soft",
            "📚",
            "Bạn phụ trách sách",
            "marimba-up"
          )
        ),
      ],
    },
  },
  {
    key: "prek-school-literacy-blend-lop",
    title_vi: "Ghép vần: l + ớp",
    summary_vi: "Bé nghe từng mảnh âm rồi ghép thành tiếng “lớp” của lớp học.",
    kind: "literacy-trace",
    phase: "play-create",
    domain_key: "vietnamese-language",
    strand_key: "syllable-blending",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "persistence"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: load(4, 2, 3, 3),
    fallback: fb("rounded-square", "meadow-green", "🧩", "Ghép vần lớp"),
    payload: {
      mode: "syllable-blend",
      target_grapheme: "lớp",
      spoken_phoneme: "lớp",
      prompt_vi:
        "Bé chạm hai mảnh “l” và “ớp” đặt vào hai ô để ghép thành tiếng nhé!",
      example_words: [
        {
          word: "lớp",
          spoken_text: "lớp học",
          fallback: fb("circle", "sky-blue", "🏫", "lớp"),
        },
      ],
      success_feedback_vi: "Bé đã ghép thật chăm chú thành “lớp”!",
      gentle_hint_vi: "Không sao đâu, mình nghe lại rồi thử lần nữa nhé!",
      blend: {
        onset: "l",
        spoken_onset: "lờ",
        rime: "ớp",
        spoken_rime: "ớp",
        result: "lớp",
        spoken_result: "lớp",
      },
      distractor_parts: [
        { text: "b", spoken_text: "bờ" },
        { text: "ạn", spoken_text: "ạn" },
      ],
    },
  },
  {
    key: "prek-school-literacy-tone-ban",
    title_vi: "Nghe dấu nặng trong “bạn”",
    summary_vi: "Bé nghe tiếng “bạn” và chọn đúng tiếng có dấu nặng.",
    kind: "literacy-trace",
    phase: "play-create",
    domain_key: "vietnamese-language",
    strand_key: "vietnamese-letters-tones",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "persistence"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: load(6, 2, 2, 3),
    fallback: fb("rounded-square", "coral-peach", "🎵", "Nghe dấu nặng"),
    payload: {
      mode: "tone-mark",
      target_grapheme: "bạn",
      spoken_phoneme: "bạn",
      base_syllable: "ban",
      prompt_vi: "Bé nghe tiếng “bạn” rồi chọn đúng tiếng có dấu nặng nhé!",
      example_words: [
        {
          word: "bạn",
          spoken_text: "bạn thân",
          fallback: fb("circle", "warm-sun", "🧒", "bạn"),
        },
      ],
      success_feedback_vi: "Bé đã nghe thật chăm chú dấu nặng!",
      gentle_hint_vi: "Không sao đâu, mình nghe lại rồi thử lần nữa nhé!",
      choices: [
        {
          choice_key: "tone-ngang",
          grapheme: "ban",
          spoken_text: "ban",
          is_target: false,
        },
        {
          choice_key: "tone-sac",
          grapheme: "bán",
          spoken_text: "bán",
          is_target: false,
        },
        {
          choice_key: "tone-huyen",
          grapheme: "bàn",
          spoken_text: "bàn",
          is_target: false,
        },
        {
          choice_key: "tone-hoi",
          grapheme: "bản",
          spoken_text: "bản",
          is_target: false,
        },
        {
          choice_key: "tone-nang",
          grapheme: "bạn",
          spoken_text: "bạn",
          is_target: true,
        },
      ],
    },
  },
  {
    key: "prek-school-real-world-duty-roster",
    title_vi: "Lập bảng trực nhật tuần",
    summary_vi:
      "Bé cùng người lớn lập bảng trực nhật cho cả tuần và tự chọn việc phù hợp với mình.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "thinking-ef",
    strand_key: "planning-steps",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "reflectiveness", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 10,
    cognitive_load: load(5, 2, 4, 3),
    fallback: fb("star", "sky-blue", "📆", "Bảng trực nhật tuần"),
    payload: {
      duration_minutes: 10,
      materials: [
        "Một tờ giấy khổ lớn chia thành bảng ngày trong tuần",
        "Bút màu và vài hình dán nhỏ",
        "Danh sách 3 việc nhỏ của lớp hoặc của nhà",
      ],
      steps: [
        "Cùng bé nêu 3 việc nhỏ cần làm trong tuần như tưới cây, lau bàn, xếp giày, rồi vẽ mỗi việc một hình.",
        "Cho bé tự chọn ngày và việc cho mỗi thành viên, bạn chỉ gợi ý để mọi người đều có việc.",
        "Treo bảng ở chỗ dễ thấy và hẹn cuối tuần cùng nhìn lại: việc nào đã làm xong, việc nào muốn đổi.",
      ],
      taiwa_questions: [
        "Bé chọn việc gì cho mình và vì sao?",
        "Nếu có việc khó, bé sẽ nhờ ai giúp?",
        "Tuần sau bé muốn đổi việc nào cho vui hơn?",
      ],
      fallback: fb("diamond", "warm-sun", "📆", "Minh họa bảng trực nhật"),
    },
  },
];

export const SCHOOL_FRIENDS_TOKKATSU_UNITS: readonly LearningUnit[] = [
  {
    key: "toddler-school-hello-class",
    title_vi: "Chào Lớp Mới Của Bé",
    summary_vi:
      "Bé 2–3 tuổi làm quen cô giáo, ghế nhỏ và giá cặp, tìm bạn đang vẫy tay chào, rồi tập tự cất cặp.",
    theme_key: "school-friends-tokkatsu",
    age_stage: "toddler-2-3",
    primary_domain_key: "world-culture",
    domain_keys: ["world-culture", "thinking-ef", "sel-life-skills"],
    disposition_keys: ["curiosity", "empathy-agency", "persistence"],
    access_tier: "free",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-school-explore-classroom",
      "toddler-school-think-pick-friend",
      "toddler-school-real-world-put-bag",
    ],
    adult_guidance_vi:
      "Ngồi cạnh bé, chờ bé chạm và nói theo nhịp chậm; không giục bé, nếu bé chưa muốn cất cặp thì cùng làm với bé.",
    fallback: fb("house", "sand-cream", "🏫", "Chào Lớp Mới Của Bé"),
  },
  {
    key: "toddler-school-friend-hello",
    title_vi: "Bạn Nhỏ Của Bé",
    summary_vi:
      "Bé 2–3 tuổi tập vẫy tay, nắm tay, nghe vè chào bạn và đưa đồ chơi cho bạn.",
    theme_key: "school-friends-tokkatsu",
    age_stage: "toddler-2-3",
    primary_domain_key: "world-culture",
    domain_keys: ["world-culture", "vietnamese-language", "sel-life-skills"],
    disposition_keys: ["empathy-agency", "multiliteracy"],
    access_tier: "login",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-school-explore-friends",
      "toddler-school-rhyme-hello-friend",
      "toddler-school-real-world-share-toy",
    ],
    adult_guidance_vi:
      "Cùng bé vẫy tay, chào và cười; bé chưa muốn đưa đồ chơi cũng không sao, hãy chờ và khen khi bé thử.",
    fallback: fb("heart", "berry-rose", "🧒", "Bạn Nhỏ Của Bé"),
  },
  {
    key: "mam-school-little-helper",
    title_vi: "Bạn Nhỏ Trực Nhật",
    summary_vi:
      "Bé Mầm khám phá các việc nhỏ ở lớp rồi ghép mỗi việc với đồ dùng của nó.",
    theme_key: "school-friends-tokkatsu",
    age_stage: "mam-3-4",
    primary_domain_key: "world-culture",
    domain_keys: ["world-culture", "thinking-ef", "sel-life-skills"],
    disposition_keys: ["curiosity", "persistence", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 7,
    activity_keys: [
      "mam-school-explore-class-jobs",
      "mam-school-think-pair-job-tool",
    ],
    adult_guidance_vi:
      "Cho bé tự chọn việc muốn thử và khen sự cố gắng thay vì kết quả; hỏi từng câu một và chờ bé trả lời.",
    fallback: fb("rounded-square", "meadow-green", "🧹", "Bạn Nhỏ Trực Nhật"),
  },
  {
    key: "mam-school-draw-wipe-table",
    title_vi: "Vẽ Chỗ Ngồi Và Lau Bàn Giúp Lớp",
    summary_vi:
      "Bé Mầm vẽ chỗ ngồi của mình cùng các bạn rồi tập lau bàn giúp lớp bằng khăn khô.",
    theme_key: "school-friends-tokkatsu",
    age_stage: "mam-3-4",
    primary_domain_key: "sel-life-skills",
    domain_keys: ["sel-life-skills", "visual-arts", "world-culture"],
    disposition_keys: ["creativity", "persistence", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 10,
    activity_keys: [
      "mam-school-creative-draw-my-seat",
      "mam-school-real-world-wipe-table",
    ],
    adult_guidance_vi:
      "Để bé tự vẽ theo ý mình, không có đúng hay sai; khi lau bàn hãy khen sự cố gắng thay vì kết quả và chờ bé tự làm.",
    fallback: fb(
      "rounded-square",
      "meadow-green",
      "🖍️",
      "Vẽ Chỗ Ngồi Và Lau Bàn"
    ),
  },
  {
    key: "choi-school-rules-and-duties",
    title_vi: "Nội Quy Và Phân Công Của Lớp Chồi",
    summary_vi:
      "Bé Chồi tìm hiểu nội quy lớp, phân loại việc đầu giờ và cuối buổi, làm bảng trực nhật và được ghi nhận việc bé làm.",
    theme_key: "school-friends-tokkatsu",
    age_stage: "choi-4-5",
    primary_domain_key: "world-culture",
    domain_keys: ["world-culture", "mathematics", "visual-arts"],
    disposition_keys: ["curiosity", "persistence", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 15,
    activity_keys: [
      "choi-school-explore-class-rules",
      "choi-school-think-sort-duties",
      "choi-school-creative-duty-board",
      "choi-school-milestone-class-duty",
    ],
    adult_guidance_vi:
      "Để bé tự nói vì sao lớp cần nội quy; phần quan sát cuối cùng là ghi chú cho người lớn, không dùng để so sánh hay chấm điểm bé.",
    fallback: fb("star", "sky-blue", "📋", "Nội Quy Và Phân Công"),
  },
  {
    key: "choi-school-class-meeting",
    title_vi: "Họp Lớp Cùng Nhau",
    summary_vi:
      "Bé Chồi nghe chuyện họp lớp rồi sắp xếp các việc buổi sáng ở lớp theo thứ tự.",
    theme_key: "school-friends-tokkatsu",
    age_stage: "choi-4-5",
    primary_domain_key: "sel-life-skills",
    domain_keys: ["sel-life-skills", "vietnamese-language", "thinking-ef"],
    disposition_keys: ["empathy-agency", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 11,
    activity_keys: [
      "choi-school-story-class-meeting",
      "choi-school-think-sequence-morning",
    ],
    adult_guidance_vi:
      "Sau truyện, hỏi bé vì sao lớp cần họp rồi chờ bé tự kể thứ tự các việc buổi sáng.",
    fallback: fb("cloud", "lavender-soft", "🗣️", "Họp Lớp Cùng Nhau"),
  },
  {
    key: "choi-school-song-class-meeting",
    title_vi: "Nhạc Tập Hợp Và Họp Lớp Nhỏ Ở Nhà",
    summary_vi:
      "Bé Chồi sáng tác nhạc tập hợp rồi cùng gia đình tổ chức một buổi họp lớp nhỏ ở nhà.",
    theme_key: "school-friends-tokkatsu",
    age_stage: "choi-4-5",
    primary_domain_key: "sel-life-skills",
    domain_keys: ["sel-life-skills", "music-rhythm", "vietnamese-language"],
    disposition_keys: ["empathy-agency", "reflectiveness", "creativity"],
    access_tier: "standard",
    estimated_minutes: 14,
    activity_keys: [
      "choi-school-creative-gathering-song",
      "choi-school-real-world-class-meeting",
    ],
    adult_guidance_vi:
      "Trong họp lớp nhỏ, mọi ý kiến của bé đều được lắng nghe; dùng vật cầm nói để bé hiểu mỗi người nói đến lượt mình.",
    fallback: fb("cloud", "lavender-soft", "🎵", "Nhạc Tập Hợp Và Họp Lớp"),
  },
  {
    key: "prek-school-class-roles-vocab",
    title_vi: "Vai Trò Trong Lớp Và Từ Của Lớp Học",
    summary_vi:
      "Bé Lá tìm hiểu vai trò lớp trưởng, tổ trưởng, bạn trực nhật; ghép vần “lớp”, nghe dấu nặng “bạn” và lập bảng trực nhật tuần.",
    theme_key: "school-friends-tokkatsu",
    age_stage: "pre-k-5-6",
    primary_domain_key: "world-culture",
    domain_keys: ["world-culture", "vietnamese-language", "thinking-ef"],
    disposition_keys: ["multiliteracy", "persistence", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 25,
    activity_keys: [
      "prek-school-explore-class-roles",
      "prek-school-literacy-blend-lop",
      "prek-school-literacy-tone-ban",
      "prek-school-real-world-duty-roster",
    ],
    adult_guidance_vi:
      "Đọc to âm mẫu cùng bé và khen sự cố gắng; để bé tự chọn việc trong bảng trực nhật, không ép làm đúng ngay.",
    fallback: fb("star", "warm-sun", "🧑‍🏫", "Vai Trò Trong Lớp"),
  },
];
