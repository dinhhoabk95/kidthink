import type { Activity } from "#src/schema/activity";

export const FREE_SAMPLE_ACTIVITIES: readonly Activity[] = [
  // 1. Toddler 2-3 (FREE) — Family Home
  {
    key: "toddler-family-explore-card",
    title_vi: "Chạm nghe tiếng gọi người thân",
    summary_vi:
      "Cùng bé chạm vào thẻ hình lớn để gọi tên Mẹ, Bố và Ông Bà theo nhịp chậm ấm áp.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "listening-following",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "free",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: {
      svg_shape: "house",
      palette_token: "coral-peach",
      symbol: "🏠",
      label: "Ngôi nhà yêu thương",
      audio_cue: "chime-soft",
    },
    payload: {
      cards: [
        {
          card_key: "family-mom",
          title: "Mẹ yêu",
          spoken_text: "Mẹ ơi! Mẹ ôm bé thật ấm áp.",
          fun_fact:
            "Giọng nói của mẹ là âm thanh quen thuộc nhất với bé từ khi còn bé xíu.",
          adult_prompt:
            'Bố mẹ hãy chỉ vào mẹ hoặc ảnh của mẹ rồi cùng bé gọi to: "Mẹ ơi!".',
          fallback: {
            svg_shape: "heart",
            palette_token: "berry-rose",
            symbol: "👩",
            label: "Thẻ hình Mẹ",
            audio_cue: "chime-soft",
          },
        },
        {
          card_key: "family-dad",
          title: "Bố khỏe",
          spoken_text: "Bố ơi! Bố chơi ú òa cùng bé nhé.",
          fun_fact:
            "Bố hay có giọng trầm ấm và đôi tay vững chãi để cõng bé đi chơi.",
          adult_prompt:
            'Hãy cùng bé chơi 1 lượt "Ú òa" ngay sau khi chạm vào thẻ này.',
          fallback: {
            svg_shape: "circle",
            palette_token: "sky-blue",
            symbol: "👨",
            label: "Thẻ hình Bố",
            audio_cue: "tap-wood",
          },
        },
        {
          card_key: "family-grandparents",
          title: "Ông bà hiền",
          spoken_text: "Ông bà ơi! Bé thơm má ông bà nào.",
          fun_fact:
            "Ông bà có rất nhiều câu chuyện và bài hát ru dịu dàng kể cho bé nghe.",
          adult_prompt:
            "Gợi ý bé vẫy tay chào hoặc gửi một nụ hôn gió tới ông bà.",
          fallback: {
            svg_shape: "sun",
            palette_token: "warm-sun",
            symbol: "👵",
            label: "Thẻ hình Ông bà",
            audio_cue: "bell-happy",
          },
        },
      ],
    },
  },
  {
    key: "toddler-family-hug-real-world",
    title_vi: "Trò chơi chiếc ôm ấm áp",
    summary_vi:
      "Hoạt động ngoài màn hình 2 phút giúp bé 2–3 tuổi gắn kết cảm xúc và nghe hiểu lời gọi.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "emotion-regulation",
    age_stage: "toddler-2-3",
    disposition_keys: ["empathy-agency", "curiosity"],
    access_tier: "free",
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 2,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: {
      svg_shape: "heart",
      palette_token: "warm-sun",
      symbol: "🤗",
      label: "Chiếc ôm gia đình",
      audio_cue: "breeze-gentle",
    },
    payload: {
      duration_minutes: 2,
      materials: [
        "Một chú gấu bông hoặc chiếc gối mềm",
        "Không gian ngồi thoải mái trên thảm",
      ],
      steps: [
        "Ngồi ngang tầm mắt bé, mở rộng vòng tay và gọi tên bé thật dịu dàng.",
        "Mời bé chạy tới ôm bố mẹ hoặc ôm bạn gấu bông trong 3 nhịp đếm chậm: một, hai, ba.",
        'Nói tên cảm xúc cùng bé: "Ôm thật ấm, con thấy vui quá!" rồi đổi vai để bé mở tay đón bố mẹ.',
      ],
      taiwa_questions: [
        "Bé thích chiếc ôm của gấu bông hay chiếc ôm của bố mẹ hơn nào?",
        "Khi buồn hoặc mệt, bé muốn được ai ôm đầu tiên?",
      ],
      fallback: {
        svg_shape: "heart",
        palette_token: "coral-peach",
        symbol: "🤗",
        label: "Minh họa chiếc ôm ấm áp",
        audio_cue: "chime-soft",
      },
    },
  },

  // 2. Mam 3-4 (FREE) — Animals Around
  {
    key: "mam-animals-explore-card",
    title_vi: "Tiếng kêu của bốn người bạn động vật",
    summary_vi:
      "Bé nghe tiếng kêu, khám phá đặc điểm thú vị và bắt chước 4 bạn động vật gần gũi.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "multiliteracy"],
    access_tier: "free",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "circle",
      palette_token: "meadow-green",
      symbol: "🐾",
      label: "Thế giới bạn động vật",
      audio_cue: "marimba-up",
    },
    payload: {
      cards: [
        {
          card_key: "animal-cat",
          title: "Mèo con",
          spoken_text: "Meo meo! Mèo con đi thật êm bằng đệm chân mềm.",
          fun_fact:
            "Mèo có bộ ria dài giúp cảm nhận khoảng trống ngay cả khi trời tối.",
          adult_prompt:
            "Đố bé bước thật nhẹ nhàng không phát tiếng động giống bạn mèo con.",
          fallback: {
            svg_shape: "circle",
            palette_token: "coral-peach",
            symbol: "🐱",
            label: "Bạn mèo con",
            audio_cue: "chime-soft",
          },
        },
        {
          card_key: "animal-puppy",
          title: "Cún con",
          spoken_text: "Gâu gâu! Cún con vẫy đuôi khi thấy người quen.",
          fun_fact:
            "Chiếc mũi ướt của cún có thể ngửi thấy mùi thơm từ rất xa.",
          adult_prompt:
            "Hỏi bé xem cún con vẫy đuôi khi đang vui hay đang buồn nhé.",
          fallback: {
            svg_shape: "rounded-square",
            palette_token: "warm-sun",
            symbol: "🐶",
            label: "Bạn cún con",
            audio_cue: "drum-warm",
          },
        },
        {
          card_key: "animal-duck",
          title: "Vịt bầu",
          spoken_text: "Cạp cạp! Vịt bầu bơi giỏi nhờ bàn chân có màng.",
          fun_fact:
            "Lông vịt có lớp dầu tự nhiên giúp nước trôi tuột mà không bị ướt.",
          adult_prompt:
            'Cùng bé đung đưa hai tay làm cánh vịt và kêu "Cạp cạp!".',
          fallback: {
            svg_shape: "wave",
            palette_token: "sky-blue",
            symbol: "🦆",
            label: "Bạn vịt bầu",
            audio_cue: "bell-happy",
          },
        },
        {
          card_key: "animal-rooster",
          title: "Gà trống",
          spoken_text: "Ò ó o! Gà trống gọi ông mặt trời thức dậy mỗi sáng.",
          fun_fact:
            "Gà trống có chiếc mào đỏ rực trên đầu rất dễ nhận ra từ xa.",
          adult_prompt:
            'Mời bé vỗ hai tay vào hông rồi gáy "Ò ó o" thật vang nào!',
          fallback: {
            svg_shape: "sun",
            palette_token: "berry-rose",
            symbol: "🐓",
            label: "Bạn gà trống",
            audio_cue: "marimba-up",
          },
        },
      ],
    },
  },
  {
    key: "mam-animals-move-real-world",
    title_vi: "Vũ điệu bắt chước bạn động vật",
    summary_vi:
      "Vận động thô kết hợp nhịp điệu giúp bé 3–4 tuổi ghi nhớ dáng đi và âm thanh loài vật.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "music-rhythm",
    strand_key: "rhythm-clapping",
    age_stage: "mam-3-4",
    disposition_keys: ["creativity", "multiliteracy"],
    access_tier: "free",
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "star",
      palette_token: "meadow-green",
      symbol: "🎵",
      label: "Vũ điệu động vật",
      audio_cue: "drum-warm",
    },
    payload: {
      duration_minutes: 6,
      materials: [
        "Khoảng sàn trống rộng khoảng 2 mét",
        "Đôi bàn tay để vỗ nhịp nhanh–chậm",
      ],
      steps: [
        'Người lớn vỗ tay nhịp chậm rồi gọi tên "Mèo con" để bé đi rón rén nhẹ nhàng.',
        'Đổi sang vỗ tay nhịp rộn ràng hơn và gọi "Vịt bầu" để bé lạch bạch vỗ cánh.',
        "Đổi vai cho bé làm nhạc trưởng gọi tên con vật và vỗ nhịp để bố mẹ bắt chước theo.",
      ],
      taiwa_questions: [
        "Trong các bạn vừa đóng vai, bạn nào đi nhẹ nhàng nhất và bạn nào kêu vang nhất?",
        "Nếu bé nghĩ thêm một con vật mới để đóng vai, bé sẽ chọn bạn nào?",
      ],
      fallback: {
        svg_shape: "star",
        palette_token: "meadow-green",
        symbol: "🐾",
        label: "Minh họa vận động bắt chước động vật",
        audio_cue: "drum-warm",
      },
    },
  },

  // 3. Choi 4-5 (FREE) — Water, Weather & Nature
  {
    key: "choi-water-explore-card",
    title_vi: "Khám phá vật chìm hay nổi",
    summary_vi:
      "Quan sát chất liệu và dự đoán xem chiếc lá, viên sỏi, nút gỗ hay thìa kim loại sẽ chìm hay nổi.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "science-steam",
    strand_key: "natural-phenomena",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "growth-mindset"],
    access_tier: "free",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 2,
      difficulty: 3,
    },
    fallback: {
      svg_shape: "wave",
      palette_token: "sky-blue",
      symbol: "💧",
      label: "Khám phá chìm và nổi",
      audio_cue: "breeze-gentle",
    },
    payload: {
      cards: [
        {
          card_key: "water-leaf",
          title: "Chiếc lá xanh",
          spoken_text:
            "Chiếc lá rất nhẹ và mỏng nên nổi bồng bềnh trên mặt nước.",
          fun_fact:
            "Gân lá có các ống khí li ti giúp chiếc lá giống như một chiếc bè nhỏ.",
          adult_prompt:
            "Hỏi bé: Nếu đặt một hạt cát nhỏ lên chiếc lá, lá có còn nổi không?",
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🍃",
            label: "Chiếc lá nổi trên nước",
            audio_cue: "breeze-gentle",
          },
        },
        {
          card_key: "water-pebble",
          title: "Viên sỏi nhỏ",
          spoken_text: "Viên sỏi đặc và nặng hơn nước nên chìm ngay xuống đáy.",
          fun_fact:
            "Dù viên sỏi nhỏ hơn chiếc lá, vật chất bên trong nó nén rất chặt.",
          adult_prompt:
            "Gợi bé so sánh: Có phải cứ vật nhỏ thì nổi còn vật to thì chìm không?",
          fallback: {
            svg_shape: "circle",
            palette_token: "sand-cream",
            symbol: "🪨",
            label: "Viên sỏi chìm dưới đáy",
            audio_cue: "tap-wood",
          },
        },
        {
          card_key: "water-wood-block",
          title: "Khối gỗ nhẹ",
          spoken_text:
            "Khối gỗ có nhiều khoảng rỗng li ti chứa khí nên nổi trên mặt nước.",
          fun_fact:
            "Ngày xưa con người làm thuyền từ thân cây gỗ chính nhờ đặc tính này.",
          adult_prompt:
            "Hỏi bé ở nhà có đồ vật nào bằng gỗ giống chiếc thuyền nổi không.",
          fallback: {
            svg_shape: "rounded-square",
            palette_token: "warm-sun",
            symbol: "🪵",
            label: "Khối gỗ nổi",
            audio_cue: "tap-wood",
          },
        },
        {
          card_key: "water-metal-spoon",
          title: "Chiếc thìa kim loại",
          spoken_text:
            "Thìa kim loại nặng và đặc nên chìm xuống đáy chậu nước.",
          fun_fact:
            "Nhưng khi kim loại được uốn rỗng thành vỏ tàu lớn chứa nhiều không khí, tàu lại nổi được!",
          adult_prompt:
            "Đố bé nghĩ cách làm chiếc thìa hoặc một miếng giấy bạc nổi được trên nước.",
          fallback: {
            svg_shape: "diamond",
            palette_token: "lavender-soft",
            symbol: "🥄",
            label: "Thìa kim loại chìm",
            audio_cue: "bell-happy",
          },
        },
      ],
    },
  },
  {
    key: "choi-water-lab-real-world",
    title_vi: "Phòng thí nghiệm chậu nước chìm–nổi",
    summary_vi:
      "Thí nghiệm STEAM 3 bước ngoài màn hình: bé dự đoán trước, thả vật vào chậu nước và phân loại kết quả.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "thinking-ef",
    strand_key: "cause-effect",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "reflectiveness", "growth-mindset"],
    access_tier: "free",
    estimated_minutes: 10,
    cognitive_load: {
      object_count: 6,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: {
      svg_shape: "wave",
      palette_token: "sky-blue",
      symbol: "🧪",
      label: "Thí nghiệm chìm nổi",
      audio_cue: "marimba-up",
    },
    payload: {
      duration_minutes: 10,
      materials: [
        "Một chậu nhựa hoặc tô lớn đựng nước sạch",
        "4–6 đồ vật an toàn: lá cây, nắp chai nhựa, thìa inox, nút gỗ, cục tẩy",
        "Hai chiếc khăn khô để xếp nhóm Chìm và nhóm Nổi",
      ],
      steps: [
        'Cầm từng vật trên tay, mời bé đoán trước "Bạn này sẽ chìm hay nổi?" rồi giải thích vì sao.',
        "Thả nhẹ từng vật vào chậu nước và quan sát điều gì xảy ra mà không vội kết luận hộ bé.",
        "Vớt vật ra hai chiếc khăn đại diện cho nhóm Nổi và nhóm Chìm rồi cùng đếm số lượng mỗi nhóm.",
      ],
      taiwa_questions: [
        "Có đồ vật nào làm bé bất ngờ khác với dự đoán ban đầu không?",
        "Nhóm nổi và nhóm chìm có điểm gì giống nhau về chất liệu nhỉ?",
      ],
      safety_note:
        "Người lớn luôn đồng hành bên cạnh khi bé chơi với chậu nước và lau khô sàn ngay sau khi hoàn thành.",
      fallback: {
        svg_shape: "wave",
        palette_token: "sky-blue",
        symbol: "🧪",
        label: "Minh họa thí nghiệm chậu nước",
        audio_cue: "breeze-gentle",
      },
    },
  },

  // 4. Pre-K 5-6 (FREE) — Plants & Garden
  {
    key: "prek-garden-explore-card",
    title_vi: "Khu vườn năm chữ cái đầu tiên",
    summary_vi:
      "Làm quen chữ cái tiếng Việt (H, L, R, Q, N) gắn với 5 bộ phận của cây xanh và quan sát sinh học.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "vietnamese-letters-tones",
    age_stage: "pre-k-5-6",
    disposition_keys: ["curiosity", "multiliteracy", "persistence"],
    access_tier: "free",
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 5,
      criteria_count: 2,
      step_count: 3,
      difficulty: 4,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌱",
      label: "Khu vườn chữ cái",
      audio_cue: "marimba-up",
    },
    payload: {
      cards: [
        {
          card_key: "garden-seed",
          title: "H — Hạt mầm",
          spoken_text:
            "Chữ Hờ! Hạt mầm nhỏ ngủ yên chờ nước và ánh nắng để nảy mầm.",
          fun_fact:
            "Bên trong mỗi hạt đậu nhỏ đã có sẵn thức ăn dự trữ cho cây non lớn lên.",
          adult_prompt:
            "Mời bé tìm thêm 2 từ quen thuộc trong nhà cũng bắt đầu bằng chữ H.",
          fallback: {
            svg_shape: "circle",
            palette_token: "sand-cream",
            symbol: "🫘",
            label: "Chữ H - Hạt mầm",
            audio_cue: "tap-wood",
          },
        },
        {
          card_key: "garden-root",
          title: "R — Rễ cây",
          spoken_text:
            "Chữ Rờ! Rễ cây bám chặt lòng đất để hút nước nuôi thân.",
          fun_fact:
            "Bộ rễ của cây cổ thụ có thể lan rộng ngang bằng cả tán lá phía trên.",
          adult_prompt:
            'Cùng bé cong nhẹ đầu lưỡi phát âm rõ tiếng "Rễ" và "Rau".',
          fallback: {
            svg_shape: "wave",
            palette_token: "warm-sun",
            symbol: "🌿",
            label: "Chữ R - Rễ cây",
            audio_cue: "breeze-gentle",
          },
        },
        {
          card_key: "garden-leaf",
          title: "L — Lá xanh",
          spoken_text:
            "Chữ Lờ! Lá xanh đón ánh nắng mặt trời để tạo ra thức ăn cho cây.",
          fun_fact:
            "Chiếc lá giống như một căn bếp tí hon màu xanh làm việc suốt ban ngày.",
          adult_prompt:
            "Hỏi bé chiếc lá ngoài ban công nhà mình có hình tròn, dài hay hình trái tim.",
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🍃",
            label: "Chữ L - Lá xanh",
            audio_cue: "chime-soft",
          },
        },
        {
          card_key: "garden-flower",
          title: "N — Nụ hoa",
          spoken_text:
            "Chữ Nờ! Nụ hoa hé nở thành bông hoa rực rỡ gọi ong bướm tới thăm.",
          fun_fact:
            "Màu sắc và hương thơm của hoa giúp thu hút ong giúp cây kết trái.",
          adult_prompt:
            'Cùng bé phân biệt âm đầu L (lá) và N (nụ) qua câu nói vui "Lá non nở nụ".',
          fallback: {
            svg_shape: "sun",
            palette_token: "coral-peach",
            symbol: "🌻",
            label: "Chữ N - Nụ hoa",
            audio_cue: "bell-happy",
          },
        },
        {
          card_key: "garden-fruit",
          title: "Q — Quả ngọt",
          spoken_text:
            "Chữ Cu! Quả ngọt chứa những hạt giống mới để vòng đời cây tiếp nối.",
          fun_fact:
            "Quả cam, quả táo hay quả đậu đều là chiếc áo bảo vệ hạt giống bên trong.",
          adult_prompt:
            "Đố bé kể tên 3 loại quả có nhiều hạt và 1 loại quả chỉ có 1 hạt to.",
          fallback: {
            svg_shape: "heart",
            palette_token: "berry-rose",
            symbol: "🍎",
            label: "Chữ Q - Quả ngọt",
            audio_cue: "marimba-up",
          },
        },
      ],
    },
  },
  {
    key: "prek-sprout-jar-real-world",
    title_vi: "Gieo hạt đậu xanh & nhật ký quan sát",
    summary_vi:
      "Thực hành gieo hạt trong lọ trong suốt giúp bé 5–6 tuổi rèn kiên trì, đếm ngày và tập ghi chép tiền tiểu học.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "mathematics",
    strand_key: "counting-one-to-one",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "reflectiveness", "curiosity"],
    access_tier: "free",
    estimated_minutes: 12,
    cognitive_load: {
      object_count: 5,
      criteria_count: 2,
      step_count: 3,
      difficulty: 4,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🪴",
      label: "Lọ gieo hạt đậu xanh",
      audio_cue: "bell-happy",
    },
    payload: {
      duration_minutes: 12,
      materials: [
        "1 chiếc cốc hoặc lọ nhựa trong suốt",
        "5 hạt đậu xanh ngâm nước ấm trước 2 giờ",
        "Khăn giấy ẩm, bình xịt nước và 1 tờ giấy vẽ lịch 5 ngày",
      ],
      steps: [
        "Lót khăn giấy ẩm quanh thành trong của lọ rồi để bé tự đếm đủ 5 hạt đậu đặt sát thành lọ để dễ quan sát.",
        "Đặt lọ gần cửa sổ có ánh sáng dịu và mỗi sáng bé xịt nhẹ 2 lần nước giữ ẩm khăn giấy.",
        'Vẽ 5 ô ngày 1–5 lên giấy để mỗi chiều bé vẽ lại hình hạt đậu và viết chữ cái đầu "H" hoặc "M" (mầm).',
      ],
      taiwa_questions: [
        "Theo bé, rễ trắng hay lá xanh sẽ mọc ra từ hạt đậu trước tiên?",
        "Nếu quên tưới nước 2 ngày, hạt mầm sẽ cần điều gì để tiếp tục lớn lên?",
      ],
      safety_note:
        "Nhắc bé rửa tay sạch trước và sau khi gieo hạt, không cho hạt đậu khô vào miệng hoặc mũi.",
      fallback: {
        svg_shape: "leaf",
        palette_token: "meadow-green",
        symbol: "🌱",
        label: "Minh họa lọ gieo hạt đậu xanh",
        audio_cue: "chime-soft",
      },
    },
  },
];
