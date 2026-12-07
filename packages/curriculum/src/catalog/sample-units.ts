import type { LearningUnit } from "#src/schema/activity";

export const SAMPLE_UNITS: readonly LearningUnit[] = [
  // 4 FREE units covering all 4 age stages (each has explore-card + real-world)
  {
    key: "toddler-family-sounds",
    title_vi: "Tiếng Gọi Yêu Thương Trong Nhà Bé",
    summary_vi:
      "Nhịp học–chơi dịu dàng cho bé 2–3 tuổi: chạm nghe gọi tên người thân và thực hành chiếc ôm ấm áp cùng bố mẹ.",
    theme_key: "family-home",
    age_stage: "toddler-2-3",
    primary_domain_key: "vietnamese-language",
    domain_keys: ["vietnamese-language", "sel-life-skills"],
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "free",
    estimated_minutes: 6,
    activity_keys: [
      "toddler-family-explore-card",
      "toddler-family-hug-real-world",
    ],
    adult_guidance_vi:
      "Ngồi cạnh bé, giữ nhịp chạm thật chậm để bé nhìn miệng người lớn phát âm rồi mới chuyển sang trò chơi chiếc ôm.",
    fallback: {
      svg_shape: "house",
      palette_token: "coral-peach",
      symbol: "🏠",
      label: "Ngôi nhà yêu thương 2–3 tuổi",
      audio_cue: "chime-soft",
    },
  },
  {
    key: "mam-animals-voices",
    title_vi: "Lắng Nghe Tiếng Kêu Bạn Động Vật",
    summary_vi:
      "Bé 3–4 tuổi khám phá 4 bạn động vật thân quen rồi vận động bắt chước dáng đi và nhịp điệu ngoài màn hình.",
    theme_key: "animals-around",
    age_stage: "mam-3-4",
    primary_domain_key: "science-steam",
    domain_keys: ["science-steam", "music-rhythm"],
    disposition_keys: ["curiosity", "creativity", "multiliteracy"],
    access_tier: "free",
    estimated_minutes: 9,
    activity_keys: ["mam-animals-explore-card", "mam-animals-move-real-world"],
    adult_guidance_vi:
      "Khuyến khích bé vừa chạm nghe vừa bắt chước âm thanh, sau đó rời màn hình chơi vũ điệu động vật cùng cả nhà.",
    fallback: {
      svg_shape: "circle",
      palette_token: "meadow-green",
      symbol: "🐾",
      label: "Bạn động vật quanh bé 3–4 tuổi",
      audio_cue: "marimba-up",
    },
  },
  {
    key: "choi-water-float-sink",
    title_vi: "Bí Mật Vật Chìm Hay Nổi?",
    summary_vi:
      "Bé 4–5 tuổi dự đoán hiện tượng chìm–nổi qua thẻ khám phá rồi tự tay làm thí nghiệm chậu nước STEAM.",
    theme_key: "water-weather-nature",
    age_stage: "choi-4-5",
    primary_domain_key: "science-steam",
    domain_keys: ["science-steam", "thinking-ef"],
    disposition_keys: ["curiosity", "growth-mindset", "reflectiveness"],
    access_tier: "free",
    estimated_minutes: 13,
    activity_keys: ["choi-water-explore-card", "choi-water-lab-real-world"],
    adult_guidance_vi:
      "Luôn để bé nói lời dự đoán trước khi thả vật vào nước; đón nhận dự đoán sai như một phát hiện khoa học thú vị.",
    fallback: {
      svg_shape: "wave",
      palette_token: "sky-blue",
      symbol: "💧",
      label: "Thí nghiệm nước chìm nổi 4–5 tuổi",
      audio_cue: "breeze-gentle",
    },
  },
  {
    key: "prek-vietnamese-letters-garden",
    title_vi: "Khu Vườn Chữ Cái & Hạt Mầm Đầu Tiên",
    summary_vi:
      "Hành trang vào lớp 1 cho bé 5–6 tuổi: ghép chữ cái đầu với bộ phận cây xanh và gieo hạt đậu xanh theo dõi 5 ngày.",
    theme_key: "plants-garden",
    age_stage: "pre-k-5-6",
    primary_domain_key: "vietnamese-language",
    domain_keys: ["vietnamese-language", "mathematics", "science-steam"],
    disposition_keys: ["persistence", "multiliteracy", "reflectiveness"],
    access_tier: "free",
    estimated_minutes: 16,
    activity_keys: ["prek-garden-explore-card", "prek-sprout-jar-real-world"],
    adult_guidance_vi:
      "Gợi ý bé phát âm rõ chữ cái đầu của từng bộ phận cây và kiên trì quan sát lọ hạt đậu xanh vào mỗi buổi sáng.",
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌱",
      label: "Khu vườn chữ cái 5–6 tuổi",
      audio_cue: "bell-happy",
    },
  },

  // 4 LOCKED units covering login, standard, premium for paywall/strip testing
  {
    key: "mam-body-senses-login",
    title_vi: "Năm Giác Quan Kỳ Diệu Của Bé",
    summary_vi:
      "Bài mở sau đăng nhập miễn phí: khám phá mắt nhìn, tai nghe và trò chơi túi bí mật xúc giác.",
    theme_key: "me-body-health",
    age_stage: "mam-3-4",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "sel-life-skills"],
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 9,
    activity_keys: ["mam-senses-explore-card", "mam-senses-touch-real-world"],
    adult_guidance_vi:
      "Cùng bé gọi tên từng giác quan rồi thực hành nhận diện đồ vật bằng đôi tay khi nhắm mắt.",
    fallback: {
      svg_shape: "sun",
      palette_token: "warm-sun",
      symbol: "👀",
      label: "Năm giác quan kỳ diệu",
      audio_cue: "chime-soft",
    },
  },
  {
    key: "choi-shokuiku-veggie-standard",
    title_vi: "Hành Trình Rau Củ Từ Nông Trại Đến Bữa Ăn",
    summary_vi:
      "Trải nghiệm Thực dục Shokuiku gói Tiêu chuẩn: khám phá màu sắc dinh dưỡng và tự tay xếp đĩa cầu vồng.",
    theme_key: "food-nutrition-shokuiku",
    age_stage: "choi-4-5",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "world-culture"],
    disposition_keys: ["empathy-agency", "creativity"],
    access_tier: "standard",
    estimated_minutes: 15,
    activity_keys: [
      "choi-shokuiku-explore-card",
      "choi-shokuiku-salad-real-world",
    ],
    adult_guidance_vi:
      "Tạo không khí vui vẻ trước bữa ăn để bé tự gắp, tự trang trí và biết ơn người trồng trọt.",
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🥕",
      label: "Thực dục rau củ cầu vồng",
      audio_cue: "marimba-up",
    },
  },
  {
    key: "prek-heritage-story-standard",
    title_vi: "Đồng Dao Quê Hương & Nhịp Điệu Dân Gian",
    summary_vi:
      "Bài gói Tiêu chuẩn cho bé 5–6 tuổi: nghe đồng dao Rồng rắn lên mây và gõ nhịp phách cùng gia đình.",
    theme_key: "vietnam-heritage",
    age_stage: "pre-k-5-6",
    primary_domain_key: "vietnamese-language",
    domain_keys: ["vietnamese-language", "music-rhythm"],
    disposition_keys: ["multiliteracy", "empathy-agency"],
    access_tier: "standard",
    estimated_minutes: 14,
    activity_keys: [
      "prek-heritage-story-rhyme",
      "prek-heritage-folk-real-world",
    ],
    adult_guidance_vi:
      "Giữ nhịp gõ phách chậm rõ ràng để bé cảm nhận vần điệu dân gian trước khi tăng dần tiết tấu.",
    fallback: {
      svg_shape: "cloud",
      palette_token: "warm-sun",
      symbol: "🪁",
      label: "Đồng dao quê hương",
      audio_cue: "drum-warm",
    },
  },
  {
    key: "prek-traffic-logic-premium",
    title_vi: "Thành Phố Giao Thông & Bản Đồ An Toàn",
    summary_vi:
      "Bài gói Cao cấp cho bé 5–6 tuổi: đọc hiểu biển báo giao thông và tự lập sơ đồ đường đi an toàn tới trường.",
    theme_key: "traffic-safety",
    age_stage: "pre-k-5-6",
    primary_domain_key: "thinking-ef",
    domain_keys: ["thinking-ef", "world-culture"],
    disposition_keys: ["persistence", "creativity", "reflectiveness"],
    access_tier: "premium",
    estimated_minutes: 18,
    activity_keys: [
      "prek-traffic-explore-card",
      "prek-traffic-sign-real-world",
    ],
    adult_guidance_vi:
      "Kết hợp vẽ sơ đồ với lần đi bộ hoặc đưa đón thực tế để bé tự nhắc lại quy tắc qua đường an toàn.",
    fallback: {
      svg_shape: "diamond",
      palette_token: "coral-peach",
      symbol: "🚦",
      label: "Thành phố giao thông an toàn",
      audio_cue: "bell-happy",
    },
  },
];
