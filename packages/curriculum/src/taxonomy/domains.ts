import type { DomainDefinition } from "#src/schema/registry";

export const DOMAINS: readonly DomainDefinition[] = [
  {
    key: "mathematics",
    name_vi: "Toán học & Tiền toán",
    short_name_vi: "Toán học",
    strands: [
      { key: "counting-one-to-one", name_vi: "Đếm và tương ứng 1–1" },
      { key: "number-quantity", name_vi: "Nhận diện số và lượng" },
      { key: "comparison-measurement", name_vi: "So sánh và đo lường" },
      { key: "shapes-solids", name_vi: "Hình phẳng và hình khối" },
      { key: "spatial-orientation", name_vi: "Định hướng không gian" },
      { key: "patterns-rules", name_vi: "Quy luật (Pattern)" },
      { key: "classification-sets", name_vi: "Phân loại tập hợp" },
      { key: "compose-decompose", name_vi: "Tách–gộp trực quan" },
    ],
    progression: {
      summary_vi:
        "Từ phân biệt to/nhỏ, nhiều/ít, đếm 1–3 tới đếm xuôi ngược 1–20, tách gộp phạm vi 10 và đo đơn vị.",
      by_stage: {
        "toddler-2-3": "To/nhỏ, nhiều/ít, đếm 1–3, nhận hình tròn và vuông.",
        "mam-3-4": "Đếm 1–5, tương ứng 1–1, phân loại 1 tiêu chí, hình cơ bản.",
        "choi-4-5": "Đếm 1–10, quy luật AB/ABB, so sánh dài–ngắn–nặng–nhẹ.",
        "pre-k-5-6":
          "Đếm xuôi ngược 1–20, tách gộp phạm vi 10, đo bằng đơn vị, định hướng theo vật khác.",
      },
    },
  },
  {
    key: "thinking-ef",
    name_vi: "Tư duy Logic, Suy luận & Chức năng điều hành",
    short_name_vi: "Tư duy & EF",
    strands: [
      { key: "detail-observation", name_vi: "Quan sát chi tiết" },
      { key: "working-memory", name_vi: "Trí nhớ làm việc" },
      { key: "cause-effect", name_vi: "Suy luận nguyên nhân–kết quả" },
      { key: "logical-elimination", name_vi: "Loại trừ logic" },
      {
        key: "cognitive-flexibility",
        name_vi: "Kiểm soát xung động và linh hoạt",
      },
      { key: "planning-steps", name_vi: "Lập kế hoạch nhiều bước" },
      { key: "unplugged-coding", name_vi: "Lập trình không máy tính" },
    ],
    progression: {
      summary_vi:
        "Từ ghép cặp giống nhau và tìm vật ẩn tới giải mê cung lệnh mũi tên và phân loại đa điều kiện.",
      by_stage: {
        "toddler-2-3": "Ghép cặp giống nhau, tìm vật quen đang ẩn giấu.",
        "mam-3-4": "Nhận điểm giống–khác đơn giản, nhớ chuỗi 2 hình ảnh.",
        "choi-4-5": "Suy luận nguyên nhân–kết quả, phân loại 2 điều kiện.",
        "pre-k-5-6":
          "Giải mê cung bằng chuỗi lệnh mũi tên, loại trừ 2–3 điều kiện, nhớ 4–5 bước.",
      },
    },
  },
  {
    key: "vietnamese-language",
    name_vi: "Ngôn ngữ, Kể chuyện & Tiền đọc–viết Tiếng Việt",
    short_name_vi: "Tiếng Việt",
    strands: [
      { key: "listening-following", name_vi: "Nghe hiểu và làm theo chỉ dẫn" },
      { key: "vocabulary-antonyms", name_vi: "Vốn từ và từ trái nghĩa" },
      {
        key: "storytelling-expression",
        name_vi: "Kể chuyện và diễn đạt trọn câu",
      },
      { key: "folk-rhymes-phonics", name_vi: "Đồng dao và âm vần" },
      { key: "phonemic-awareness", name_vi: "Nhận biết âm vị" },
      { key: "vietnamese-letters-tones", name_vi: "29 chữ cái và dấu thanh" },
      { key: "syllable-blending", name_vi: "Ghép vần cơ bản" },
      { key: "grid-stroke-tracing", name_vi: "Tô nét chuẩn ô ly" },
      { key: "show-and-tell", name_vi: "Thuyết trình nhí (Show & Tell)" },
    ],
    progression: {
      summary_vi:
        "Từ gọi tên sự vật và làm theo chỉ dẫn 1 bước tới nhận diện 29 chữ cái, ghép vần và tô nét chuẩn ô ly.",
      by_stage: {
        "toddler-2-3":
          "Gọi tên người thân và đồ vật quen, hiểu chỉ dẫn 1 bước.",
        "mam-3-4":
          "Nói câu 3–5 từ, thuộc đồng dao ngắn, trả lời câu hỏi về truyện.",
        "choi-4-5": "Kể lại câu chuyện theo tranh, nhận âm đầu quen thuộc.",
        "pre-k-5-6":
          "Nhận diện 29 chữ cái và dấu thanh, ghép vần đơn giản, tô nét ô ly, tự tin thuyết trình.",
      },
    },
  },
  {
    key: "english-play",
    name_vi: "Làm quen Tiếng Anh qua chơi",
    short_name_vi: "Tiếng Anh",
    strands: [
      { key: "phonics-rhythm", name_vi: "Nghe nhịp điệu và âm vị tự nhiên" },
      { key: "nursery-rhymes", name_vi: "Bài hát và vần điệu" },
      { key: "context-vocabulary", name_vi: "Từ vựng gắn ngữ cảnh quen thuộc" },
      { key: "playful-dialogue", name_vi: "Phản xạ nghe–chọn và đóng vai" },
    ],
    progression: {
      summary_vi:
        "Từ nghe hát chào hỏi và gọi tên con vật tới phản xạ câu giao tiếp ngắn qua đóng vai song ngữ.",
      by_stage: {
        "toddler-2-3":
          "Nghe hát vui nhộn, chào hỏi đơn giản, làm quen tên con vật.",
        "mam-3-4": "Nghe và chỉ đúng màu sắc, đồ chơi, con vật quen thuộc.",
        "choi-4-5":
          "Hát theo điệp khúc ngắn, trả lời cụm từ giao tiếp gần gũi.",
        "pre-k-5-6":
          "Phản xạ câu ngắn tự nhiên, đóng vai tình huống cửa hàng hoặc du lịch song ngữ.",
      },
    },
  },
  {
    key: "science-steam",
    name_vi: "Khoa học, Thiên nhiên & STEAM",
    short_name_vi: "Khoa học & STEAM",
    strands: [
      { key: "natural-phenomena", name_vi: "Hiện tượng tự nhiên" },
      {
        key: "living-things-ecology",
        name_vi: "Vòng đời sinh vật và sinh thái",
      },
      { key: "simple-machines", name_vi: "Công cụ và máy đơn giản" },
      { key: "loose-parts-maker", name_vi: "Maker và vật liệu rời" },
      { key: "design-thinking", name_vi: "Tư duy thiết kế" },
    ],
    progression: {
      summary_vi:
        "Từ cảm nhận nóng/lạnh, ướt/khô tới dự đoán thí nghiệm, hiểu vòng đời và chế tác mô hình vật liệu rời.",
      by_stage: {
        "toddler-2-3":
          "Cảm nhận nóng/lạnh, ướt/khô và lắng nghe âm thanh tự nhiên.",
        "mam-3-4": "Quan sát con vật, cây cối và hiện tượng thời tiết gần gũi.",
        "choi-4-5":
          "Dự đoán chìm–nổi, thử nghiệm vật liệu và giải thích đơn giản.",
        "pre-k-5-6":
          "Đặt giả thuyết thí nghiệm, hiểu vòng đời sinh vật và thiết kế mô hình từ vật liệu rời.",
      },
    },
  },
  {
    key: "world-culture",
    name_vi: "Khám phá Xã hội, Văn hóa Việt & Thế giới",
    short_name_vi: "Xã hội & Văn hóa",
    strands: [
      { key: "self-and-family", name_vi: "Bản thân và gia đình" },
      { key: "school-community", name_vi: "Trường lớp và cộng đồng" },
      {
        key: "jobs-professions",
        name_vi: "Nghề nghiệp truyền thống và tương lai",
      },
      { key: "traffic-and-signs", name_vi: "Giao thông và biển báo" },
      { key: "time-seasons-calendar", name_vi: "Thời gian, 4 mùa và lịch" },
      {
        key: "vietnam-world-heritage",
        name_vi: "Di sản Việt Nam và đa văn hóa",
      },
    ],
    progression: {
      summary_vi:
        "Từ nhận biết người thân và đồ dùng quen tới hiểu nghề nghiệp, lịch mùa và di sản văn hóa Việt–thế giới.",
      by_stage: {
        "toddler-2-3":
          "Nhận biết người thân trong gia đình và đồ dùng hằng ngày.",
        "mam-3-4":
          "Biết công việc quen thuộc của bố mẹ, cô giáo và phương tiện gần gũi.",
        "choi-4-5":
          "Hiểu vai trò nghề nghiệp cộng đồng, quy tắc giao thông và lễ hội Việt.",
        "pre-k-5-6":
          "Đọc lịch tuần/mùa, nhận diện biển báo an toàn, khám phá di sản địa phương và thế giới.",
      },
    },
  },
  {
    key: "music-rhythm",
    name_vi: "Âm nhạc & Nhịp điệu",
    short_name_vi: "Âm nhạc",
    strands: [
      { key: "sound-instruments", name_vi: "Phân biệt âm thanh và nhạc cụ" },
      { key: "tempo-dynamics-pitch", name_vi: "Tốc độ, cường độ và cao độ" },
      { key: "rhythm-clapping", name_vi: "Gõ đệm theo nhịp và tiết tấu" },
      { key: "folk-singing", name_vi: "Hát đồng dao và ca khúc" },
      { key: "pentatonic-melody", name_vi: "Sáng tạo giai điệu ngũ cung" },
    ],
    progression: {
      summary_vi:
        "Từ nhận biết tiếng kêu và vỗ tay theo nhịp tới lặp lại tiết tấu 4 nhịp và tự tạo câu nhạc ngắn.",
      by_stage: {
        "toddler-2-3":
          "Nhận ra tiếng kêu quen thuộc và nhún nhảy, vỗ tay theo nhịp.",
        "mam-3-4": "Phân biệt to–nhỏ, nhanh–chậm và hát theo câu đồng dao vui.",
        "choi-4-5": "Gõ đệm nhịp đôi, nhận âm sắc nhạc cụ quen thuộc.",
        "pre-k-5-6":
          "Lặp lại tiết tấu 4 nhịp, phân biệt nhóm nhạc cụ và tự sáng tác câu nhạc ngũ cung.",
      },
    },
  },
  {
    key: "visual-arts",
    name_vi: "Mỹ thuật, Tạo hình & Kịch nghệ",
    short_name_vi: "Mỹ thuật",
    strands: [
      { key: "color-mixing", name_vi: "Màu sắc cơ bản và pha màu" },
      { key: "drawing-composition", name_vi: "Vẽ nét, tô màu và bố cục" },
      { key: "crafts-modeling", name_vi: "Cắt–xé–dán, nặn và thủ công" },
      {
        key: "folk-aesthetics",
        name_vi: "Cảm thụ cái đẹp tự nhiên và dân gian",
      },
      { key: "roleplay-puppets", name_vi: "Đóng vai và kịch rối" },
    ],
    progression: {
      summary_vi:
        "Từ chấm màu, di màu với 3 màu cơ bản tới phối màu có chủ đích và sáng tạo theo dự án kịch rối.",
      by_stage: {
        "toddler-2-3": "Chấm màu, di màu tự do và nhận diện 3 màu cơ bản.",
        "mam-3-4": "Vẽ nét tròn–thẳng, nặn hình đơn giản và dán theo chủ đề.",
        "choi-4-5": "Pha trộn màu thứ cấp, ghép tranh từ vật liệu tự nhiên.",
        "pre-k-5-6":
          "Phối màu có chủ đích, tạo hình theo dự án và kể chuyện qua kịch rối sáng tạo.",
      },
    },
  },
  {
    key: "physical-health",
    name_vi: "Thể chất, Vận động, Dinh dưỡng & Thực dục",
    short_name_vi: "Thể chất & Thực dục",
    strands: [
      { key: "gross-motor", name_vi: "Vận động thô" },
      { key: "fine-motor", name_vi: "Vận động tinh" },
      { key: "risky-play-balance", name_vi: "Quản trị rủi ro vận động" },
      {
        key: "senses-health-sleep",
        name_vi: "Giác quan, sức khỏe và giấc ngủ",
      },
      {
        key: "shokuiku-nutrition",
        name_vi: "Thực dục (Shokuiku) và dinh dưỡng",
      },
    ],
    progression: {
      summary_vi:
        "Từ đi vững, xếp khối, chỉ bộ phận cơ thể tới phối hợp tay–mắt tinh vi và hiểu nguồn gốc bữa ăn.",
      by_stage: {
        "toddler-2-3":
          "Đi vững, xếp khối lớn, chỉ đúng bộ phận cơ thể quen thuộc.",
        "mam-3-4":
          "Bật nhảy bằng hai chân, vận động bắt chước và khám phá 5 giác quan.",
        "choi-4-5":
          "Giữ thăng bằng, xâu hạt, hiểu nguồn gốc rau củ và bữa ăn cân bằng.",
        "pre-k-5-6":
          "Phối hợp tay–mắt tinh vi, vận động theo nhịp và chủ động chăm sóc sức khỏe.",
      },
    },
  },
  {
    key: "sel-life-skills",
    name_vi: "Cảm xúc–Xã hội, Kỹ năng sống & Công dân Thế kỷ 21",
    short_name_vi: "SEL & Kỹ năng sống",
    strands: [
      { key: "emotion-regulation", name_vi: "Nhận diện và điều tiết cảm xúc" },
      { key: "mindfulness-somatics", name_vi: "Chánh niệm và điều hòa cơ thể" },
      { key: "montessori-self-care", name_vi: "Tự phục vụ và tâm thế lớp 1" },
      { key: "personal-safety", name_vi: "An toàn cá nhân" },
      {
        key: "p4c-tokkatsu",
        name_vi: "Triết học nhí (P4C) và tự quản (Tokkatsu)",
      },
      { key: "early-finance", name_vi: "Tài chính sớm" },
      {
        key: "digital-ai-literacy",
        name_vi: "Năng lực Số, Truyền thông và AI sớm",
      },
    ],
    progression: {
      summary_vi:
        "Từ chào hỏi, gọi tên vui/buồn tới tự giải quyết mâu thuẫn, phân biệt thật vs AI và phân biệt cần vs muốn.",
      by_stage: {
        "toddler-2-3":
          "Chào hỏi, ôm ấp gắn kết, tự xúc ăn và gọi tên vui/buồn.",
        "mam-3-4":
          "Biết chờ lượt, chia sẻ đồ chơi và thực hành hít thở bình tĩnh.",
        "choi-4-5":
          "Gọi tên cảm xúc đa dạng, giữ quy tắc an toàn và tự gấp đồ dùng.",
        "pre-k-5-6":
          "Giải quyết mâu thuẫn ôn hòa, nhớ số điện thoại bố mẹ, phân biệt cần/muốn và thật/AI.",
      },
    },
  },
];
