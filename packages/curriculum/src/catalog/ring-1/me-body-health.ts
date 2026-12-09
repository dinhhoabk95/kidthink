import type { Activity, LearningUnit } from "#src/schema/activity";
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

export const ME_BODY_HEALTH_ACTIVITIES: readonly Activity[] = [
  // ───────────── Nhà trẻ 2–3 tuổi · unit free ─────────────
  {
    key: "toddler-body-parts-explore-card",
    title_vi: "Tay, chân, mũi của bé ở đâu nhỉ?",
    summary_vi:
      "Bé nghe tên và chỉ vào bàn tay, bàn chân, chiếc mũi của chính mình.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "physical-health",
    strand_key: "senses-health-sleep",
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
    fallback: fb("circle", "warm-sun", "🖐️", "Các bộ phận cơ thể"),
    payload: {
      cards: [
        {
          card_key: "body-hand",
          title: "Bàn tay",
          spoken_text: "Bàn tay của bé đây! Bé vẫy vẫy bàn tay nào.",
          fun_fact: "Bàn tay giúp bé cầm thìa, ôm mẹ và vỗ tay thật vui.",
          adult_prompt: "Cùng bé giơ hai bàn tay lên rồi vẫy thật nhẹ nhàng.",
          fallback: fb("circle", "coral-peach", "🖐️", "Bàn tay", "tap-wood"),
        },
        {
          card_key: "body-foot",
          title: "Bàn chân",
          spoken_text: "Bàn chân của bé đây! Bé dậm dậm bàn chân nào.",
          fun_fact: "Bàn chân giúp bé đứng vững, đi và chạy khắp nhà.",
          adult_prompt: "Cho bé dậm chân nhẹ nhàng theo nhịp đếm 1, 2, 3.",
          fallback: fb("rounded-square", "sky-blue", "🦶", "Bàn chân"),
        },
        {
          card_key: "body-nose",
          title: "Chiếc mũi",
          spoken_text: "Chiếc mũi của bé đây! Bé chạm nhẹ vào mũi nào.",
          fun_fact: "Chiếc mũi giúp bé ngửi mùi thơm của hoa và của cơm nóng.",
          adult_prompt:
            "Người lớn cầm một bông hoa không gai hoặc quả chuối đã bóc vỏ cho bé ngửi rồi nói: thơm quá! Bé chỉ ngửi, không ngậm hay ăn.",
          fallback: fb("heart", "berry-rose", "👃", "Chiếc mũi"),
        },
      ],
    },
  },
  {
    key: "toddler-body-rhyme-story-rhyme",
    title_vi: "Đồng dao: Cái mũi, cái tay",
    summary_vi:
      "Bé nghe vần điệu ngắn và chạm vào từng bộ phận cơ thể khi bài vè nhắc tới.",
    kind: "story-rhyme",
    phase: "play-create",
    domain_key: "vietnamese-language",
    strand_key: "folk-rhymes-phonics",
    age_stage: "toddler-2-3",
    disposition_keys: ["curiosity", "creativity"],
    access_tier: "free",
    estimated_minutes: 1,
    cognitive_load: {
      object_count: 2,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("heart", "coral-peach", "🎶", "Đồng dao cái mũi, cái tay"),
    payload: {
      mode: "rhyme",
      pages: [
        {
          page_key: "page-nose",
          text_vi: "Cái mũi ở đâu? Mũi đây, mũi đây!",
          spoken_text: "Cái mũi ở đâu? Mũi đây, mũi đây!",
          interactive_prompt_vi: "Bé chạm vào chiếc mũi của mình nhé.",
          hotspots: [
            {
              hotspot_key: "hotspot-nose",
              character_vi: "Chiếc mũi",
              reaction_vi: "Hít hà, hít hà, thơm quá!",
              fallback: fb("heart", "berry-rose", "👃", "Chiếc mũi"),
            },
          ],
          fallback: fb("heart", "berry-rose", "👃", "Cái mũi"),
        },
        {
          page_key: "page-hand",
          text_vi: "Bàn tay ở đâu? Tay đây, tay đây!",
          spoken_text: "Bàn tay ở đâu? Tay đây, tay đây!",
          interactive_prompt_vi: "Bé giơ bàn tay lên vẫy vẫy nào.",
          hotspots: [
            {
              hotspot_key: "hotspot-hand",
              character_vi: "Bàn tay",
              reaction_vi: "Vẫy vẫy, vỗ vỗ, bé đã thử thật chăm chú!",
              fallback: fb("circle", "coral-peach", "🖐️", "Bàn tay"),
            },
          ],
          fallback: fb("circle", "coral-peach", "🖐️", "Bàn tay"),
        },
        {
          page_key: "page-foot",
          text_vi: "Bàn chân ở đâu? Chân đây, chân đây!",
          spoken_text: "Bàn chân ở đâu? Chân đây, chân đây!",
          interactive_prompt_vi: "Bé dậm nhẹ bàn chân xuống sàn nhé.",
          hotspots: [
            {
              hotspot_key: "hotspot-foot",
              character_vi: "Bàn chân",
              reaction_vi: "Dậm dậm, thình thịch, chân bé khỏe quá!",
              fallback: fb("rounded-square", "sky-blue", "🦶", "Bàn chân"),
            },
          ],
          fallback: fb("rounded-square", "sky-blue", "🦶", "Bàn chân"),
        },
        {
          page_key: "page-all",
          text_vi: "Mũi, tay, chân đều đây! Bé của mẹ thật là xinh!",
          spoken_text: "Mũi, tay, chân đều đây! Bé của mẹ thật là xinh!",
          interactive_prompt_vi: "Bé tự ôm lấy mình thật chặt nào.",
          fallback: fb("star", "warm-sun", "🤗", "Cái ôm yêu thương"),
        },
      ],
      closing_questions: [
        "Bé chỉ lại chiếc mũi của bé cho mẹ xem nào?",
        "Bàn tay của bé đâu rồi nhỉ?",
      ],
    },
  },
  {
    key: "toddler-body-wash-hands-real-world",
    title_vi: "Rửa tay cùng bé",
    summary_vi:
      "Người lớn cầm tay bé rửa với xà phòng và xoa bọt thật nhẹ nhàng, vui vẻ.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "montessori-self-care",
    age_stage: "toddler-2-3",
    disposition_keys: ["growth-mindset"],
    access_tier: "free",
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 2,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("wave", "sky-blue", "🧼", "Rửa tay cùng bé", "breeze-gentle"),
    payload: {
      duration_minutes: 2,
      materials: [
        "1 bồn rửa thấp hoặc chậu nước ấm",
        "1 bánh xà phòng hoặc chai xà phòng bọt",
        "1 chiếc khăn mềm sạch",
      ],
      steps: [
        "Cùng bé làm ướt hai bàn tay dưới nước ấm.",
        "Xoa xà phòng thành bọt, cầm tay bé xoa hai lòng bàn tay.",
        "Xả sạch bọt, lau khô tay và nói: tay sạch rồi!",
      ],
      taiwa_questions: [
        "Bọt xà phòng trên tay bé trông như thế nào?",
        "Tay bé sạch rồi, bé thấy thế nào?",
      ],
      safety_note:
        "Luôn ở cạnh bé khi dùng nước, giữ xà phòng tránh xa mắt bé và trải khăn chống trượt dưới chân.",
      fallback: fb("wave", "sky-blue", "🧼", "Bọt xà phòng", "breeze-gentle"),
    },
  },

  // ───────────── Nhà trẻ 2–3 tuổi · unit login ─────────────
  {
    key: "toddler-body-senses-explore-card",
    title_vi: "Tai nghe, mắt nhìn, tay chạm",
    summary_vi:
      "Bé làm quen ba giác quan gần gũi: nghe tiếng chuông, nhìn màu đỏ, chạm vào lớp lông mềm.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "physical-health",
    strand_key: "senses-health-sleep",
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
    fallback: fb(
      "circle",
      "lavender-soft",
      "👂",
      "Tai nghe, mắt nhìn, tay chạm"
    ),
    payload: {
      cards: [
        {
          card_key: "sense-hear",
          title: "Tai nghe",
          spoken_text: "Tai của bé nghe tiếng chuông leng keng.",
          fun_fact: "Đôi tai nhỏ nghe được cả tiếng mẹ thì thầm.",
          adult_prompt:
            "Người lớn cầm một chiếc chuông lớn có quai chắc, rung nhẹ và hỏi: bé nghe thấy gì? Không đưa chuông nhỏ cho bé cầm hay ngậm.",
          fallback: fb("wave", "lavender-soft", "👂", "Đôi tai", "bell-happy"),
        },
        {
          card_key: "sense-see",
          title: "Mắt nhìn",
          spoken_text: "Mắt của bé nhìn thấy quả bóng màu đỏ.",
          fun_fact: "Đôi mắt nhìn thấy rất nhiều màu sắc xinh đẹp.",
          adult_prompt:
            "Chỉ cho bé một món đồ màu đỏ trong phòng và gọi tên màu.",
          fallback: fb("circle", "sky-blue", "👀", "Đôi mắt"),
        },
        {
          card_key: "sense-touch",
          title: "Tay chạm",
          spoken_text: "Tay của bé chạm vào chú thỏ bông thật mềm.",
          fun_fact: "Bàn tay cảm nhận được mềm, cứng, lạnh và ấm.",
          adult_prompt:
            "Cho bé sờ một món đồ mềm và một món đồ cứng, đều là đồ lớn không có cạnh sắc hay chi tiết nhỏ, rồi nói: mềm, cứng.",
          fallback: fb(
            "heart",
            "coral-peach",
            "🧸",
            "Bàn tay chạm",
            "tap-wood"
          ),
        },
      ],
    },
  },
  {
    key: "toddler-body-dance-real-world",
    title_vi: "Nhảy múa chỉ bộ phận cơ thể",
    summary_vi:
      "Bật nhạc vui, bé lắc tay, lắc chân, lắc đầu theo lời người lớn gọi tên.",
    kind: "real-world",
    phase: "play-create",
    domain_key: "physical-health",
    strand_key: "gross-motor",
    age_stage: "toddler-2-3",
    disposition_keys: ["creativity", "curiosity"],
    access_tier: "login",
    estimated_minutes: 1,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("star", "warm-sun", "💃", "Nhảy múa cùng bé", "drum-warm"),
    payload: {
      duration_minutes: 1,
      materials: ["Một bản nhạc vui nhịp chậm", "Khoảng sàn trống an toàn"],
      steps: [
        "Bật nhạc nhẹ và cùng bé đứng ở khoảng sàn trống.",
        "Gọi lần lượt: lắc tay, lắc chân, lắc đầu và làm mẫu cùng bé.",
        "Dừng nhạc, cùng bé ngồi xuống thở chậm và vỗ tay khen bé.",
      ],
      taiwa_questions: [
        "Bé vừa lắc bộ phận nào của cơ thể?",
        "Bé thích lắc tay hay lắc chân hơn?",
      ],
      safety_note:
        "Dọn hết vật sắc nhọn và đồ dễ vấp xung quanh, đi chân trần trên sàn không trơn.",
      fallback: fb("star", "warm-sun", "💃", "Nhảy múa", "drum-warm"),
    },
  },
  {
    key: "toddler-body-wipe-real-world",
    title_vi: "Lau tay chân bằng khăn ấm",
    summary_vi:
      "Bé tự lau tay và chân bằng khăn ấm và nghe tên từng bộ phận trong 2 phút.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "montessori-self-care",
    age_stage: "toddler-2-3",
    disposition_keys: ["growth-mindset", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("cloud", "sky-blue", "🧼", "Lau tay chân", "breeze-gentle"),
    payload: {
      duration_minutes: 2,
      materials: [
        "Một chậu nhỏ nước ấm vừa phải để làm ướt khăn",
        "Một chiếc khăn mặt nhỏ mềm",
        "Khăn bông mềm",
      ],
      steps: [
        "Cho bé ngồi vững và cùng bé thử độ ấm của khăn bằng mu bàn tay bạn.",
        "Đưa khăn cho bé tự lau tay rồi lau chân, gọi tên từng bộ phận.",
        "Lau khô bằng khăn bông và cùng bé nói: tay chân bé sạch quá!",
      ],
      taiwa_questions: [
        "Khăn ấm làm tay bé thấy thế nào?",
        "Bé vừa lau sạch bộ phận nào?",
      ],
      safety_note:
        "Không bao giờ để bé một mình gần chậu nước, kiểm tra khăn ấm vừa tay và vắt thật kỹ trước khi lau cho bé.",
      fallback: fb("cloud", "sky-blue", "🧼", "Lau tay chân", "breeze-gentle"),
    },
  },

  // ───────────── Mầm 3–4 tuổi (bổ sung pha Nghĩ & Tạo) ─────────────
  {
    key: "mam-body-match-think-play",
    title_vi: "Ghép đôi giác quan và việc làm",
    summary_vi:
      "Bé nối con mắt với việc nhìn và đôi tai với việc nghe qua trò ghép đôi.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "detail-observation",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "persistence"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("diamond", "sky-blue", "🔗", "Ghép đôi giác quan"),
    payload: {
      template: "pair-match",
      prompt_vi: "Bé nối mỗi giác quan với việc nó làm giúp bé nhé.",
      items: [
        {
          item_key: "match-eye",
          label: "Con mắt",
          match_key: "match-see",
          fallback: fb("circle", "sky-blue", "👀", "Con mắt"),
        },
        {
          item_key: "match-see",
          label: "Nhìn",
          match_key: "match-eye",
          fallback: fb("circle", "sky-blue", "🌈", "Nhìn thấy"),
        },
        {
          item_key: "match-ear",
          label: "Đôi tai",
          match_key: "match-hear",
          fallback: fb("wave", "lavender-soft", "👂", "Đôi tai"),
        },
        {
          item_key: "match-hear",
          label: "Nghe",
          match_key: "match-ear",
          fallback: fb("wave", "lavender-soft", "🎵", "Nghe thấy"),
        },
      ],
      success_feedback_vi:
        "Bé nối đúng rồi! Mắt giúp bé nhìn, tai giúp bé nghe.",
      gentle_hint_vi: "Bé thử nghĩ xem: cái nào giúp bé nghe tiếng nhạc nhé?",
    },
  },
  {
    key: "mam-body-draw-creative-lab",
    title_vi: "Vẽ bàn tay của bé",
    summary_vi:
      "Bé đặt bàn tay lên màn hình rồi vẽ viền và tô màu cho bàn tay yêu quý.",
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
    fallback: fb("star", "coral-peach", "🎨", "Vẽ bàn tay của bé"),
    payload: {
      studio: "free-draw",
      prompt_vi: "Bé vẽ viền bàn tay của mình rồi tô thật nhiều màu nhé.",
      palette_tokens: ["coral-peach", "sky-blue", "warm-sun"],
      brush_sizes: [16],
      background_symbol: "🖐️",
      completion_message_vi: "Bé đã vẽ bàn tay thật chăm chú và nhiều màu sắc!",
    },
  },
  {
    key: "mam-body-senses-milestone",
    title_vi: "Quan sát: bé gọi tên cơ thể mình",
    summary_vi:
      "Người lớn ghi nhận bé gọi tên bộ phận cơ thể và giác quan trong sinh hoạt hằng ngày.",
    kind: "milestone-check",
    phase: "apply-reflect",
    domain_key: "physical-health",
    strand_key: "senses-health-sleep",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 2,
    cognitive_load: {
      object_count: 2,
      criteria_count: 1,
      step_count: 1,
      difficulty: 1,
    },
    fallback: fb("star", "warm-sun", "📋", "Quan sát cơ thể và giác quan"),
    payload: {
      domain_context_vi:
        "Ở tuổi 3–4, bé bắt đầu gọi tên bộ phận cơ thể và hiểu mỗi giác quan có việc riêng. Người lớn chỉ quan sát nhẹ nhàng trong lúc chơi, không kiểm tra bé.",
      observations: [
        {
          observation_key: "name-body-parts",
          behavior_vi:
            "Bé chỉ và gọi tên được các bộ phận quen thuộc của cơ thể.",
          levels: {
            not_yet_vi: "Bé chưa chỉ đúng bộ phận khi được hỏi.",
            with_prompt_vi:
              "Bé chỉ đúng một số bộ phận khi người lớn làm mẫu trước.",
            confident_vi:
              "Bé tự chỉ và gọi tên đúng nhiều bộ phận như mắt, tai, mũi, tay, chân.",
          },
        },
        {
          observation_key: "link-sense-to-action",
          behavior_vi:
            "Bé nói được giác quan nào giúp mình nhìn, nghe hoặc ngửi.",
          levels: {
            not_yet_vi: "Bé chưa nối giác quan với việc nó làm.",
            with_prompt_vi:
              "Bé nối đúng khi người lớn gợi ý, ví dụ: cái gì giúp bé nghe nhạc?",
            confident_vi:
              "Bé tự nói được: mắt để nhìn, tai để nghe, mũi để ngửi.",
          },
        },
      ],
    },
  },

  // ───────────── Chồi 4–5 tuổi · unit login ─────────────
  {
    key: "choi-body-heartbeat-explore-card",
    title_vi: "Trái tim, lá phổi và đôi cơ khỏe",
    summary_vi:
      "Bé nghe tim đập, cảm nhận hơi thở và biết cơ bắp giúp bé chạy nhảy.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "physical-health",
    strand_key: "senses-health-sleep",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("heart", "berry-rose", "❤️", "Trái tim và hơi thở"),
    payload: {
      cards: [
        {
          card_key: "organ-heart",
          title: "Trái tim đập thình thịch",
          spoken_text:
            "Trái tim bằng nắm tay bé, đập suốt ngày đêm để đưa máu đi khắp cơ thể.",
          fun_fact:
            "Sau khi chạy nhảy, tim đập nhanh hơn để cơ thể có thêm sức.",
          adult_prompt:
            "Đặt bàn tay bé lên ngực rồi cùng nghe: thình thịch, thình thịch.",
          fallback: fb("heart", "berry-rose", "❤️", "Trái tim", "drum-warm"),
        },
        {
          card_key: "organ-lungs",
          title: "Lá phổi hít vào, thở ra",
          spoken_text:
            "Hai lá phổi phồng lên khi bé hít vào và xẹp xuống khi bé thở ra.",
          fun_fact: "Mỗi ngày bé hít thở hàng nghìn lần mà không cần nhớ.",
          adult_prompt:
            "Cùng bé đặt tay lên bụng, hít vào thật sâu rồi thở ra chậm rãi.",
          fallback: fb("cloud", "sky-blue", "🫁", "Lá phổi", "breeze-gentle"),
        },
        {
          card_key: "organ-muscle",
          title: "Đôi cơ khỏe mạnh",
          spoken_text:
            "Cơ bắp co lại và duỗi ra giúp bé chạy, nhảy và nhấc đồ chơi.",
          fun_fact: "Bé vận động càng nhiều thì cơ bắp càng khỏe.",
          adult_prompt:
            "Cho bé co tay lên rồi sờ nhẹ phần cơ cứng lên ở cánh tay.",
          fallback: fb("star", "warm-sun", "💪", "Cơ bắp khỏe", "tap-wood"),
        },
      ],
    },
  },
  {
    key: "choi-body-organs-think-play",
    title_vi: "Cơ quan nào giúp việc gì?",
    summary_vi:
      "Bé xếp mũi, phổi, răng, lưỡi vào đúng nhóm: giúp thở hoặc giúp ăn uống.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "cause-effect",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "persistence"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("diamond", "meadow-green", "🧩", "Phân nhóm cơ quan"),
    payload: {
      template: "sort-groups",
      prompt_vi:
        "Bé xếp mỗi bộ phận vào nhóm giúp bé thở hoặc nhóm giúp bé ăn nhé.",
      items: [
        {
          item_key: "sort-lungs",
          label: "Lá phổi",
          group: "Giúp bé thở",
          fallback: fb("cloud", "sky-blue", "🫁", "Lá phổi"),
        },
        {
          item_key: "sort-nose",
          label: "Chiếc mũi",
          group: "Giúp bé thở",
          fallback: fb("heart", "berry-rose", "👃", "Chiếc mũi"),
        },
        {
          item_key: "sort-teeth",
          label: "Hàm răng",
          group: "Giúp bé ăn",
          fallback: fb("star", "sand-cream", "🦷", "Hàm răng"),
        },
        {
          item_key: "sort-tongue",
          label: "Chiếc lưỡi",
          group: "Giúp bé ăn",
          fallback: fb("leaf", "coral-peach", "👅", "Chiếc lưỡi"),
        },
      ],
      success_feedback_vi:
        "Bé xếp đúng rồi! Mũi và phổi giúp bé thở, răng và lưỡi giúp bé ăn.",
      gentle_hint_vi:
        "Bé thử nghĩ xem: bộ phận này giúp bé hít thở hay nhai thức ăn?",
    },
  },
  {
    key: "choi-body-pulse-creative-lab",
    title_vi: "Gõ nhịp tim cùng ba nốt nhạc",
    summary_vi:
      "Bé chạm ba nốt nhạc và trống để tạo nhịp thình thịch giống nhịp tim.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "music-rhythm",
    strand_key: "rhythm-clapping",
    age_stage: "choi-4-5",
    disposition_keys: ["creativity", "persistence"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 5,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("wave", "berry-rose", "🥁", "Gõ nhịp tim", "drum-warm"),
    payload: {
      studio: "music-pad",
      prompt_vi:
        "Bé gõ trống chậm như tim lúc nghỉ, rồi gõ nhanh như khi vừa chạy xong.",
      palette_tokens: ["berry-rose", "warm-sun", "sky-blue"],
      notes: [
        {
          note_key: "note-do",
          label_vi: "Nốt đô",
          pitch: "do",
          octave: 4,
          palette_token: "berry-rose",
        },
        {
          note_key: "note-mi",
          label_vi: "Nốt mi",
          pitch: "mi",
          octave: 4,
          palette_token: "warm-sun",
        },
        {
          note_key: "note-sol",
          label_vi: "Nốt sol",
          pitch: "sol",
          octave: 4,
          palette_token: "sky-blue",
        },
      ],
      rhythm_pads: [
        {
          pad_key: "pad-heart-slow",
          label_vi: "Tim đập chậm",
          cue: "drum-warm",
        },
        {
          pad_key: "pad-heart-fast",
          label_vi: "Tim đập nhanh",
          cue: "tap-wood",
        },
      ],
      completion_message_vi:
        "Bé đã lắng nghe và sáng tác nhịp tim thật chăm chú!",
    },
  },
  {
    key: "choi-body-pulse-real-world",
    title_vi: "Nghe nhịp tim sau khi nhảy",
    summary_vi: "Bé so sánh nhịp tim lúc nghỉ và sau khi nhảy bật tại chỗ.",
    kind: "real-world",
    phase: "apply-reflect",
    domain_key: "physical-health",
    strand_key: "gross-motor",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 3,
      difficulty: 2,
    },
    fallback: fb(
      "heart",
      "coral-peach",
      "🏃",
      "Nhịp tim sau khi nhảy",
      "drum-warm"
    ),
    payload: {
      duration_minutes: 5,
      materials: [
        "Khoảng sàn trống an toàn",
        "Một cốc nước mát",
        "Hai bàn tay để đặt lên ngực",
      ],
      steps: [
        "Cho bé ngồi yên 1 phút, đặt tay lên ngực và cùng nghe nhịp tim lúc nghỉ.",
        "Cho bé nhảy bật tại chỗ 10 lần, rồi đặt tay lên ngực nghe lại nhịp tim.",
        "Ngồi nghỉ hít thở chậm, uống nước và nghe xem tim có chậm lại không.",
      ],
      taiwa_questions: [
        "Tim của bé đập thế nào khi ngồi yên và khi vừa nhảy xong?",
        "Vì sao cơ thể cần tim đập nhanh hơn khi vận động?",
      ],
      safety_note:
        "Nếu bé thấy mệt hoặc chóng mặt thì cho bé ngồi nghỉ ngay và uống nước.",
      fallback: fb("heart", "coral-peach", "🏃", "Nghe nhịp tim", "drum-warm"),
    },
  },

  // ───────────── Chồi 4–5 tuổi · unit standard ─────────────
  {
    key: "choi-body-germs-story-rhyme",
    title_vi: "Chú xà phòng và đội quân vi khuẩn",
    summary_vi:
      "Truyện ngắn kể chú xà phòng giúp bé đuổi vi khuẩn nhỏ xíu khỏi đôi tay.",
    kind: "story-rhyme",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "storytelling-expression",
    age_stage: "choi-4-5",
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "standard",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb(
      "cloud",
      "sky-blue",
      "🫧",
      "Chú xà phòng và vi khuẩn",
      "bell-happy"
    ),
    payload: {
      mode: "story",
      pages: [
        {
          page_key: "germs-page-1",
          text_vi:
            "Sau giờ chơi cát, bàn tay bé Bin dính đầy đất. Những chú vi khuẩn nhỏ xíu cũng nhảy lên tay Bin.",
          spoken_text:
            "Sau giờ chơi cát, bàn tay bé Bin dính đầy đất. Những chú vi khuẩn nhỏ xíu cũng nhảy lên tay Bin.",
          interactive_prompt_vi: "Bé nhìn xem tay Bin đang có gì nào?",
          hotspots: [
            {
              hotspot_key: "hotspot-dirty-hand",
              character_vi: "Bàn tay Bin",
              reaction_vi: "Ôi, tay mình lấm lem quá!",
              fallback: fb("circle", "sand-cream", "🖐️", "Bàn tay lấm lem"),
            },
          ],
          fallback: fb("circle", "sand-cream", "🏖️", "Chơi cát"),
        },
        {
          page_key: "germs-page-2",
          text_vi:
            "Bin định cầm bánh ăn luôn. Chú xà phòng thì thầm: Khoan đã Bin ơi, mình cùng rửa tay nhé!",
          spoken_text:
            "Bin định cầm bánh ăn luôn. Chú xà phòng thì thầm: Khoan đã Bin ơi, mình cùng rửa tay nhé!",
          interactive_prompt_vi:
            "Bé chạm vào chú xà phòng để nghe chú nói nhé.",
          hotspots: [
            {
              hotspot_key: "hotspot-soap",
              character_vi: "Chú xà phòng",
              reaction_vi: "Mình sẽ giúp bạn thật sạch sẽ!",
              fallback: fb("wave", "sky-blue", "🧼", "Chú xà phòng"),
            },
          ],
          fallback: fb("wave", "sky-blue", "🧼", "Chú xà phòng"),
        },
        {
          page_key: "germs-page-3",
          text_vi:
            "Bin xoa xà phòng thành bọt, xoa lòng bàn tay, mu bàn tay và kẽ ngón. Các chú vi khuẩn trôi theo nước, tạm biệt!",
          spoken_text:
            "Bin xoa xà phòng thành bọt, xoa lòng bàn tay, mu bàn tay và kẽ ngón. Các chú vi khuẩn trôi theo nước, tạm biệt!",
          interactive_prompt_vi: "Bé làm động tác xoa tay cùng Bin nào.",
          fallback: fb(
            "wave",
            "meadow-green",
            "🫧",
            "Xoa bọt xà phòng",
            "breeze-gentle"
          ),
        },
        {
          page_key: "germs-page-4",
          text_vi:
            "Tay Bin sạch bong, thơm mùi xà phòng. Bin vui vẻ cầm bánh ăn và nói: cảm ơn chú xà phòng!",
          spoken_text:
            "Tay Bin sạch bong, thơm mùi xà phòng. Bin vui vẻ cầm bánh ăn và nói: cảm ơn chú xà phòng!",
          interactive_prompt_vi: "Bé thử nói cảm ơn chú xà phòng nhé.",
          fallback: fb("star", "warm-sun", "😊", "Tay sạch bong", "bell-happy"),
        },
      ],
      closing_questions: [
        "Khi nào bé cần rửa tay?",
        "Bé nghĩ vì sao chú xà phòng giúp tay sạch?",
      ],
      emotion_choices: [
        {
          choice_key: "feel-proud",
          label_vi: "Tự hào",
          response_vi: "Bé cảm thấy tự hào vì đã rửa tay sạch giống Bin.",
          fallback: fb("star", "warm-sun", "😊", "Tự hào"),
        },
        {
          choice_key: "feel-curious",
          label_vi: "Tò mò",
          response_vi: "Bé thấy tò mò về những chú vi khuẩn nhỏ xíu.",
          fallback: fb("circle", "lavender-soft", "🤔", "Tò mò"),
        },
      ],
    },
  },
  {
    key: "choi-body-wash-sequence-think-play",
    title_vi: "Sắp xếp các bước rửa tay",
    summary_vi:
      "Bé xếp thứ tự bốn bước rửa tay: làm ướt, xoa xà phòng, xả nước, lau khô.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "planning-steps",
    age_stage: "choi-4-5",
    disposition_keys: ["persistence", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 3,
      difficulty: 2,
    },
    fallback: fb("diamond", "sky-blue", "🔢", "Thứ tự rửa tay"),
    payload: {
      template: "sequence-pattern",
      prompt_vi: "Bé sắp xếp các bước rửa tay theo thứ tự từ đầu đến cuối nhé.",
      items: [
        {
          item_key: "wash-step-wet",
          label: "Làm ướt tay",
          order_index: 0,
          fallback: fb("wave", "sky-blue", "💧", "Làm ướt tay"),
        },
        {
          item_key: "wash-step-soap",
          label: "Xoa xà phòng",
          order_index: 1,
          fallback: fb("cloud", "lavender-soft", "🧼", "Xoa xà phòng"),
        },
        {
          item_key: "wash-step-rinse",
          label: "Xả nước sạch",
          order_index: 2,
          fallback: fb("wave", "meadow-green", "🚿", "Xả nước sạch"),
        },
        {
          item_key: "wash-step-dry",
          label: "Lau khô tay",
          order_index: 3,
          fallback: fb("rounded-square", "sand-cream", "🧻", "Lau khô tay"),
        },
      ],
      success_feedback_vi: "Bé sắp xếp đúng rồi! Tay sạch bong như mới.",
      gentle_hint_vi:
        "Bé thử nghĩ xem: mình cần làm ướt tay trước hay lau khô trước nhỉ?",
    },
  },
  {
    key: "choi-body-feel-sick-inquiry",
    title_vi: "Khi cơ thể bé hơi mệt",
    summary_vi:
      "Bé và người lớn trò chuyện về cảm giác khi mệt và cách chăm sóc bản thân.",
    kind: "inquiry-dialogue",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "emotion-regulation",
    age_stage: "choi-4-5",
    disposition_keys: ["empathy-agency", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 3,
      difficulty: 2,
    },
    fallback: fb("heart", "lavender-soft", "🤒", "Khi cơ thể bé hơi mệt"),
    payload: {
      scenario_vi:
        "Bạn Mai đi học về thấy người hơi nóng và mệt, không muốn chơi như mọi ngày.",
      focus: "sel",
      scene_symbols: ["🤒", "🛏️", "💧"],
      open_questions: [
        "Theo bé, cơ thể bạn Mai đang muốn nói với bạn điều gì?",
        "Bạn Mai có thể làm gì để cơ thể mau khỏe lại?",
        "Khi bé thấy mệt, bé thường nói với ai?",
      ],
      thought_starters: [
        "Nằm nghỉ cho khỏe",
        "Uống nước ấm",
        "Nói với mẹ hoặc cô giáo",
      ],
      adult_facilitation_tip_vi:
        "Chấp nhận mọi câu trả lời của bé, nhắc rằng nói ra khi mệt là việc làm đáng khen; không dùng lời dọa dẫm về bệnh tật.",
      closing_message_vi:
        "Cảm ơn bé đã chia sẻ! Biết lắng nghe cơ thể mình là điều rất tuyệt.",
    },
  },

  // ───────────── Lá 5–6 tuổi · unit login ─────────────
  {
    key: "prek-body-defense-explore-card",
    title_vi: "Cơ thể bé tự bảo vệ mình",
    summary_vi:
      "Bé tìm hiểu làn da, giấc ngủ và rau củ giúp cơ thể khỏe mạnh, ít bị ốm.",
    kind: "explore-card",
    phase: "discover",
    domain_key: "physical-health",
    strand_key: "senses-health-sleep",
    age_stage: "pre-k-5-6",
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("star", "meadow-green", "🛡️", "Cơ thể tự bảo vệ"),
    payload: {
      cards: [
        {
          card_key: "defense-skin",
          title: "Làn da là tấm áo giáp",
          spoken_text:
            "Làn da bao quanh cơ thể, giúp ngăn bụi bẩn và vi khuẩn chui vào bên trong.",
          fun_fact: "Da của bé tự lành khi bị xước nhẹ.",
          adult_prompt:
            "Cùng bé tìm một vết xước đã lành trên tay hay chân và kể lại chuyện của nó.",
          fallback: fb("rounded-square", "coral-peach", "🛡️", "Làn da"),
        },
        {
          card_key: "defense-sleep",
          title: "Giấc ngủ giúp bé lớn",
          spoken_text:
            "Khi bé ngủ, cơ thể nghỉ ngơi, sửa chữa và giúp bé cao lên mỗi ngày.",
          fun_fact:
            "Bé 5–6 tuổi cần ngủ khoảng mười đến mười ba tiếng mỗi ngày.",
          adult_prompt:
            "Hỏi bé: sau một giấc ngủ ngon, buổi sáng bé thấy cơ thể thế nào?",
          fallback: fb(
            "cloud",
            "lavender-soft",
            "😴",
            "Giấc ngủ ngon",
            "breeze-gentle"
          ),
        },
        {
          card_key: "defense-veggie",
          title: "Rau củ và nước giúp bé khỏe",
          spoken_text:
            "Ăn rau củ và uống đủ nước giúp cơ thể có sức chống lại mệt mỏi.",
          fun_fact: "Rau củ nhiều màu có nhiều chất tốt khác nhau cho cơ thể.",
          adult_prompt:
            "Cùng bé kể ba loại rau củ khác màu mà bé đã ăn trong tuần này.",
          fallback: fb("leaf", "meadow-green", "🥦", "Rau củ"),
        },
      ],
    },
  },
  {
    key: "prek-body-tay-literacy-trace",
    title_vi: "Ghép vần: t + ay = tay",
    summary_vi: "Bé nghe và ghép âm đầu t với vần ay để đọc được từ tay.",
    kind: "literacy-trace",
    phase: "play-create",
    domain_key: "vietnamese-language",
    strand_key: "syllable-blending",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "persistence"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 5,
      criteria_count: 2,
      step_count: 2,
      difficulty: 3,
    },
    fallback: fb("diamond", "coral-peach", "🖐️", "Ghép vần tay"),
    payload: {
      mode: "syllable-blend",
      target_grapheme: "tay",
      spoken_phoneme: "tay",
      prompt_vi: "Bé ghép âm t với vần ay để đọc từ chỉ bộ phận cơ thể nhé.",
      example_words: [
        {
          word: "tay",
          spoken_text: "tay",
          fallback: fb("circle", "coral-peach", "🖐️", "Bàn tay"),
        },
        {
          word: "tai",
          spoken_text: "tai",
          fallback: fb("wave", "lavender-soft", "👂", "Đôi tai"),
        },
        {
          word: "tóc",
          spoken_text: "tóc",
          fallback: fb("leaf", "sand-cream", "💇", "Mái tóc"),
        },
      ],
      blend: {
        onset: "t",
        spoken_onset: "tờ",
        rime: "ay",
        spoken_rime: "ay",
        result: "tay",
        spoken_result: "tay",
      },
      distractor_parts: [
        { text: "m", spoken_text: "mờ" },
        { text: "ân", spoken_text: "ân" },
        { text: "ắt", spoken_text: "ắt" },
      ],
      success_feedback_vi: "Bé ghép đúng rồi! t với ay thành tay.",
      gentle_hint_vi: "Bé thử đọc chậm: tờ, ay, tay nhé.",
    },
  },
  {
    key: "prek-body-memory-think-play",
    title_vi: "Lật thẻ bộ phận cơ thể",
    summary_vi:
      "Bé lật và nhớ vị trí các thẻ bộ phận cơ thể để tìm đủ các cặp giống nhau.",
    kind: "think-play",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "working-memory",
    age_stage: "pre-k-5-6",
    disposition_keys: ["persistence", "growth-mindset"],
    access_tier: "login",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 8,
      criteria_count: 1,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("diamond", "lavender-soft", "🃏", "Lật thẻ cơ thể"),
    payload: {
      template: "memory-cards",
      prompt_vi:
        "Bé lật hai thẻ một lần và tìm các cặp bộ phận cơ thể giống nhau.",
      items: [
        {
          item_key: "mem-eye",
          label: "Mắt",
          fallback: fb("circle", "sky-blue", "👀", "Mắt"),
        },
        {
          item_key: "mem-ear",
          label: "Tai",
          fallback: fb("wave", "lavender-soft", "👂", "Tai"),
        },
        {
          item_key: "mem-nose",
          label: "Mũi",
          fallback: fb("heart", "berry-rose", "👃", "Mũi"),
        },
        {
          item_key: "mem-mouth",
          label: "Miệng",
          fallback: fb("leaf", "coral-peach", "👄", "Miệng"),
        },
      ],
      success_feedback_vi: "Bé đã nhớ thật chăm chú và tìm đủ các cặp rồi.",
      gentle_hint_vi: "Bé thử nhớ lại xem thẻ mắt vừa nằm ở đâu nhé.",
    },
  },
  {
    key: "prek-body-checkup-milestone",
    title_vi: "Quan sát: bé tự chăm sóc sức khỏe",
    summary_vi:
      "Người lớn ghi nhận bé biết rửa tay, uống nước và nói khi cơ thể thấy mệt.",
    kind: "milestone-check",
    phase: "apply-reflect",
    domain_key: "physical-health",
    strand_key: "senses-health-sleep",
    age_stage: "pre-k-5-6",
    disposition_keys: ["growth-mindset", "empathy-agency"],
    access_tier: "login",
    estimated_minutes: 3,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("star", "warm-sun", "📋", "Quan sát chăm sóc sức khỏe"),
    payload: {
      domain_context_vi:
        "Ở tuổi 5–6, bé bắt đầu chủ động chăm sóc cơ thể và nói ra khi thấy khó chịu. Người lớn quan sát trong sinh hoạt thường ngày, không đánh giá hay so sánh bé với bạn.",
      observations: [
        {
          observation_key: "self-hygiene-habit",
          behavior_vi: "Bé tự nhớ rửa tay trước khi ăn và sau khi đi vệ sinh.",
          levels: {
            not_yet_vi: "Bé chưa tự rửa tay, cần người lớn làm cùng.",
            with_prompt_vi: "Bé rửa tay khi người lớn nhắc.",
            confident_vi: "Bé tự rửa tay đúng lúc mà không cần nhắc.",
          },
        },
        {
          observation_key: "tell-body-feeling",
          behavior_vi:
            "Bé nói cho người lớn biết khi cơ thể thấy mệt, đau hoặc khó chịu.",
          levels: {
            not_yet_vi: "Bé chưa nói ra khi thấy mệt hoặc đau.",
            with_prompt_vi:
              "Bé nói được khi người lớn hỏi: bé thấy trong người thế nào?",
            confident_vi:
              "Bé tự nói được chỗ nào đau hoặc mệt và nhờ người lớn giúp.",
          },
        },
        {
          observation_key: "drink-water-habit",
          behavior_vi:
            "Bé nhớ uống nước đủ trong ngày, nhất là sau khi vận động.",
          levels: {
            not_yet_vi: "Bé thường chưa nhớ uống nước khi khát.",
            with_prompt_vi: "Bé uống nước khi người lớn nhắc.",
            confident_vi:
              "Bé tự lấy nước uống khi thấy khát hoặc sau khi chạy nhảy.",
          },
        },
      ],
    },
  },

  // ───────────── Lá 5–6 tuổi · unit standard ─────────────
  {
    key: "prek-body-mui-literacy-trace",
    title_vi: "Dấu thanh và chiếc mũi: mũi hay mùi?",
    summary_vi:
      "Bé nghe và chọn đúng từ mũi, phân biệt với mùi, múi, mủi, mụi bằng dấu thanh.",
    kind: "literacy-trace",
    phase: "play-create",
    domain_key: "vietnamese-language",
    strand_key: "vietnamese-letters-tones",
    age_stage: "pre-k-5-6",
    disposition_keys: ["multiliteracy", "curiosity"],
    access_tier: "standard",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 2,
      difficulty: 3,
    },
    fallback: fb("heart", "berry-rose", "👃", "Dấu thanh của từ mũi"),
    payload: {
      mode: "tone-mark",
      base_syllable: "mui",
      target_grapheme: "mũi",
      spoken_phoneme: "mũi",
      prompt_vi:
        "Bé nghe và chọn đúng từ mũi, bộ phận giúp bé ngửi mùi thơm nhé.",
      example_words: [
        {
          word: "mũi",
          spoken_text: "mũi",
          fallback: fb("heart", "berry-rose", "👃", "Chiếc mũi"),
        },
        {
          word: "mùi",
          spoken_text: "mùi",
          fallback: fb("cloud", "meadow-green", "🌸", "Mùi thơm"),
        },
      ],
      choices: [
        {
          choice_key: "choice-mui-huyen",
          grapheme: "mùi",
          spoken_text: "mùi",
          is_target: false,
        },
        {
          choice_key: "choice-mui-sac",
          grapheme: "múi",
          spoken_text: "múi",
          is_target: false,
        },
        {
          choice_key: "choice-mui-nga",
          grapheme: "mũi",
          spoken_text: "mũi",
          is_target: true,
        },
        {
          choice_key: "choice-mui-nang",
          grapheme: "mụi",
          spoken_text: "mụi",
          is_target: false,
        },
      ],
      success_feedback_vi:
        "Bé chọn đúng rồi! Dấu ngã trên chữ u cho ta từ mũi.",
      gentle_hint_vi:
        "Bé thử nghe lại: mũi, giọng hơi ngắt rồi vút lên cao nhé.",
    },
  },
  {
    key: "prek-body-health-collage-creative-lab",
    title_vi: "Dán hình một ngày khỏe mạnh",
    summary_vi:
      "Bé chọn các hình dán như nước, rau củ, giấc ngủ, vận động để làm tấm áp phích cơ thể khỏe.",
    kind: "creative-lab",
    phase: "play-create",
    domain_key: "visual-arts",
    strand_key: "crafts-modeling",
    age_stage: "pre-k-5-6",
    disposition_keys: ["creativity", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 7,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("sun", "meadow-green", "🌞", "Một ngày khỏe mạnh"),
    payload: {
      studio: "collage-mix",
      prompt_vi:
        "Bé chọn các hình dán giúp cơ thể khỏe mạnh và xếp thành tấm áp phích của riêng bé.",
      palette_tokens: ["meadow-green", "sky-blue"],
      stickers: [
        { sticker_key: "sticker-water", label: "Uống nước", symbol: "💧" },
        { sticker_key: "sticker-veggie", label: "Ăn rau củ", symbol: "🥦" },
        { sticker_key: "sticker-sleep", label: "Ngủ ngon", symbol: "😴" },
        { sticker_key: "sticker-run", label: "Chạy nhảy", symbol: "🏃" },
        { sticker_key: "sticker-wash", label: "Rửa tay", symbol: "🧼" },
      ],
      completion_message_vi:
        "Bé đã chọn hình thật chăm chú! Mỗi hình đều giúp cơ thể khỏe hơn.",
    },
  },
  {
    key: "prek-body-sleep-inquiry",
    title_vi: "Vì sao cơ thể cần ngủ?",
    summary_vi:
      "Đối thoại mở về giấc ngủ: cơ thể làm gì khi bé ngủ và vì sao bé cần nghỉ ngơi.",
    kind: "inquiry-dialogue",
    phase: "apply-reflect",
    domain_key: "sel-life-skills",
    strand_key: "p4c-tokkatsu",
    age_stage: "pre-k-5-6",
    disposition_keys: ["reflectiveness", "curiosity"],
    access_tier: "standard",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("cloud", "lavender-soft", "🌙", "Vì sao cơ thể cần ngủ"),
    payload: {
      scenario_vi:
        "Tối nay bạn Khôi không muốn đi ngủ vì còn muốn chơi tiếp, nhưng mẹ nói cơ thể cần nghỉ ngơi.",
      focus: "p4c",
      scene_symbols: ["🌙", "🛏️", "🧸"],
      open_questions: [
        "Theo bé, cơ thể của bạn Khôi làm gì khi bạn ấy ngủ?",
        "Nếu một ngày bé không được ngủ đủ, bé nghĩ cơ thể sẽ thế nào?",
        "Bé có cách nào để dễ ngủ hơn khi chưa buồn ngủ?",
      ],
      thought_starters: [
        "Cơ thể đang nghỉ ngơi",
        "Mình sẽ lớn lên khi ngủ",
        "Nghe một bài hát nhẹ nhàng",
      ],
      adult_facilitation_tip_vi:
        "Hỏi thêm vì sao sau mỗi câu trả lời, ghi nhận ý nghĩ riêng của bé và tránh kết luận đúng sai.",
      closing_message_vi:
        "Cảm ơn bé đã suy nghĩ cùng mình! Mỗi bạn nhỏ đều có cách riêng để ngủ ngon.",
    },
  },
];

export const ME_BODY_HEALTH_UNITS: readonly LearningUnit[] = [
  {
    key: "toddler-body-parts-free",
    title_vi: "Tay, Chân, Mũi Của Bé",
    summary_vi:
      "Bé 2–3 tuổi gọi tên bộ phận cơ thể, đọc đồng dao vui và tập rửa tay cùng người lớn.",
    theme_key: "me-body-health",
    age_stage: "toddler-2-3",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "vietnamese-language", "sel-life-skills"],
    disposition_keys: ["curiosity", "growth-mindset"],
    access_tier: "free",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-body-parts-explore-card",
      "toddler-body-rhyme-story-rhyme",
      "toddler-body-wash-hands-real-world",
    ],
    adult_guidance_vi:
      "Ngồi cạnh bé, làm mẫu động tác trước rồi để bé tự thử; khen bé khi bé cố gắng chứ không đòi bé làm đúng ngay.",
    fallback: fb("circle", "warm-sun", "🖐️", "Tay, chân, mũi của bé"),
  },
  {
    key: "toddler-body-senses-login",
    title_vi: "Giác Quan Đầu Tiên Của Bé",
    summary_vi:
      "Bé làm quen tai nghe, mắt nhìn, tay chạm, nhảy múa theo nhạc và lau tay chân bằng khăn ấm.",
    theme_key: "me-body-health",
    age_stage: "toddler-2-3",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "sel-life-skills"],
    disposition_keys: ["curiosity", "creativity"],
    access_tier: "login",
    estimated_minutes: 5,
    activity_keys: [
      "toddler-body-senses-explore-card",
      "toddler-body-dance-real-world",
      "toddler-body-wipe-real-world",
    ],
    adult_guidance_vi:
      "Chơi chậm rãi, nói ngắn gọn từng từ một; dừng lại ngay khi bé mệt hoặc mất hứng.",
    fallback: fb("wave", "lavender-soft", "👂", "Giác quan đầu tiên của bé"),
  },
  {
    key: "mam-body-play-login",
    title_vi: "Cơ Thể Bé Biết Làm Gì?",
    summary_vi:
      "Bé ghép đôi giác quan với việc nó làm, vẽ bàn tay yêu quý và được ghi nhận bước tiến nhỏ.",
    theme_key: "me-body-health",
    age_stage: "mam-3-4",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "thinking-ef", "visual-arts"],
    disposition_keys: ["curiosity", "creativity"],
    access_tier: "login",
    estimated_minutes: 8,
    activity_keys: [
      "mam-body-match-think-play",
      "mam-body-draw-creative-lab",
      "mam-body-senses-milestone",
    ],
    adult_guidance_vi:
      "Để bé tự chọn và thử lại thoải mái; phần quan sát ở cuối chỉ dành cho người lớn ghi chú nhẹ nhàng.",
    fallback: fb("diamond", "sky-blue", "🔗", "Cơ thể bé biết làm gì"),
  },
  {
    key: "choi-body-heartbeat-login",
    title_vi: "Nhịp Tim Thình Thịch",
    summary_vi:
      "Bé nghe tim đập, phân nhóm cơ quan, gõ nhịp tim bằng nhạc và so sánh nhịp tim sau khi nhảy.",
    theme_key: "me-body-health",
    age_stage: "choi-4-5",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "thinking-ef", "music-rhythm"],
    disposition_keys: ["curiosity", "reflectiveness"],
    access_tier: "login",
    estimated_minutes: 14,
    activity_keys: [
      "choi-body-heartbeat-explore-card",
      "choi-body-organs-think-play",
      "choi-body-pulse-creative-lab",
      "choi-body-pulse-real-world",
    ],
    adult_guidance_vi:
      "Đặt câu hỏi mở và để bé tự cảm nhận nhịp tim của mình; không dùng máy đo, chỉ cần bàn tay đặt lên ngực.",
    fallback: fb("heart", "berry-rose", "❤️", "Nhịp tim thình thịch"),
  },
  {
    key: "choi-body-germs-standard",
    title_vi: "Chú Xà Phòng Và Đội Quân Vi Khuẩn",
    summary_vi:
      "Truyện, trò xếp thứ tự các bước rửa tay và cuộc trò chuyện về cách chăm sóc cơ thể khi mệt.",
    theme_key: "me-body-health",
    age_stage: "choi-4-5",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "thinking-ef", "sel-life-skills"],
    disposition_keys: ["empathy-agency", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 12,
    activity_keys: [
      "choi-body-germs-story-rhyme",
      "choi-body-wash-sequence-think-play",
      "choi-body-feel-sick-inquiry",
    ],
    adult_guidance_vi:
      "Kể chuyện chậm rãi, để bé xen vào kể thêm; trong phần trò chuyện, chỉ lắng nghe và hỏi thêm vì sao.",
    fallback: fb("cloud", "sky-blue", "🫧", "Xà phòng và vi khuẩn"),
  },
  {
    key: "prek-body-vocab-login",
    title_vi: "Cơ Thể Tự Bảo Vệ Và Từ Vựng Về Cơ Thể",
    summary_vi:
      "Bé khám phá cách cơ thể tự bảo vệ, ghép vần từ tay, lật thẻ trí nhớ và tự đánh giá thói quen sức khỏe.",
    theme_key: "me-body-health",
    age_stage: "pre-k-5-6",
    primary_domain_key: "physical-health",
    domain_keys: ["physical-health", "vietnamese-language", "thinking-ef"],
    disposition_keys: ["multiliteracy", "persistence"],
    access_tier: "login",
    estimated_minutes: 15,
    activity_keys: [
      "prek-body-defense-explore-card",
      "prek-body-tay-literacy-trace",
      "prek-body-memory-think-play",
      "prek-body-checkup-milestone",
    ],
    adult_guidance_vi:
      "Cho bé tự đọc và tự thử; nếu bé chưa ghép đúng, cùng bé đọc chậm lại. Phần quan sát cuối chỉ là ghi chú của người lớn.",
    fallback: fb("star", "meadow-green", "🛡️", "Cơ thể tự bảo vệ"),
  },
  {
    key: "prek-body-tone-standard",
    title_vi: "Dấu Thanh, Áp Phích Và Giấc Ngủ",
    summary_vi:
      "Bé phân biệt dấu thanh qua từ mũi, làm tấm áp phích khỏe mạnh và suy nghĩ vì sao cơ thể cần ngủ.",
    theme_key: "me-body-health",
    age_stage: "pre-k-5-6",
    primary_domain_key: "vietnamese-language",
    domain_keys: ["vietnamese-language", "visual-arts", "sel-life-skills"],
    disposition_keys: ["multiliteracy", "reflectiveness"],
    access_tier: "standard",
    estimated_minutes: 15,
    activity_keys: [
      "prek-body-mui-literacy-trace",
      "prek-body-health-collage-creative-lab",
      "prek-body-sleep-inquiry",
    ],
    adult_guidance_vi:
      "Đọc chậm từng từ cùng bé, để bé tự chọn hình dán; trong phần trò chuyện hãy tôn trọng mọi suy nghĩ của bé.",
    fallback: fb("heart", "berry-rose", "👃", "Dấu thanh và giấc ngủ"),
  },
];
