import type {
  Activity,
  InquiryDialogueActivity,
  MilestoneCheckActivity,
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
  audio_cue: FallbackAudioCue = "breeze-gentle"
): ActivityFallback {
  return { svg_shape, palette_token, symbol, label, audio_cue };
}

const INQUIRY_BASE = {
  kind: "inquiry-dialogue",
  phase: "apply-reflect",
  access_tier: "login",
} as const;

const MILESTONE_BASE = {
  kind: "milestone-check",
  phase: "apply-reflect",
  access_tier: "login",
} as const;

const INQUIRY_SAMPLES: readonly InquiryDialogueActivity[] = [
  {
    ...INQUIRY_BASE,
    key: "mam-inquiry-taking-turns",
    title_vi: "Chờ đến lượt mình",
    summary_vi:
      "Bé và người lớn cùng trò chuyện về cảm giác khi phải chờ đến lượt chơi.",
    domain_key: "sel-life-skills",
    strand_key: "emotion-regulation",
    age_stage: "mam-3-4",
    disposition_keys: ["empathy-agency"],
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 1,
    },
    fallback: fb("heart", "coral-peach", "💬", "Chờ đến lượt mình"),
    payload: {
      scenario_vi:
        "Bạn Na và bạn Nam cùng đứng chờ chơi cầu trượt, nhưng phía trước còn nhiều bạn.",
      focus: "sel",
      scene_symbols: ["🛝", "👧", "👦"],
      open_questions: [
        "Bé nghĩ bạn Na đang cảm thấy thế nào khi phải chờ?",
        "Trong lúc chờ, bạn Na có thể làm gì cho vui?",
        "Khi chờ đến lượt mình, bé đã làm gì?",
      ],
      thought_starters: ["Hít thở thật sâu", "Đếm cùng bạn", "Hát nho nhỏ"],
      adult_facilitation_tip_vi:
        "Gọi tên cảm xúc của bé (bé hơi sốt ruột nhỉ), không vội đưa lời khuyên; chấp nhận mọi câu trả lời của bé.",
      closing_message_vi:
        "Cảm ơn bé đã kể! Chờ đợi đôi khi khó, và bé đã có cách của riêng mình.",
    },
  },
  {
    ...INQUIRY_BASE,
    key: "choi-inquiry-one-toy-two-friends",
    title_vi: "Một món đồ chơi, hai người bạn",
    summary_vi:
      "Đối thoại mở P4C: khi hai bạn cùng muốn một món đồ chơi, mình có thể làm gì?",
    domain_key: "sel-life-skills",
    strand_key: "p4c-tokkatsu",
    age_stage: "choi-4-5",
    disposition_keys: ["empathy-agency", "reflectiveness"],
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 3,
      difficulty: 2,
    },
    fallback: fb(
      "heart",
      "lavender-soft",
      "🚒",
      "Một món đồ chơi, hai người bạn"
    ),
    payload: {
      scenario_vi:
        "Ở góc đồ chơi chỉ còn một chiếc xe cứu hỏa mà cả hai bạn đều muốn chơi ngay.",
      focus: "p4c",
      scene_symbols: ["🚒", "🧒", "🧒🏽"],
      open_questions: [
        "Theo bé, có những cách nào để cả hai bạn đều thấy vui?",
        "Nếu bé là người đến sau, bé sẽ nói gì với bạn?",
        "Vì sao nhiều khi mình muốn giữ một món đồ chơi cho riêng mình?",
      ],
      thought_starters: [
        "Chơi luân phiên theo đồng hồ cát",
        "Cùng đóng vai lái xe và lính cứu hỏa",
        "Nhờ cô giáo giúp",
      ],
      adult_facilitation_tip_vi:
        "Lắng nghe trọn vẹn ý kiến của bé, hỏi thêm vì sao thay vì đánh giá; không áp đặt một đáp án đúng duy nhất.",
      closing_message_vi:
        "Cảm ơn bé đã chia sẻ suy nghĩ của mình. Có nhiều cách hay để cùng chơi nhé!",
    },
  },
  {
    ...INQUIRY_BASE,
    key: "choi-inquiry-show-tell-tet",
    title_vi: "Kể về điều bé thích ngày Tết",
    summary_vi:
      "Show and Tell: bé kể về món đồ hay khoảnh khắc yêu thích trong dịp Tết.",
    domain_key: "world-culture",
    strand_key: "vietnam-world-heritage",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "multiliteracy"],
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 3,
      difficulty: 2,
    },
    fallback: fb("sun", "warm-sun", "🧧", "Kể về điều bé thích ngày Tết"),
    payload: {
      scenario_vi:
        "Bé hãy nhớ lại ngày Tết nhà mình: có những món đồ, món ăn và người thân nào?",
      focus: "show-tell",
      scene_symbols: ["🧧", "🌸", "🥮", "🎆"],
      open_questions: [
        "Điều bé thích nhất trong ngày Tết là gì?",
        "Bé kể cho mình nghe về một món đồ Tết của nhà bé nhé?",
        "Nếu mời một người bạn đến chơi Tết, bé muốn chỉ cho bạn xem gì?",
      ],
      thought_starters: ["Món ăn ngon", "Lì xì", "Hoa đào hoa mai"],
      adult_facilitation_tip_vi:
        "Cho bé tự chọn món đồ hoặc hình để kể; chờ bé nói xong rồi mới hỏi thêm, khen sự cố gắng kể chứ không sửa câu chữ.",
      closing_message_vi: "Cảm ơn bé đã kể! Câu chuyện của bé thật đáng yêu.",
    },
  },
  {
    ...INQUIRY_BASE,
    key: "prek-inquiry-real-or-ai",
    title_vi: "Bức tranh này từ đâu ra?",
    summary_vi:
      "Đối thoại mở về hình ảnh: ai làm ra bức tranh, người vẽ hay máy tạo ra?",
    domain_key: "sel-life-skills",
    strand_key: "digital-ai-literacy",
    age_stage: "pre-k-5-6",
    disposition_keys: ["reflectiveness", "multiliteracy"],
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 3,
      difficulty: 2,
    },
    fallback: fb("star", "sky-blue", "🖼️", "Bức tranh này từ đâu ra?"),
    payload: {
      scenario_vi:
        "Bạn Minh cho bé xem một bức tranh con rồng rất đẹp và nói rằng chiếc máy tính đã vẽ nó.",
      focus: "media-literacy",
      scene_symbols: ["🖼️", "🐉", "💻", "🎨"],
      open_questions: [
        "Theo bé, ai hoặc cái gì có thể làm ra một bức tranh?",
        "Bé thấy bức tranh do người vẽ và do máy tạo ra có gì giống và khác nhau?",
        "Nếu không chắc một hình ảnh từ đâu ra, bé có thể hỏi ai?",
      ],
      thought_starters: [
        "Người dùng bút màu",
        "Máy cần có người ra lệnh",
        "Hỏi bố mẹ hoặc cô giáo",
      ],
      adult_facilitation_tip_vi:
        "Không cần đưa kết luận đúng sai; khuyến khích bé quan sát chi tiết và đặt câu hỏi, nhắc bé rằng hỏi người lớn tin cậy luôn là ý hay.",
      closing_message_vi:
        "Cảm ơn bé đã suy nghĩ cùng mình. Biết đặt câu hỏi là một siêu năng lực!",
    },
  },
  {
    ...INQUIRY_BASE,
    access_tier: "standard",
    key: "prek-inquiry-folk-rhymes",
    title_vi: "Bé kể về bài đồng dao yêu thích",
    summary_vi:
      "Show and Tell: bé kể về bài đồng dao mình thích và vì sao mình thích.",
    domain_key: "vietnamese-language",
    strand_key: "folk-rhymes-phonics",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "curiosity"],
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 1,
    },
    fallback: fb("cloud", "warm-sun", "🪁", "Bài đồng dao yêu thích"),
    payload: {
      scenario_vi:
        "Cả nhà vừa cùng đọc đồng dao Rồng rắn lên mây và vỗ tay theo nhịp.",
      focus: "show-tell",
      scene_symbols: ["🐉", "👏", "🎶"],
      open_questions: [
        "Bé thích nhất câu nào trong bài đồng dao?",
        "Bé hay đọc bài đồng dao này cùng ai, kể cho mình nghe nhé?",
        "Nếu dạy bài đồng dao cho một bạn mới, bé sẽ dạy thế nào?",
      ],
      thought_starters: ["Câu có vần vui tai", "Lúc cả nhà vỗ tay", "Con rồng"],
      adult_facilitation_tip_vi:
        "Để bé chọn câu mình thích và đọc lại theo cách của bé; chờ bé nói xong rồi mới hỏi thêm.",
      closing_message_vi:
        "Cảm ơn bé đã kể về bài đồng dao mình thích. Đồng dao thật vui nhé!",
    },
  },
];

function levels(
  not_yet_vi: string,
  with_prompt_vi: string,
  confident_vi: string
): MilestoneCheckActivity["payload"]["observations"][number]["levels"] {
  return { not_yet_vi, with_prompt_vi, confident_vi };
}

const MILESTONE_SAMPLES: readonly MilestoneCheckActivity[] = [
  {
    ...MILESTONE_BASE,
    key: "mam-milestone-self-care",
    title_vi: "Quan sát tự phục vụ của bé",
    summary_vi:
      "Người lớn ghi nhận nhẹ nhàng bé đã tự làm được gì trong sinh hoạt.",
    domain_key: "sel-life-skills",
    strand_key: "montessori-self-care",
    age_stage: "mam-3-4",
    disposition_keys: ["persistence"],
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 2,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("leaf", "meadow-green", "📝", "Quan sát tự phục vụ"),
    payload: {
      domain_context_vi:
        "Quan sát vài hành vi tự phục vụ quen thuộc trong tuần qua. Chỉ để bố mẹ theo dõi, không dùng để so sánh hay chấm điểm bé.",
      observations: [
        {
          observation_key: "put-away-toys",
          behavior_vi: "Bé cất đồ chơi vào đúng chỗ sau khi chơi.",
          levels: levels(
            "Chưa thấy bé tự cất đồ chơi.",
            "Bé cất khi có người lớn nhắc hoặc cùng làm.",
            "Bé tự cất đồ chơi mà không cần nhắc."
          ),
        },
        {
          observation_key: "wash-hands-steps",
          behavior_vi: "Bé rửa tay theo các bước quen thuộc.",
          levels: levels(
            "Chưa thấy bé tự rửa tay.",
            "Bé rửa tay khi có người lớn hướng dẫn từng bước.",
            "Bé tự rửa tay đủ các bước."
          ),
        },
      ],
    },
  },
  {
    ...MILESTONE_BASE,
    key: "choi-milestone-planning",
    title_vi: "Quan sát lập kế hoạch nhỏ",
    summary_vi: "Ghi nhận bé sắp xếp việc theo thứ tự khi chơi và sinh hoạt.",
    domain_key: "thinking-ef",
    strand_key: "planning-steps",
    age_stage: "choi-4-5",
    disposition_keys: ["persistence", "reflectiveness"],
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 2,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("star", "lavender-soft", "📝", "Quan sát lập kế hoạch"),
    payload: {
      domain_context_vi:
        "Quan sát cách bé sắp xếp một việc nhỏ theo trình tự. Mức quan sát chỉ mang tính định tính, bé chưa cần làm được ở mọi tình huống.",
      observations: [
        {
          observation_key: "tell-next-step",
          behavior_vi:
            "Bé nói được bước tiếp theo khi làm một việc quen thuộc.",
          levels: levels(
            "Chưa thấy bé nói được bước tiếp theo.",
            "Bé nói được bước tiếp theo khi người lớn gợi ý bằng câu hỏi.",
            "Bé tự nói và làm theo bước tiếp theo."
          ),
        },
        {
          observation_key: "prepare-before-play",
          behavior_vi: "Bé chuẩn bị đồ dùng cần thiết trước khi bắt đầu chơi.",
          levels: levels(
            "Chưa thấy bé tự chuẩn bị đồ dùng.",
            "Bé chuẩn bị khi người lớn nhắc nhẹ.",
            "Bé tự chuẩn bị đầy đủ trước khi chơi."
          ),
        },
      ],
    },
  },
  {
    ...MILESTONE_BASE,
    key: "prek-milestone-calm-down",
    title_vi: "Quan sát điều hòa cảm xúc",
    summary_vi: "Ghi nhận cách bé tự bình tĩnh lại khi có cảm xúc mạnh.",
    domain_key: "sel-life-skills",
    strand_key: "emotion-regulation",
    age_stage: "pre-k-5-6",
    disposition_keys: ["empathy-agency", "persistence"],
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("heart", "berry-rose", "📝", "Quan sát điều hòa cảm xúc"),
    payload: {
      domain_context_vi:
        "Quan sát cách bé gọi tên và xử lý cảm xúc mạnh trong những tình huống gần đây. Đây là ghi chú để bố mẹ đồng hành, không phải bài kiểm tra.",
      observations: [
        {
          observation_key: "name-feeling",
          behavior_vi: "Bé gọi được tên cảm xúc của mình (giận, buồn, sợ...).",
          levels: levels(
            "Chưa thấy bé gọi tên cảm xúc.",
            "Bé gọi tên cảm xúc khi người lớn hỏi hoặc gợi ý.",
            "Bé tự nói ra cảm xúc của mình."
          ),
        },
        {
          observation_key: "calm-with-breathing",
          behavior_vi: "Bé dùng cách bình tĩnh quen thuộc như hít thở sâu.",
          levels: levels(
            "Chưa thấy bé dùng cách bình tĩnh nào.",
            "Bé dùng cách bình tĩnh khi có người lớn nhắc.",
            "Bé tự dùng cách bình tĩnh khi cảm xúc mạnh."
          ),
        },
        {
          observation_key: "ask-for-help",
          behavior_vi: "Bé biết nhờ người lớn giúp khi chưa tự xử lý được.",
          levels: levels(
            "Chưa thấy bé nhờ giúp đỡ.",
            "Bé nhờ giúp sau khi người lớn mở lời hỏi.",
            "Bé chủ động nhờ giúp khi cần."
          ),
        },
      ],
    },
  },
  {
    ...MILESTONE_BASE,
    // Gói Tiêu chuẩn: phủ ca TierLocked khi user gói đăng nhập ghi quan sát.
    access_tier: "standard",
    key: "prek-milestone-folk-rhymes",
    title_vi: "Quan sát đồng dao và nhịp điệu",
    summary_vi:
      "Ghi nhận bé nghe, nhớ và đọc theo đồng dao quen thuộc trong tuần qua.",
    domain_key: "vietnamese-language",
    strand_key: "folk-rhymes-phonics",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy"],
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 2,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("cloud", "warm-sun", "📝", "Quan sát đồng dao"),
    payload: {
      domain_context_vi:
        "Quan sát cách bé đón nhận đồng dao trong những lần chơi gần đây. Ghi chú chỉ để bố mẹ đồng hành, không dùng để so sánh hay chấm điểm.",
      observations: [
        {
          observation_key: "recite-rhyme-lines",
          behavior_vi: "Bé đọc theo được vài câu đồng dao quen thuộc.",
          levels: levels(
            "Chưa thấy bé đọc theo câu đồng dao nào.",
            "Bé đọc theo khi người lớn đọc cùng hoặc gợi vần.",
            "Bé tự đọc được vài câu đồng dao."
          ),
        },
        {
          observation_key: "clap-rhyme-beat",
          behavior_vi: "Bé gõ phách theo nhịp của đồng dao.",
          levels: levels(
            "Chưa thấy bé gõ phách theo nhịp.",
            "Bé gõ phách khi có người lớn gõ cùng.",
            "Bé tự gõ phách đều theo nhịp."
          ),
        },
      ],
    },
  },
];

export const REFLECTIVE_SAMPLE_ACTIVITIES: readonly Activity[] = [
  ...INQUIRY_SAMPLES,
  ...MILESTONE_SAMPLES,
];
