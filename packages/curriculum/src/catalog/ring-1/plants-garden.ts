import type { Activity, LearningUnit } from "#src/schema/activity";

export const PLANTS_GARDEN_ACTIVITIES: readonly Activity[] = [
  // ───────────── Toddler 2–3 (free taster): lá – hoa – hạt, chạm và tưới nước
  {
    key: "toddler-plants-explore-card",
    title_vi: "Lá xanh, hoa thơm, hạt nhỏ",
    summary_vi:
      "Cùng bé chạm vào ba thẻ lớn để gọi tên lá, hoa và hạt giống quen thuộc trong vườn.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity", "multiliteracy"],
    access_tier: "free",
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌿",
      label: "Lá xanh, hoa thơm, hạt nhỏ",
      audio_cue: "breeze-gentle",
    },
    payload: {
      cards: [
        {
          card_key: "plants-leaf",
          title: "Lá xanh",
          spoken_text: "Lá xanh! Lá mềm mềm, bé sờ nhẹ nhé.",
          fun_fact:
            "Lá cây giống như chiếc bếp nhỏ, đón nắng để giúp cây lớn lên.",
          adult_prompt:
            'Đưa bé chiếc lá thật đã rửa sạch, để bé sờ nhẹ rồi cùng nói: "Lá xanh"; không cho bé cho lá vào miệng.',
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🍃",
            label: "Thẻ lá xanh",
            audio_cue: "breeze-gentle",
          },
        },
        {
          card_key: "plants-flower",
          title: "Hoa thơm",
          spoken_text: "Hoa thơm! Bé hít hít nào, thơm quá.",
          fun_fact: "Hoa có nhiều màu để các chú ong và bướm nhìn thấy từ xa.",
          adult_prompt:
            "Người lớn cầm một bông hoa không gai cho bé ngửi rồi mỉm cười cùng bé khi bé hít thật chậm; bé chỉ ngửi, không ngậm hay ăn hoa.",
          fallback: {
            svg_shape: "star",
            palette_token: "berry-rose",
            symbol: "🌸",
            label: "Thẻ hoa thơm",
            audio_cue: "chime-soft",
          },
        },
        {
          card_key: "plants-seed",
          title: "Hạt giống",
          spoken_text: "Hạt giống! Hạt bé xíu, nằm ngủ trong đất.",
          fun_fact:
            "Một hạt giống bé xíu có thể mọc thành cả một cây đậu xanh.",
          adult_prompt:
            "Người lớn cầm một lọ nhựa trong, nắp vặn kín, bên trong có vài hạt giống lớn (như hạt bí) để bé chỉ nhìn qua thành lọ; không đặt hạt vào tay bé và cất lọ ngay khi xem xong.",
          fallback: {
            svg_shape: "circle",
            palette_token: "sand-cream",
            symbol: "🫘",
            label: "Thẻ hạt giống",
            audio_cue: "tap-wood",
          },
        },
      ],
    },
  },
  {
    key: "toddler-plants-think-pick",
    title_vi: "Chạm vào chiếc lá",
    summary_vi:
      "Bé nhìn ba hình lớn và chạm vào chiếc lá xanh, tập chú ý vào một vật quen thuộc.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "detail-observation",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity", "persistence"],
    access_tier: "free",
    estimated_minutes: 1,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🍃",
      label: "Chạm vào chiếc lá",
      audio_cue: "tap-wood",
    },
    payload: {
      template: "pick",
      prompt_vi: "Chiếc lá xanh đâu rồi nhỉ? Bé chạm vào lá nào.",
      items: [
        {
          item_key: "plants-pick-leaf",
          label: "Lá xanh",
          is_target: true,
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🍃",
            label: "Lá xanh",
            audio_cue: "chime-soft",
          },
        },
        {
          item_key: "plants-pick-ball",
          label: "Quả bóng",
          is_target: false,
          fallback: {
            svg_shape: "circle",
            palette_token: "coral-peach",
            symbol: "⚽",
            label: "Quả bóng",
            audio_cue: "tap-wood",
          },
        },
        {
          item_key: "plants-pick-shoe",
          label: "Chiếc giày",
          is_target: false,
          fallback: {
            svg_shape: "rounded-square",
            palette_token: "sky-blue",
            symbol: "👟",
            label: "Chiếc giày",
            audio_cue: "tap-wood",
          },
        },
      ],
      success_feedback_vi: "Bé đã nhìn thật kỹ để tìm ra lá xanh!",
      gentle_hint_vi: "Lá có màu xanh mát. Bé thử chạm vào hình khác nhé.",
    },
  },
  {
    key: "toddler-plants-water-real-world",
    title_vi: "Cùng bé tưới nước cho chậu cây",
    summary_vi:
      "Bé cầm bình nhỏ tưới nước cho chậu cây quen thuộc, có bố mẹ bên cạnh.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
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
      svg_shape: "wave",
      palette_token: "sky-blue",
      symbol: "🪴",
      label: "Tưới nước cho chậu cây",
      audio_cue: "breeze-gentle",
    },
    payload: {
      duration_minutes: 2,
      materials: ["Một chậu cây nhỏ", "Bình tưới nhỏ đựng ít nước"],
      steps: [
        "Cùng bé đứng cạnh chậu cây và gọi tên: lá, đất.",
        "Đỡ tay bé cầm bình, rót nước thật chậm vào đất quanh gốc.",
        "Hỏi bé: cây uống nước rồi, cây vui không?",
      ],
      taiwa_questions: [
        "Cây đang uống nước, bé thấy nước đi đâu rồi?",
        "Lá của cây màu gì nhỉ?",
      ],
      safety_note:
        "Chỉ dùng bình nhỏ với ít nước, lau sàn nếu nước đổ, luôn ở cạnh bé và không cho bé uống nước trong bình.",
      fallback: {
        svg_shape: "wave",
        palette_token: "sky-blue",
        symbol: "💧",
        label: "Tưới nước cho cây",
        audio_cue: "breeze-gentle",
      },
    },
  },

  // ───────────── Mầm 3–4 (login): hạt đậu ngủ trong đất, thứ tự lớn lên, gieo hạt
  {
    key: "mam-plants-story-seed",
    title_vi: "Hạt đậu nhỏ ngủ trong đất",
    summary_vi:
      "Truyện ngắn về hạt đậu nhỏ được tưới nước, đón nắng rồi nảy mầm thành cây non.",
    kind: "story-rhyme",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "storytelling-expression",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "multiliteracy"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 1,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌱",
      label: "Hạt đậu nhỏ ngủ trong đất",
      audio_cue: "chime-soft",
    },
    payload: {
      mode: "story",
      pages: [
        {
          page_key: "plants-seed-sleep",
          text_vi: "Hạt đậu nhỏ nằm ngủ trong lòng đất, ấm áp và yên tĩnh.",
          spoken_text: "Hạt đậu nhỏ nằm ngủ trong lòng đất, ấm áp và yên tĩnh.",
          interactive_prompt_vi: "Bé chạm vào hạt đậu để chào hạt nhé.",
          hotspots: [
            {
              hotspot_key: "plants-seed-hello",
              character_vi: "Hạt đậu",
              reaction_vi: "Hạt đậu khẽ cựa mình: chào bạn!",
              fallback: {
                svg_shape: "circle",
                palette_token: "sand-cream",
                symbol: "🫘",
                label: "Hạt đậu",
                audio_cue: "tap-wood",
              },
            },
          ],
          fallback: {
            svg_shape: "circle",
            palette_token: "sand-cream",
            symbol: "🫘",
            label: "Hạt đậu ngủ",
            audio_cue: "breeze-gentle",
          },
        },
        {
          page_key: "plants-seed-rain",
          text_vi: "Mưa rơi tí tách. Nước mát thấm vào đất, đến bên hạt đậu.",
          spoken_text:
            "Mưa rơi tí tách. Nước mát thấm vào đất, đến bên hạt đậu.",
          interactive_prompt_vi: "Bé vỗ tay nhẹ như tiếng mưa tí tách nào.",
          fallback: {
            svg_shape: "cloud",
            palette_token: "sky-blue",
            symbol: "🌧️",
            label: "Mưa rơi",
            audio_cue: "breeze-gentle",
          },
        },
        {
          page_key: "plants-seed-sun",
          text_vi: "Mặt trời mỉm cười sưởi ấm. Hạt đậu thấy no nước và ấm áp.",
          spoken_text:
            "Mặt trời mỉm cười sưởi ấm. Hạt đậu thấy no nước và ấm áp.",
          interactive_prompt_vi: "Bé giơ hai tay lên thành mặt trời nhé.",
          fallback: {
            svg_shape: "sun",
            palette_token: "warm-sun",
            symbol: "☀️",
            label: "Mặt trời ấm",
            audio_cue: "bell-happy",
          },
        },
        {
          page_key: "plants-seed-sprout",
          text_vi:
            "Một sớm mai, mầm xanh nhỏ xíu thò đầu ra khỏi đất. Chào buổi sáng!",
          spoken_text:
            "Một sớm mai, mầm xanh nhỏ xíu thò đầu ra khỏi đất. Chào buổi sáng!",
          interactive_prompt_vi:
            "Bé chạm vào mầm xanh để cùng nói: chào buổi sáng.",
          hotspots: [
            {
              hotspot_key: "plants-sprout-hello",
              character_vi: "Mầm xanh",
              reaction_vi: "Mầm xanh vươn mình: mình lớn rồi nè!",
              fallback: {
                svg_shape: "leaf",
                palette_token: "meadow-green",
                symbol: "🌱",
                label: "Mầm xanh",
                audio_cue: "marimba-up",
              },
            },
          ],
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🌱",
            label: "Mầm xanh chào buổi sáng",
            audio_cue: "marimba-up",
          },
        },
      ],
      closing_questions: [
        "Hạt đậu cần gì để nảy mầm nhỉ?",
        "Bé thích nhất lúc nào trong câu chuyện?",
      ],
    },
  },
  {
    key: "mam-plants-think-sequence",
    title_vi: "Hạt, mầm, cây: ai đến trước?",
    summary_vi:
      "Bé xếp ba hình hạt, mầm và cây non theo thứ tự lớn lên của một cây đậu.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "planning-steps",
    age_stage: "mam-3-4",
    disposition_keys: ["persistence", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌱",
      label: "Hạt, mầm, cây",
      audio_cue: "chime-soft",
    },
    payload: {
      template: "sequence-pattern",
      prompt_vi:
        "Cây đậu lớn lên thế nào nhỉ? Bé xếp hạt, mầm, cây theo thứ tự nào.",
      items: [
        {
          item_key: "plants-seq-seed",
          label: "Hạt đậu",
          order_index: 0,
          fallback: {
            svg_shape: "circle",
            palette_token: "sand-cream",
            symbol: "🫘",
            label: "Hạt đậu",
            audio_cue: "tap-wood",
          },
        },
        {
          item_key: "plants-seq-sprout",
          label: "Mầm non",
          order_index: 1,
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🌱",
            label: "Mầm non",
            audio_cue: "chime-soft",
          },
        },
        {
          item_key: "plants-seq-plant",
          label: "Cây đậu",
          order_index: 2,
          fallback: {
            svg_shape: "star",
            palette_token: "meadow-green",
            symbol: "🪴",
            label: "Cây đậu",
            audio_cue: "marimba-up",
          },
        },
      ],
      success_feedback_vi:
        "Bé đã suy nghĩ thật chăm chú: cây đậu lớn lên từ hạt nhỏ xíu!",
      gentle_hint_vi: "Hạt nhỏ nhất, bé thử đặt hạt lên đầu tiên nhé.",
    },
  },
  {
    key: "mam-plants-sow-real-world",
    title_vi: "Gieo hạt đậu vào bông gòn ẩm",
    summary_vi:
      "Bé cùng bố mẹ đặt hạt đậu lên bông gòn ẩm trong hộp trong và đợi mầm lên.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "mam-3-4",
    disposition_keys: ["persistence", "curiosity"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🫘",
      label: "Gieo hạt đậu",
      audio_cue: "bell-happy",
    },
    payload: {
      duration_minutes: 4,
      materials: [
        "Vài hạt đậu xanh đã ngâm nước",
        "Bông gòn ẩm",
        "Một hộp nhựa trong hoặc cốc",
      ],
      steps: [
        "Cho bé xếp bông gòn ẩm vào đáy hộp.",
        "Bé đặt nhẹ từng hạt đậu lên bông gòn, vừa đặt vừa đếm.",
        "Đặt hộp ở chỗ sáng, mỗi sáng cùng bé nhìn và tưới vài giọt nước.",
      ],
      taiwa_questions: [
        "Bé đã đặt mấy hạt đậu?",
        "Theo bé, mai hạt đậu sẽ trông thế nào?",
      ],
      safety_note:
        "Hạt nhỏ dễ bị bé cho vào miệng, người lớn luôn ở cạnh và thu hạt sau khi chơi.",
      fallback: {
        svg_shape: "leaf",
        palette_token: "meadow-green",
        symbol: "🌱",
        label: "Hộp gieo hạt đậu",
        audio_cue: "bell-happy",
      },
    },
  },

  // ───────────── Chồi 4–5 (login): bộ phận cây, ghép việc, trồng cây, hỏi đáp
  {
    key: "choi-plants-explore-parts",
    title_vi: "Rễ, thân, lá, hoa làm gì?",
    summary_vi:
      "Bé khám phá bốn bộ phận của cây qua thẻ hình và nghe công việc của từng bộ phận.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "multiliteracy"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌳",
      label: "Các bộ phận của cây",
      audio_cue: "chime-soft",
    },
    payload: {
      cards: [
        {
          card_key: "plants-part-root",
          title: "Rễ cây",
          spoken_text: "Rễ nằm dưới đất, hút nước cho cây uống.",
          fun_fact: "Rễ còn giữ cho cây đứng vững khi gió thổi.",
          adult_prompt: "Hỏi bé: nếu cây không có rễ thì điều gì xảy ra nhỉ?",
          fallback: {
            svg_shape: "wave",
            palette_token: "sand-cream",
            symbol: "🌿",
            label: "Rễ cây",
            audio_cue: "tap-wood",
          },
        },
        {
          card_key: "plants-part-stem",
          title: "Thân cây",
          spoken_text: "Thân cây đưa nước lên cao, nâng lá và hoa đón nắng.",
          fun_fact: "Thân cây như ống hút dẫn nước từ rễ lên lá.",
          adult_prompt:
            "Cùng bé sờ thân một cây ngoài vườn, hỏi bé thấy nhám hay trơn.",
          fallback: {
            svg_shape: "rounded-square",
            palette_token: "coral-peach",
            symbol: "🪵",
            label: "Thân cây",
            audio_cue: "tap-wood",
          },
        },
        {
          card_key: "plants-part-leaf",
          title: "Lá cây",
          spoken_text: "Lá đón ánh nắng để làm thức ăn nuôi cây lớn.",
          fun_fact:
            "Mỗi chiếc lá có những đường gân nhỏ như con đường dẫn nước.",
          adult_prompt:
            "Cho bé ngắm gân lá dưới ánh sáng và đếm vài đường gân.",
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🍃",
            label: "Lá cây",
            audio_cue: "breeze-gentle",
          },
        },
        {
          card_key: "plants-part-flower",
          title: "Hoa",
          spoken_text: "Hoa thơm gọi ong bướm đến, sau này hoa sẽ thành quả.",
          fun_fact:
            "Nhiều loại quả như xoài, cà chua đều bắt đầu từ một bông hoa.",
          adult_prompt: "Hỏi bé: bé từng thấy ong hay bướm đậu trên hoa chưa?",
          fallback: {
            svg_shape: "star",
            palette_token: "berry-rose",
            symbol: "🌼",
            label: "Bông hoa",
            audio_cue: "bell-happy",
          },
        },
      ],
    },
  },
  {
    key: "choi-plants-think-pair-parts",
    title_vi: "Ghép bộ phận với việc của nó",
    summary_vi:
      "Bé nối từng bộ phận của cây với việc nó làm: rễ hút nước, lá đón nắng, hoa thu hút ong.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "cause-effect",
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
    fallback: {
      svg_shape: "diamond",
      palette_token: "lavender-soft",
      symbol: "🔗",
      label: "Ghép bộ phận với việc làm",
      audio_cue: "chime-soft",
    },
    payload: {
      template: "pair-match",
      prompt_vi: "Mỗi bộ phận của cây có một việc riêng. Bé nối từng cặp nhé.",
      items: [
        {
          item_key: "plants-pair-root",
          label: "Rễ",
          match_key: "plants-pair-drink",
          fallback: {
            svg_shape: "wave",
            palette_token: "sand-cream",
            symbol: "🌿",
            label: "Rễ",
            audio_cue: "tap-wood",
          },
        },
        {
          item_key: "plants-pair-drink",
          label: "Hút nước",
          match_key: "plants-pair-root",
          fallback: {
            svg_shape: "wave",
            palette_token: "sky-blue",
            symbol: "💧",
            label: "Hút nước",
            audio_cue: "breeze-gentle",
          },
        },
        {
          item_key: "plants-pair-leaf",
          label: "Lá",
          match_key: "plants-pair-sun",
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🍃",
            label: "Lá",
            audio_cue: "breeze-gentle",
          },
        },
        {
          item_key: "plants-pair-sun",
          label: "Đón nắng",
          match_key: "plants-pair-leaf",
          fallback: {
            svg_shape: "sun",
            palette_token: "warm-sun",
            symbol: "☀️",
            label: "Đón nắng",
            audio_cue: "bell-happy",
          },
        },
        {
          item_key: "plants-pair-flower",
          label: "Hoa",
          match_key: "plants-pair-bee",
          fallback: {
            svg_shape: "star",
            palette_token: "berry-rose",
            symbol: "🌼",
            label: "Hoa",
            audio_cue: "chime-soft",
          },
        },
        {
          item_key: "plants-pair-bee",
          label: "Mời ong đến",
          match_key: "plants-pair-flower",
          fallback: {
            svg_shape: "circle",
            palette_token: "warm-sun",
            symbol: "🐝",
            label: "Mời ong đến",
            audio_cue: "marimba-up",
          },
        },
      ],
      success_feedback_vi: "Bé đã ghép thật chăm chú việc của từng bộ phận!",
      gentle_hint_vi:
        "Bé thử nghĩ xem bộ phận nào nằm dưới đất, rồi chọn thẻ hợp nhé.",
    },
  },
  {
    key: "choi-plants-grow-real-world",
    title_vi: "Trồng một chậu cây nhỏ",
    summary_vi:
      "Bé tự tay xúc đất, gieo hạt, tưới nước và đặt tên cho chậu cây của mình.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "choi-4-5",
    disposition_keys: ["persistence", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 3,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🪴",
      label: "Trồng chậu cây nhỏ",
      audio_cue: "bell-happy",
    },
    payload: {
      duration_minutes: 5,
      materials: [
        "Một cốc nhựa hoặc chậu nhỏ",
        "Đất trồng cây",
        "Vài hạt rau muống hoặc đậu xanh",
        "Bình tưới nhỏ",
      ],
      steps: [
        "Bé xúc đất vào chậu rồi dùng ngón tay ấn một lỗ nhỏ.",
        "Bé thả hạt vào lỗ, phủ đất nhẹ và tưới vài giọt nước.",
        "Cùng bé đặt tên cho chậu cây và chọn chỗ có nắng để đặt.",
      ],
      taiwa_questions: [
        "Theo bé, chậu cây cần những gì để mọc lên?",
        "Mỗi ngày bé sẽ làm gì để chăm sóc cây?",
        "Bé đoán mấy ngày nữa mầm sẽ ló ra?",
      ],
      safety_note:
        "Rửa tay sạch sau khi chạm đất và không cho bé cho hạt hay đất vào miệng.",
      fallback: {
        svg_shape: "leaf",
        palette_token: "meadow-green",
        symbol: "🌱",
        label: "Chậu cây của bé",
        audio_cue: "bell-happy",
      },
    },
  },
  {
    key: "choi-plants-inquiry-thirsty",
    title_vi: "Chậu cây trong lớp bị héo",
    summary_vi:
      "Bé cùng người lớn trò chuyện về chậu cây héo vì bị quên tưới và tìm cách chăm sóc chung.",
    kind: "inquiry-dialogue",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "p4c-tokkatsu",
    age_stage: "choi-4-5",
    disposition_keys: ["reflectiveness", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "cloud",
      palette_token: "lavender-soft",
      symbol: "💬",
      label: "Chuyện trò về chậu cây",
      audio_cue: "chime-soft",
    },
    payload: {
      scenario_vi:
        "Trong góc thiên nhiên của lớp có một chậu cây nhỏ. Mấy hôm nay chưa ai tưới nên lá cây rũ xuống. Bé Na nhìn thấy và thấy hơi lo cho chậu cây.",
      focus: "sel",
      scene_symbols: ["🪴", "💧", "🧒"],
      open_questions: [
        "Theo bé, vì sao lá cây lại rũ xuống?",
        "Nếu là bé Na, bé sẽ cảm thấy thế nào khi thấy chậu cây như vậy?",
        "Cả lớp có thể cùng làm gì để chậu cây luôn khỏe?",
      ],
      thought_starters: [
        "Mình nghĩ cây cần...",
        "Mình thấy bé Na...",
        "Cả lớp có thể...",
      ],
      adult_facilitation_tip_vi:
        "Lắng nghe mọi ý của bé, không vội chỉnh đúng sai. Nhắc lại ý của bé bằng lời của người lớn rồi hỏi thêm: còn cách nào nữa không?",
      closing_message_vi:
        "Cảm ơn bé đã nghĩ cách chăm sóc chậu cây. Mỗi ý của bé đều giúp cây xanh tốt hơn.",
    },
  },

  // ───────────── Pre-K 5–6 (standard): truyện hạt kiên nhẫn, ghép vần "hoa", lưới tưới cây, quan sát
  {
    key: "prek-plants-story-patient-seed",
    title_vi: "Hạt mầm kiên nhẫn",
    summary_vi:
      "Truyện về hạt mầm nhỏ chờ đợi, thử nhiều lần để lớn thành cây, mở ra cuộc trò chuyện về sự kiên nhẫn.",
    kind: "story-rhyme",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "storytelling-expression",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 3,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌱",
      label: "Hạt mầm kiên nhẫn",
      audio_cue: "chime-soft",
    },
    payload: {
      mode: "story",
      pages: [
        {
          page_key: "plants-patient-plant",
          text_vi:
            "Bé Mầm gieo một hạt xuống chậu, tưới nước và hỏi: bao giờ hạt mọc hả cô?",
          spoken_text:
            "Bé Mầm gieo một hạt xuống chậu, tưới nước và hỏi: bao giờ hạt mọc hả cô?",
          interactive_prompt_vi: "Bé đoán xem bao lâu thì hạt mọc nhé.",
          fallback: {
            svg_shape: "circle",
            palette_token: "sand-cream",
            symbol: "🧒",
            label: "Bé Mầm gieo hạt",
            audio_cue: "tap-wood",
          },
        },
        {
          page_key: "plants-patient-wait",
          text_vi:
            "Sáng nào Mầm cũng ra nhìn. Một ngày, hai ngày, chưa thấy gì. Mầm hơi buồn nhưng vẫn tưới nước.",
          spoken_text:
            "Sáng nào Mầm cũng ra nhìn. Một ngày, hai ngày, chưa thấy gì. Mầm hơi buồn nhưng vẫn tưới nước.",
          interactive_prompt_vi: "Nếu là Mầm, bé sẽ làm gì khi phải chờ lâu?",
          hotspots: [
            {
              hotspot_key: "plants-patient-teacher",
              character_vi: "Cô giáo",
              reaction_vi:
                "Cô giáo mỉm cười: hạt cần thời gian, mình cứ chăm sóc đều nhé.",
              fallback: {
                svg_shape: "heart",
                palette_token: "berry-rose",
                symbol: "👩‍🏫",
                label: "Cô giáo",
                audio_cue: "chime-soft",
              },
            },
          ],
          fallback: {
            svg_shape: "cloud",
            palette_token: "lavender-soft",
            symbol: "⏳",
            label: "Chờ đợi",
            audio_cue: "breeze-gentle",
          },
        },
        {
          page_key: "plants-patient-sprout",
          text_vi:
            "Đến ngày thứ năm, một mầm xanh nhỏ xíu thò lên. Mầm reo lên: nó mọc rồi!",
          spoken_text:
            "Đến ngày thứ năm, một mầm xanh nhỏ xíu thò lên. Mầm reo lên: nó mọc rồi!",
          interactive_prompt_vi: "Bé chạm vào mầm xanh để cùng vui nào.",
          hotspots: [
            {
              hotspot_key: "plants-patient-sprout-spot",
              character_vi: "Mầm xanh",
              reaction_vi: "Mầm xanh vươn mình: cảm ơn bạn đã chờ mình!",
              fallback: {
                svg_shape: "leaf",
                palette_token: "meadow-green",
                symbol: "🌱",
                label: "Mầm xanh",
                audio_cue: "marimba-up",
              },
            },
          ],
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🌱",
            label: "Mầm mọc lên",
            audio_cue: "marimba-up",
          },
        },
        {
          page_key: "plants-patient-grow",
          text_vi:
            "Mầm lớn dần, ra lá, ra hoa. Mầm hiểu rằng chăm sóc đều đặn mỗi ngày làm cây khỏe mạnh.",
          spoken_text:
            "Mầm lớn dần, ra lá, ra hoa. Mầm hiểu rằng chăm sóc đều đặn mỗi ngày làm cây khỏe mạnh.",
          interactive_prompt_vi: "Bé kể xem Mầm đã làm gì mỗi ngày nhé.",
          fallback: {
            svg_shape: "star",
            palette_token: "berry-rose",
            symbol: "🌻",
            label: "Cây ra hoa",
            audio_cue: "bell-happy",
          },
        },
      ],
      closing_questions: [
        "Mầm đã làm gì trong lúc chờ hạt mọc?",
        "Bé đã bao giờ phải chờ đợi một điều gì đó chưa, bé cảm thấy thế nào?",
      ],
      emotion_choices: [
        {
          choice_key: "plants-patient-happy",
          label_vi: "Vui mừng",
          response_vi: "Bé thấy vui khi nhìn mầm mọc, đúng như Mầm vậy.",
          fallback: {
            svg_shape: "heart",
            palette_token: "warm-sun",
            symbol: "😊",
            label: "Vui mừng",
            audio_cue: "bell-happy",
          },
        },
        {
          choice_key: "plants-patient-impatient",
          label_vi: "Hơi sốt ruột",
          response_vi: "Chờ lâu đôi khi sốt ruột, và điều đó rất bình thường.",
          fallback: {
            svg_shape: "cloud",
            palette_token: "lavender-soft",
            symbol: "😮‍💨",
            label: "Hơi sốt ruột",
            audio_cue: "breeze-gentle",
          },
        },
      ],
    },
  },
  {
    key: "prek-plants-literacy-blend-hoa",
    title_vi: "Ghép vần: h + oa = hoa",
    summary_vi:
      "Bé nghe âm h và vần oa rồi ghép lại thành tiếng hoa, nói về bông hoa trong vườn.",
    kind: "literacy-trace",
    phase: "play-create",
    domain_key: "vietnamese-language",
    strand_key: "syllable-blending",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "persistence"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 3,
    },
    fallback: {
      svg_shape: "star",
      palette_token: "berry-rose",
      symbol: "🌸",
      label: "Ghép vần hoa",
      audio_cue: "chime-soft",
    },
    payload: {
      mode: "syllable-blend",
      target_grapheme: "hoa",
      spoken_phoneme: "hoa",
      prompt_vi: "Bé nghe âm h và vần oa rồi ghép lại thành tiếng hoa nhé.",
      example_words: [
        {
          word: "hoa",
          spoken_text: "hoa",
          fallback: {
            svg_shape: "star",
            palette_token: "berry-rose",
            symbol: "🌸",
            label: "Bông hoa",
            audio_cue: "chime-soft",
          },
        },
        {
          word: "hạt",
          spoken_text: "hạt",
          fallback: {
            svg_shape: "circle",
            palette_token: "sand-cream",
            symbol: "🫘",
            label: "Hạt giống",
            audio_cue: "tap-wood",
          },
        },
      ],
      success_feedback_vi: "Bé đã ghép thật chăm chú: h với oa thành hoa!",
      gentle_hint_vi: "Bé nghe lại: h, oa. Rồi đọc liền nhau thành hoa nhé.",
      blend: {
        onset: "h",
        spoken_onset: "hờ",
        rime: "oa",
        spoken_rime: "oa",
        result: "hoa",
        spoken_result: "hoa",
      },
      distractor_parts: [
        { text: "l", spoken_text: "lờ" },
        { text: "ây", spoken_text: "ây" },
      ],
    },
  },
  {
    key: "prek-plants-think-grid-water",
    title_vi: "Đưa giọt nước đến chân cây",
    summary_vi:
      "Bé ra lệnh mũi tên để giọt nước đi vòng qua hòn đá và đến chân cây xanh.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "unplugged-coding",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "creativity"],
    access_tier: "standard",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 8,
      criteria_count: 1,
      step_count: 4,
      difficulty: 3,
    },
    fallback: {
      svg_shape: "wave",
      palette_token: "sky-blue",
      symbol: "💧",
      label: "Giọt nước tìm cây",
      audio_cue: "chime-soft",
    },
    payload: {
      template: "grid-command",
      prompt_vi:
        "Giọt nước muốn đến chân cây. Bé xếp các mũi tên để dẫn đường, nhớ tránh hòn đá nhé.",
      items: [
        {
          item_key: "plants-grid-drop",
          label: "Giọt nước",
          fallback: {
            svg_shape: "wave",
            palette_token: "sky-blue",
            symbol: "💧",
            label: "Giọt nước",
            audio_cue: "breeze-gentle",
          },
        },
        {
          item_key: "plants-grid-plant",
          label: "Cây xanh",
          fallback: {
            svg_shape: "leaf",
            palette_token: "meadow-green",
            symbol: "🌳",
            label: "Cây xanh",
            audio_cue: "chime-soft",
          },
        },
      ],
      grid: {
        rows: 4,
        cols: 4,
        start: { row: 0, col: 0 },
        goal: { row: 3, col: 3 },
        obstacles: [
          { row: 1, col: 1 },
          { row: 2, col: 2 },
        ],
        max_commands: 8,
      },
      success_feedback_vi: "Giọt nước đã đến chân cây, cây reo lên cảm ơn bé!",
      gentle_hint_vi:
        "Bé thử đi từng bước một và đổi hướng khi gặp hòn đá nhé.",
    },
  },
  {
    key: "prek-plants-milestone-growth",
    title_vi: "Nhìn lại hành trình chăm cây",
    summary_vi:
      "Phụ huynh quan sát cách bé nói về vòng đời cây và chăm sóc cây đều đặn qua ba mức.",
    kind: "milestone-check",
    phase: "apply-reflect",
    domain_key: "science-steam",
    strand_key: "living-things-ecology",
    age_stage: "pre-k-5-6",
    disposition_keys: ["reflectiveness", "persistence"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 2,
      criteria_count: 2,
      step_count: 2,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "📝",
      label: "Quan sát hành trình chăm cây",
      audio_cue: "chime-soft",
    },
    payload: {
      domain_context_vi:
        "Quan sát bé trong những lần gieo hạt, tưới nước và trò chuyện về cây. Chỉ ghi lại điều bạn thực sự thấy, không cần so sánh với bạn khác.",
      observations: [
        {
          observation_key: "tells-plant-growth-order",
          behavior_vi: "Kể được thứ tự cây lớn lên từ hạt đến cây có hoa",
          levels: {
            not_yet_vi: "Bé chưa kể được các bước, mới nhận ra hạt hoặc cây.",
            with_prompt_vi:
              "Bé kể được các bước khi có tranh hoặc lời gợi ý của người lớn.",
            confident_vi:
              "Bé tự kể đủ các bước hạt, mầm, lá, hoa bằng lời của mình.",
          },
        },
        {
          observation_key: "cares-for-plant-steadily",
          behavior_vi: "Chăm cây đều đặn như tưới nước và nhìn cây mỗi ngày",
          levels: {
            not_yet_vi: "Bé thích chăm cây nhưng thường quên nếu không nhắc.",
            with_prompt_vi:
              "Bé nhớ chăm cây khi được nhắc hoặc khi có bảng nhắc việc.",
            confident_vi:
              "Bé tự nhớ chăm cây mỗi ngày và kể lại những thay đổi bé thấy.",
          },
        },
      ],
    },
  },
];

export const PLANTS_GARDEN_UNITS: readonly LearningUnit[] = [
  {
    key: "toddler-plants-leaf-flower-seed",
    title_vi: "Lá, Hoa, Hạt Giống Đầu Tiên Của Bé",
    summary_vi:
      "Bé 2–3 tuổi gọi tên lá, hoa, hạt giống, chạm tìm chiếc lá xanh và cùng bố mẹ tưới nước cho chậu cây.",
    theme_key: "plants-garden",
    age_stage: "toddler-2-3",
    primary_domain_key: "science-steam",
    domain_keys: ["science-steam", "thinking-ef"],
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "free",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-plants-explore-card",
      "toddler-plants-think-pick",
      "toddler-plants-water-real-world",
    ],
    adult_guidance_vi:
      "Ngồi cạnh bé, nói chậm và lặp lại tên từng thứ. Cho bé chạm và ngửi thật nhẹ, không ép bé làm đúng, chỉ cần bé vui là đủ.",
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌿",
      label: "Lá, hoa, hạt giống của bé",
      audio_cue: "breeze-gentle",
    },
  },
  {
    key: "mam-plants-seed-sprout",
    title_vi: "Hạt Đậu Nhỏ Nảy Mầm",
    summary_vi:
      "Bé 3–4 tuổi nghe truyện hạt đậu, xếp thứ tự hạt, mầm, cây rồi gieo hạt đậu vào bông gòn ẩm.",
    theme_key: "plants-garden",
    age_stage: "mam-3-4",
    primary_domain_key: "science-steam",
    domain_keys: ["science-steam", "vietnamese-language", "thinking-ef"],
    disposition_keys: ["curiosity", "persistence"],
    access_tier: "login",
    estimated_minutes: 9,
    activity_keys: [
      "mam-plants-story-seed",
      "mam-plants-think-sequence",
      "mam-plants-sow-real-world",
    ],
    adult_guidance_vi:
      "Đọc truyện chậm và để bé tự chạm vào hình. Mỗi sáng cùng bé nhìn hộp hạt đậu, hỏi bé thấy gì mới, không cần bé trả lời đúng.",
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌱",
      label: "Hạt đậu nhỏ nảy mầm",
      audio_cue: "chime-soft",
    },
  },
  {
    key: "choi-plants-parts-grow-care",
    title_vi: "Bí Mật Của Cây Và Chậu Cây Của Lớp",
    summary_vi:
      "Bé 4–5 tuổi tìm hiểu rễ, thân, lá, hoa, ghép bộ phận với việc làm, tự trồng cây và trò chuyện về cách chăm cây chung.",
    theme_key: "plants-garden",
    age_stage: "choi-4-5",
    primary_domain_key: "science-steam",
    domain_keys: ["science-steam", "thinking-ef", "sel-life-skills"],
    disposition_keys: ["curiosity", "persistence", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 15,
    activity_keys: [
      "choi-plants-explore-parts",
      "choi-plants-think-pair-parts",
      "choi-plants-grow-real-world",
      "choi-plants-inquiry-thirsty",
    ],
    adult_guidance_vi:
      "Để bé tự chạm, tự thử và tự nói theo cách của bé. Khi trò chuyện, hỏi thêm vì sao và còn cách nào nữa thay vì sửa đáp án.",
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌳",
      label: "Bí mật của cây",
      audio_cue: "bell-happy",
    },
  },
  {
    key: "prek-plants-patient-garden",
    title_vi: "Khu Vườn Kiên Nhẫn Của Bé",
    summary_vi:
      "Bé 5–6 tuổi nghe truyện hạt mầm kiên nhẫn, ghép vần hoa, dẫn giọt nước đến chân cây và nhìn lại hành trình chăm cây.",
    theme_key: "plants-garden",
    age_stage: "pre-k-5-6",
    primary_domain_key: "science-steam",
    domain_keys: ["science-steam", "vietnamese-language", "thinking-ef"],
    disposition_keys: ["persistence", "multiliteracy", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 16,
    activity_keys: [
      "prek-plants-story-patient-seed",
      "prek-plants-literacy-blend-hoa",
      "prek-plants-think-grid-water",
      "prek-plants-milestone-growth",
    ],
    adult_guidance_vi:
      "Cùng bé đọc to âm h, vần oa rồi ghép lại. Khen sự cố gắng và sự kiên nhẫn của bé; phần quan sát cuối bài chỉ để bố mẹ ghi nhận, không dùng để chấm điểm bé.",
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🌻",
      label: "Khu vườn kiên nhẫn",
      audio_cue: "marimba-up",
    },
  },
];
