import type { Activity } from "#src/schema/activity";

export const LOCKED_SAMPLE_ACTIVITIES: readonly Activity[] = [
  // 5. Mam 3-4 (LOGIN) — Me, Body & Health
  {
    key: "mam-senses-explore-card",
    title_vi: "Năm giác quan của bé",
    summary_vi:
      "Khám phá mắt nhìn, tai nghe, mũi ngửi và bàn tay chạm qua thẻ tương tác giọng đọc.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "physical-health",
    strand_key: "senses-health-sleep",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    assets: {
      image_key: "curriculum/me-body-health/senses-cover.webp",
      audio_key: "curriculum/me-body-health/senses-intro-vi.mp3",
    },
    fallback: {
      svg_shape: "sun",
      palette_token: "warm-sun",
      symbol: "👀",
      label: "Giác quan của bé",
      audio_cue: "chime-soft",
    },
    payload: {
      cards: [
        {
          card_key: "sense-eyes",
          title: "Đôi mắt tinh anh",
          spoken_text:
            "Đôi mắt giúp bé nhìn thấy màu sắc và nụ cười của mọi người.",
          fun_fact: "Đôi mắt chớp liên tục để giữ ẩm và quét sạch bụi nhỏ.",
          adult_prompt: "Cùng bé nhìn quanh phòng tìm 2 món đồ có màu xanh lá.",
          image_asset_key: "curriculum/me-body-health/sense-eyes.webp",
          fallback: {
            svg_shape: "circle",
            palette_token: "sky-blue",
            symbol: "👀",
            label: "Đôi mắt",
            audio_cue: "chime-soft",
          },
        },
        {
          card_key: "sense-ears",
          title: "Đôi tai lắng nghe",
          spoken_text:
            "Đôi tai giúp bé nghe tiếng chim hót và lời kể chuyện êm ái.",
          fun_fact:
            "Ngay cả lúc ngủ, đôi tai vẫn lắng nghe âm thanh xung quanh.",
          adult_prompt:
            "Cả hai cùng im lặng 5 giây xem nghe được tiếng động gì quanh nhà.",
          image_asset_key: "curriculum/me-body-health/sense-ears.webp",
          fallback: {
            svg_shape: "wave",
            palette_token: "lavender-soft",
            symbol: "👂",
            label: "Đôi tai",
            audio_cue: "bell-happy",
          },
        },
      ],
    },
  },
  {
    key: "mam-senses-touch-real-world",
    title_vi: "Chiếc túi bí mật xúc giác",
    summary_vi:
      "Bé nhắm mắt sờ đồ vật trong túi vải để phân biệt mềm–cứng và mịn–nhám.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "mindfulness-somatics",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "growth-mindset"],
    access_tier: "login",
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: {
      svg_shape: "rounded-square",
      palette_token: "lavender-soft",
      symbol: "✋",
      label: "Túi bí mật xúc giác",
      audio_cue: "tap-wood",
    },
    payload: {
      duration_minutes: 6,
      materials: [
        "1 túi vải sạch không nhìn xuyên qua",
        "3 đồ vật quen: chiếc khăn bông mềm, khối gỗ mịn, quả bóng gai mềm",
      ],
      steps: [
        "Cho lần lượt từng vật vào túi vải khi bé chưa nhìn thấy.",
        "Mời bé luồn tay vào sờ chậm và mô tả cảm giác: mềm, cứng, tròn hay sần.",
        "Rút đồ vật ra kiểm tra cùng tiếng vỗ tay chúc mừng bé đã quan sát bằng đôi tay.",
      ],
      taiwa_questions: [
        "Bàn tay bé thấy vật nào dễ nhận ra nhất?",
        "Nếu không dùng mắt nhìn, cảm giác chạm có làm bé tò mò hơn không?",
      ],
      fallback: {
        svg_shape: "rounded-square",
        palette_token: "lavender-soft",
        symbol: "✋",
        label: "Minh họa túi bí mật",
        audio_cue: "tap-wood",
      },
    },
  },

  // 6. Choi 4-5 (STANDARD) — Food, Nutrition & Shokuiku
  {
    key: "choi-shokuiku-explore-card",
    title_vi: "Hành trình rau củ từ nông trại",
    summary_vi:
      "Tìm hiểu 4 loại rau củ màu sắc cầu vồng và công sức của bác nông dân theo tinh thần Shokuiku.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "physical-health",
    strand_key: "shokuiku-nutrition",
    age_stage: "choi-4-5",
    disposition_keys: ["empathy-agency", "curiosity"],
    access_tier: "standard",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 2,
      difficulty: 3,
    },
    assets: {
      image_key: "curriculum/food-nutrition-shokuiku/rainbow-veggies.webp",
      audio_key: "curriculum/food-nutrition-shokuiku/rainbow-veggies-vi.mp3",
    },
    fallback: {
      svg_shape: "leaf",
      palette_token: "meadow-green",
      symbol: "🥕",
      label: "Rau củ nông trại",
      audio_cue: "marimba-up",
    },
    payload: {
      cards: [
        {
          card_key: "shokuiku-carrot",
          title: "Cà rốt cam giòn",
          spoken_text:
            "Củ cà rốt lớn lên dưới lòng đất và giúp đôi mắt bé sáng khỏe.",
          fun_fact:
            "Phần chúng ta ăn của cây cà rốt thực ra là chiếc rễ phình to đấy!",
          adult_prompt:
            "Hỏi bé ở bữa cơm hôm nay có món nào mang màu cam hoặc đỏ không.",
          fallback: {
            svg_shape: "diamond",
            palette_token: "coral-peach",
            symbol: "🥕",
            label: "Củ cà rốt",
            audio_cue: "tap-wood",
          },
        },
        {
          card_key: "shokuiku-broccoli",
          title: "Súp lơ cây xanh",
          spoken_text:
            "Bông súp lơ nhìn giống một chiếc cây tí hon đầy chất xơ.",
          fun_fact:
            "Súp lơ thực chất là hàng trăm nụ hoa nhỏ màu xanh chụm lại.",
          adult_prompt:
            "Gợi ý bé nói lời cảm ơn trước bữa ăn để trân trọng công sức người trồng.",
          fallback: {
            svg_shape: "cloud",
            palette_token: "meadow-green",
            symbol: "🥦",
            label: "Bông súp lơ xanh",
            audio_cue: "chime-soft",
          },
        },
      ],
    },
  },
  {
    key: "choi-shokuiku-salad-real-world",
    title_vi: "Bếp nhí xếp đĩa cầu vồng",
    summary_vi:
      "Bé tự rửa rau an toàn và sắp xếp đĩa trái cây/rau củ đủ 3 màu sắc trước bữa ăn gia đình.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "world-culture",
    strand_key: "self-and-family",
    age_stage: "choi-4-5",
    disposition_keys: ["empathy-agency", "creativity"],
    access_tier: "standard",
    estimated_minutes: 10,
    cognitive_load: {
      object_count: 5,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: {
      svg_shape: "sun",
      palette_token: "warm-sun",
      symbol: "🥗",
      label: "Đĩa rau củ cầu vồng",
      audio_cue: "bell-happy",
    },
    payload: {
      duration_minutes: 10,
      materials: [
        "3 loại rau củ hoặc trái cây đã cắt sẵn theo màu (ví dụ dưa chuột, cà chua bi, xoài)",
        "1 chiếc đĩa lớn và kẹp gắp thức ăn dành cho trẻ",
      ],
      steps: [
        "Cùng bé rửa tay sạch và gọi tên từng loại rau củ có trên bàn.",
        "Mời bé dùng kẹp gắp xếp thành hình mặt cười hoặc cầu vồng lên đĩa.",
        "Cùng cả nhà nói lời cảm ơn bác nông dân và người nấu bữa ăn trước khi thưởng thức.",
      ],
      taiwa_questions: [
        "Khi nếm từng màu sắc, vị nào giòn ngọt nhất với bé?",
        "Món rau củ này đã đi qua những bàn tay nào để tới mâm cơm nhà mình?",
      ],
      safety_note:
        "Người lớn cắt sẵn nguyên liệu và tránh dùng dao sắc với trẻ.",
      fallback: {
        svg_shape: "sun",
        palette_token: "warm-sun",
        symbol: "🥗",
        label: "Minh họa đĩa rau củ cầu vồng",
        audio_cue: "bell-happy",
      },
    },
  },

  // 7. Pre-K 5-6 (PREMIUM) — Traffic Safety & Logic
  {
    key: "prek-traffic-explore-card",
    title_vi: "Biển báo và quy tắc giao thông",
    summary_vi:
      "Phân biệt hình dạng và màu sắc biển báo cấm, nguy hiểm và chỉ dẫn cùng tình huống qua đường an toàn.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "world-culture",
    strand_key: "traffic-and-signs",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "reflectiveness"],
    access_tier: "premium",
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 6,
      criteria_count: 3,
      step_count: 3,
      difficulty: 5,
    },
    assets: {
      image_key: "curriculum/traffic-safety/signs-pack.webp",
      audio_key: "curriculum/traffic-safety/signs-pack-vi.mp3",
    },
    fallback: {
      svg_shape: "diamond",
      palette_token: "coral-peach",
      symbol: "🚦",
      label: "Biển báo giao thông",
      audio_cue: "bell-happy",
    },
    payload: {
      cards: [
        {
          card_key: "traffic-zebra-crossing",
          title: "Biển chỉ dẫn vạch qua đường",
          spoken_text:
            "Biển hình vuông nền xanh chỉ chỗ an toàn cho người đi bộ sang đường.",
          fun_fact:
            "Vạch trắng sọc ngang giống lưng ngựa vằn giúp tài xế nhận ra từ xa.",
          adult_prompt:
            "Luyện cùng bé quy tắc dừng lại, nhìn trái–phải–trái và nắm tay người lớn.",
          fallback: {
            svg_shape: "rounded-square",
            palette_token: "sky-blue",
            symbol: "🚶",
            label: "Vạch sang đường",
            audio_cue: "chime-soft",
          },
        },
        {
          card_key: "traffic-red-light",
          title: "Đèn tín hiệu ba màu",
          spoken_text:
            "Đèn đỏ dừng lại, đèn vàng đi chậm chuẩn bị dừng, đèn xanh được đi.",
          fun_fact:
            "Màu đỏ có bước sóng dài nên mắt người nhìn rõ ngay cả khi trời mưa sương.",
          adult_prompt:
            "Hỏi bé nếu đèn xanh bật lên nhưng vẫn có xe cứu thương đi tới thì ta làm gì.",
          fallback: {
            svg_shape: "circle",
            palette_token: "berry-rose",
            symbol: "🚦",
            label: "Đèn giao thông",
            audio_cue: "drum-warm",
          },
        },
      ],
    },
  },
  {
    key: "prek-traffic-sign-real-world",
    title_vi: "Lập bản đồ tuyến đường an toàn tới trường",
    summary_vi:
      "Bé thiết kế sơ đồ đường đi 3 mốc quen thuộc kết hợp tư duy định hướng và quy tắc an toàn.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "thinking-ef",
    strand_key: "planning-steps",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "creativity", "reflectiveness"],
    access_tier: "premium",
    estimated_minutes: 15,
    cognitive_load: {
      object_count: 6,
      criteria_count: 3,
      step_count: 4,
      difficulty: 5,
    },
    fallback: {
      svg_shape: "house",
      palette_token: "sky-blue",
      symbol: "🗺️",
      label: "Bản đồ an toàn",
      audio_cue: "marimba-up",
    },
    payload: {
      duration_minutes: 15,
      materials: [
        "1 tờ giấy A4 và bút màu xanh, đỏ, vàng",
        "2–3 nắp chai làm xe đồ chơi di chuyển trên bản đồ",
      ],
      steps: [
        "Vẽ ngôi nhà ở góc trái, trường học ở góc phải và con đường nối hai điểm có 1 ngã tư.",
        "Đặt ký hiệu vạch qua đường và đèn tín hiệu ở ngã tư rồi đánh dấu mũi tên rẽ trái/rẽ phải.",
        "Mời bé điều khiển xe nắp chai đi theo chuỗi lệnh mũi tên và giải thích khi nào phải dừng chờ.",
      ],
      taiwa_questions: [
        "Đoạn đường nào trên bản đồ bé cần chú ý quan sát kỹ nhất?",
        "Nếu có công trình sửa đường chặn lối cũ, bé sẽ vẽ lối vòng nào an toàn?",
      ],
      fallback: {
        svg_shape: "house",
        palette_token: "sky-blue",
        symbol: "🗺️",
        label: "Minh họa bản đồ giao thông",
        audio_cue: "marimba-up",
      },
    },
  },

  // 8. Pre-K 5-6 (STANDARD) — Vietnam Heritage (Story-Rhyme + Real-World)
  {
    key: "prek-heritage-story-rhyme",
    title_vi: "Đồng dao Rồng rắn lên mây",
    summary_vi:
      "Đọc nhịp đồng dao dân gian Việt Nam, cảm nhận vần điệu và câu hỏi giao tiếp tập thể.",
    kind: "story-rhyme",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "folk-rhymes-phonics",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "empathy-agency"],
    access_tier: "standard",
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 5,
      criteria_count: 2,
      step_count: 3,
      difficulty: 4,
    },
    fallback: {
      svg_shape: "cloud",
      palette_token: "warm-sun",
      symbol: "🪁",
      label: "Đồng dao Việt Nam",
      audio_cue: "marimba-up",
    },
    payload: {
      mode: "rhyme",
      pages: [
        {
          page_key: "rong-ran-page-one",
          text_vi:
            "Rồng rắn lên mây, có cây lúc lắc, có nhà hiển vinh, hỏi thăm thầy thuốc có nhà hay không?",
          spoken_text:
            "Rồng rắn lên mây, có cây lúc lắc, có nhà hiển vinh, hỏi thăm thầy thuốc có nhà hay không?",
          interactive_prompt_vi:
            "Bé chạm vào bạn đầu rồng hoặc cành cây lúc lắc để nghe nhịp trống hội nhé!",
          hotspots: [
            {
              hotspot_key: "dragon-leader",
              character_vi: "Bạn Đầu Rồng",
              reaction_vi:
                "Bạn Đầu Rồng dang rộng hai tay che chở cho cả đoàn bạn nhỏ phía sau!",
              fallback: {
                svg_shape: "star",
                palette_token: "warm-sun",
                symbol: "🐉",
                label: "Bạn Đầu Rồng",
                audio_cue: "drum-warm",
              },
            },
            {
              hotspot_key: "swaying-tree",
              character_vi: "Cây Lúc Lắc",
              reaction_vi:
                "Cành cây đung đưa rì rào theo gió mát sân đình: lúc – lắc, lúc – lắc!",
              fallback: {
                svg_shape: "leaf",
                palette_token: "meadow-green",
                symbol: "🌳",
                label: "Cây Lúc Lắc",
                audio_cue: "breeze-gentle",
              },
            },
          ],
          fallback: {
            svg_shape: "cloud",
            palette_token: "sky-blue",
            symbol: "☁️",
            label: "Đám mây đồng dao",
            audio_cue: "drum-warm",
          },
        },
        {
          page_key: "rong-ran-page-two",
          text_vi:
            "Thầy thuốc đi chơi, đi chợ, đi câu cá rồi! Cả đoàn rồng rắn lại nối đuôi nhau bước thật đều nhịp.",
          spoken_text:
            "Thầy thuốc đi chơi, đi chợ, đi câu cá rồi! Cả đoàn rồng rắn lại nối đuôi nhau bước thật đều nhịp.",
          interactive_prompt_vi:
            "Bé chạm vào ngôi nhà gỗ để hỏi thăm bác thầy thuốc lần nữa nào.",
          hotspots: [
            {
              hotspot_key: "herbal-house",
              character_vi: "Nhà Thầy Thuốc",
              reaction_vi:
                "Trong sân nhà thơm mùi lá sả, lá bưởi ấm áp, bác thầy thuốc sắp về rồi đấy!",
              fallback: {
                svg_shape: "house",
                palette_token: "sand-cream",
                symbol: "🏡",
                label: "Nhà Thầy Thuốc",
                audio_cue: "tap-wood",
              },
            },
          ],
          fallback: {
            svg_shape: "house",
            palette_token: "warm-sun",
            symbol: "🏡",
            label: "Ngôi nhà sân đình",
            audio_cue: "tap-wood",
          },
        },
        {
          page_key: "rong-ran-page-three",
          text_vi:
            "Hỏi thăm lần nữa: Thầy thuốc có nhà hay không? — Thầy thuốc có nhà! Mời đoàn rồng rắn dừng chân trò chuyện.",
          spoken_text:
            "Hỏi thăm lần nữa: Thầy thuốc có nhà hay không? Thầy thuốc có nhà! Mời đoàn rồng rắn dừng chân trò chuyện.",
          interactive_prompt_vi:
            "Chạm vào bác thầy thuốc hiền hậu để nghe lời chào thân thương nhé.",
          hotspots: [
            {
              hotspot_key: "kind-healer",
              character_vi: "Bác Thầy Thuốc",
              reaction_vi:
                "Bác thầy thuốc cười hiền: Chào các cháu ngoan, đoàn rồng rắn hôm nay đi đều bước quá!",
              fallback: {
                svg_shape: "sun",
                palette_token: "coral-peach",
                symbol: "🧑‍⚕️",
                label: "Bác Thầy Thuốc",
                audio_cue: "chime-soft",
              },
            },
          ],
          fallback: {
            svg_shape: "sun",
            palette_token: "coral-peach",
            symbol: "🥁",
            label: "Gặp bác thầy thuốc",
            audio_cue: "bell-happy",
          },
        },
        {
          page_key: "rong-ran-page-four",
          text_vi:
            "Đoàn rồng rắn nắm áo nhau thật khéo: khúc đầu vững vàng, khúc giữa nhanh nhẹn, khúc cuối cười vang không rời tay bạn!",
          spoken_text:
            "Đoàn rồng rắn nắm áo nhau thật khéo: khúc đầu vững vàng, khúc giữa nhanh nhẹn, khúc cuối cười vang không rời tay bạn!",
          interactive_prompt_vi:
            "Chạm vào bạn khúc cuối để cổ vũ cả đoàn giữ chặt hàng ngũ nào.",
          hotspots: [
            {
              hotspot_key: "tail-friend",
              character_vi: "Bạn Khúc Cuối",
              reaction_vi:
                "Khúc cuối reo vui: Tớ bám chắc vạt áo bạn phía trước rồi, cả đội mình đoàn kết lắm!",
              fallback: {
                svg_shape: "heart",
                palette_token: "berry-rose",
                symbol: "🧒",
                label: "Bạn Khúc Cuối",
                audio_cue: "marimba-up",
              },
            },
          ],
          fallback: {
            svg_shape: "star",
            palette_token: "meadow-green",
            symbol: "🤝",
            label: "Đoàn kết giữ hàng",
            audio_cue: "marimba-up",
          },
        },
        {
          page_key: "rong-ran-page-five",
          text_vi:
            "Tiếng trống hội ngân vang, cả sân vang tiếng cười giòn! Trò chơi khép lại, bạn nào cũng vui vì đã bảo vệ nhau suốt chặng đường.",
          spoken_text:
            "Tiếng trống hội ngân vang, cả sân vang tiếng cười giòn! Trò chơi khép lại, bạn nào cũng vui vì đã bảo vệ nhau suốt chặng đường.",
          interactive_prompt_vi:
            "Chạm vào trống hội để vang lên hồi trống mừng tình bạn đoàn kết!",
          hotspots: [
            {
              hotspot_key: "festival-drum",
              character_vi: "Trống Hội Sân Đình",
              reaction_vi:
                "Tùng! Tùng! Tùng! Tiếng trống ngân vang chúc mừng những người bạn nhỏ yêu thương nhau.",
              fallback: {
                svg_shape: "circle",
                palette_token: "warm-sun",
                symbol: "🥁",
                label: "Trống Hội",
                audio_cue: "bell-happy",
              },
            },
          ],
          fallback: {
            svg_shape: "circle",
            palette_token: "warm-sun",
            symbol: "🪁",
            label: "Sân hội đoàn kết",
            audio_cue: "bell-happy",
          },
        },
      ],
      closing_questions: [
        "Trong bài đồng dao vừa rồi, tiếng nào gieo vần nghe thật vui tai?",
        "Khi chơi nối đuôi nhau, vì sao cả nhóm cần giữ nhịp bước đều và che chở cho nhau?",
      ],
      emotion_choices: [
        {
          choice_key: "joyful-rhythm",
          label_vi: "Rộn ràng vui tươi",
          response_vi:
            "Nhịp đồng dao rộn ràng làm đôi chân và trái tim bé đều muốn nhún nhảy cùng bạn bè!",
          fallback: {
            svg_shape: "sun",
            palette_token: "warm-sun",
            symbol: "😄",
            label: "Rộn ràng vui tươi",
            audio_cue: "bell-happy",
          },
        },
        {
          choice_key: "warm-togetherness",
          label_vi: "Ấm áp đoàn kết",
          response_vi:
            "Khi nắm áo che chở cho nhau, ai trong đoàn rồng rắn cũng thấy yên tâm và được yêu thương.",
          fallback: {
            svg_shape: "heart",
            palette_token: "coral-peach",
            symbol: "🤗",
            label: "Ấm áp đoàn kết",
            audio_cue: "chime-soft",
          },
        },
        {
          choice_key: "curious-heritage",
          label_vi: "Tò mò muốn chơi thử",
          response_vi:
            "Tuyệt lắm! Lát nữa bé hãy rủ cả nhà nối đuôi nhau đọc vang câu đồng dao này nhé.",
          fallback: {
            svg_shape: "star",
            palette_token: "sky-blue",
            symbol: "✨",
            label: "Tò mò muốn chơi thử",
            audio_cue: "marimba-up",
          },
        },
      ],
    },
  },
  {
    key: "prek-heritage-folk-real-world",
    title_vi: "Gõ nhịp đồng dao cùng gia đình",
    summary_vi:
      "Cùng cả nhà gõ nhịp phách tre hoặc thìa gỗ đệm cho bài đồng dao quê hương.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "music-rhythm",
    strand_key: "folk-singing",
    age_stage: "pre-k-5-6",
    disposition_keys: ["creativity", "empathy-agency"],
    access_tier: "standard",
    estimated_minutes: 8,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 3,
      difficulty: 4,
    },
    fallback: {
      svg_shape: "star",
      palette_token: "coral-peach",
      symbol: "🎶",
      label: "Gõ nhịp đồng dao",
      audio_cue: "tap-wood",
    },
    payload: {
      duration_minutes: 8,
      materials: [
        "2 chiếc thìa gỗ hoặc đôi đũa tre nhẵn làm thanh phách",
        "Không gian cả nhà ngồi vòng tròn",
      ],
      steps: [
        "Đọc chậm từng câu đồng dao và gõ đều 1 nhịp mỗi 2 tiếng để bé bắt đúng tiết tấu.",
        "Chia hai đội: một đội đọc câu hỏi thăm, một đội đáp lời theo nhịp gõ vui nhộn.",
        "Khuyến khích bé tự sáng tác thêm một câu kết mới thật dí dỏm cho bài đồng dao.",
      ],
      taiwa_questions: [
        "Khi gõ nhanh hơn hay chậm hơn, bài đồng dao mang lại cảm giác khác nhau thế nào?",
        "Bé muốn dạy bài đồng dao này cho người bạn nào ở lớp?",
      ],
      fallback: {
        svg_shape: "star",
        palette_token: "coral-peach",
        symbol: "🎶",
        label: "Minh họa gõ nhịp đồng dao",
        audio_cue: "tap-wood",
      },
    },
  },
];
