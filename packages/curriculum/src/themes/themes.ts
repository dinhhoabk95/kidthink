import type { ThemeDefinition } from "#src/schema/registry";

export const THEMES: readonly ThemeDefinition[] = [
  // Vòng 1 — 12 Chủ đề Cốt lõi GDMN Việt Nam (2–6 tuổi)
  {
    key: "me-body-health",
    ring: 1,
    name_vi: "Cơ thể kỳ diệu, Giác quan & Sức khỏe",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Bộ phận cơ thể, 5 giác quan, nhịp tim–miễn dịch, vệ sinh và chăm sóc sức khỏe",
    primary_domains: ["physical-health", "sel-life-skills"],
  },
  {
    key: "family-home",
    ring: 1,
    name_vi: "Gia đình & Ngôi nhà yêu thương",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Người thân, vai trò thành viên, đồ dùng trong nhà và tình cảm gắn kết",
    primary_domains: [
      "world-culture",
      "vietnamese-language",
      "sel-life-skills",
    ],
  },
  {
    key: "school-friends-tokkatsu",
    ring: 1,
    name_vi: "Trường lớp, Bạn bè & Tự quản (Tokkatsu)",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Làm quen lớp học, kết bạn, trực nhật, chia sẻ và cùng giữ nội quy",
    primary_domains: ["sel-life-skills", "world-culture"],
  },
  {
    key: "animals-around",
    ring: 1,
    name_vi: "Thế giới Động vật quanh bé",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Vật nuôi, thú rừng, âm thanh–vận động của loài vật, đếm và phân loại",
    primary_domains: ["science-steam", "mathematics", "music-rhythm"],
  },
  {
    key: "plants-garden",
    ring: 1,
    name_vi: "Thực vật, Hạt mầm & Khu vườn",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi: "Bộ phận cây, gieo hạt nảy mầm, hoa–lá và chăm sóc cây xanh",
    primary_domains: ["science-steam", "vietnamese-language", "mathematics"],
  },
  {
    key: "food-nutrition-shokuiku",
    ring: 1,
    name_vi: "Ẩm thực, Dinh dưỡng & Thực dục (Shokuiku)",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Rau củ quả, 4 nhóm chất, nguồn gốc món ăn từ nông trại và lòng biết ơn",
    primary_domains: ["physical-health", "world-culture", "science-steam"],
  },
  {
    key: "toys-objects-materials",
    ring: 1,
    name_vi: "Đồ chơi, Đồ dùng & Chất liệu",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Hình dáng, kích thước, màu sắc, chất liệu (gỗ, giấy, vải, nhựa) và sắp xếp",
    primary_domains: ["mathematics", "science-steam", "visual-arts"],
  },
  {
    key: "traffic-safety",
    ring: 1,
    name_vi: "Phương tiện & An toàn Giao thông",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Đường bộ–thủy–không–sắt, đèn tín hiệu, biển báo quen thuộc và an toàn đi đường",
    primary_domains: ["world-culture", "thinking-ef", "sel-life-skills"],
  },
  {
    key: "jobs-community",
    ring: 1,
    name_vi: "Nghề nghiệp Truyền thống & Tương lai",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Bác sĩ, giáo viên, nông dân, thợ xây, kỹ sư, phi hành gia và tôn trọng lao động",
    primary_domains: ["world-culture", "vietnamese-language"],
  },
  {
    key: "water-weather-nature",
    ring: 1,
    name_vi: "Nước, Thời tiết & Hiện tượng Tự nhiên",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi: "Nắng, mưa, gió, cầu vồng, chìm–nổi và vòng tuần hoàn nước",
    primary_domains: ["science-steam", "thinking-ef"],
  },
  {
    key: "time-seasons-tet",
    ring: 1,
    name_vi: "Thời gian, 4 Mùa & Lễ Tết Việt Nam",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Buổi trong ngày, ngày trong tuần, 4 mùa, Tết cổ truyền và lễ hội",
    primary_domains: ["world-culture", "mathematics", "visual-arts"],
  },
  {
    key: "vietnam-heritage",
    ring: 1,
    name_vi: "Quê hương Việt Nam, Đồng dao & Di sản",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Đồng dao, trò chơi dân gian, tranh Đông Hồ, ẩm thực và địa danh Việt Nam",
    primary_domains: ["vietnamese-language", "music-rhythm", "world-culture"],
  },

  // Vòng 2 — 10 Chủ đề Khám Phá & STEAM Hiện đại (3–6 tuổi)
  {
    key: "space-planets",
    ring: 2,
    name_vi: "Vũ trụ, Hệ Mặt Trời & Phi hành gia",
    age_stages: ["choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Mặt trời, mặt trăng, 8 hành tinh, tên lửa và trí tưởng tượng không gian",
    primary_domains: ["science-steam", "mathematics"],
  },
  {
    key: "dinosaurs-prehistory",
    ring: 2,
    name_vi: "Khủng long & Thế giới Tiền sử",
    age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Khủng long ăn cỏ/ăn thịt, hóa thạch, so sánh kích thước và phân loại",
    primary_domains: ["science-steam", "thinking-ef"],
  },
  {
    key: "ocean-wonders",
    ring: 2,
    name_vi: "Đại dương sâu thẳm & Sinh vật biển",
    age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi: "Cá, san hô, rùa biển, tầng nước đại dương và bảo vệ biển xanh",
    primary_domains: ["science-steam", "visual-arts"],
  },
  {
    key: "insects-lifecycle",
    ring: 2,
    name_vi: "Thế giới Côn trùng & Vòng đời kỳ diệu",
    age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Vòng đời bướm, ếch, kiến, ong; côn trùng có ích và quan sát chi tiết",
    primary_domains: ["science-steam", "thinking-ef"],
  },
  {
    key: "light-shadow-sound",
    ring: 2,
    name_vi: "Thế giới Ánh sáng, Bóng tối & Âm thanh (Reggio)",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi: "Bóng đổ, lăng kính cầu vồng, tiếng vang và rung động âm thanh",
    primary_domains: ["science-steam", "music-rhythm", "visual-arts"],
  },
  {
    key: "mini-science-lab",
    ring: 2,
    name_vi: "Phòng thí nghiệm Khoa học nhí",
    age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Thí nghiệm an toàn tại nhà như núi lửa baking soda, nam châm, pha màu và cầu vồng",
    primary_domains: ["science-steam", "thinking-ef"],
  },
  {
    key: "builders-maker-loose-parts",
    ring: 2,
    name_vi: "Kiến trúc, Cầu đường & Xưởng Vật liệu rời",
    age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Xây tháp, làm cầu từ bìa/que gỗ/nắp chai và quy trình thử–sai kỹ thuật",
    primary_domains: ["science-steam", "mathematics", "visual-arts"],
  },
  {
    key: "unplugged-coding-robots",
    ring: 2,
    name_vi: "Robot & Lập trình không máy tính",
    age_stages: ["choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Lệnh tiến–lùi–rẽ, giải mê cung trên lưới, vòng lặp và tư duy thuật toán",
    primary_domains: ["thinking-ef", "mathematics"],
  },
  {
    key: "forest-green-earth",
    ring: 2,
    name_vi: "Trường học Rừng xanh & Trái đất Xanh (ESD)",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Rừng cây, phân loại rác, tái chế, tiết kiệm điện nước và sống gần thiên nhiên",
    primary_domains: ["science-steam", "sel-life-skills", "physical-health"],
  },
  {
    key: "world-cultures-time-machine",
    ring: 2,
    name_vi: "Vòng quanh Thế giới & Cỗ máy Thời gian (IB PYP)",
    age_stages: ["choi-4-5", "pre-k-5-6"],
    focus_vi: "Đồ vật xưa–nay, trang phục, lễ hội và món ăn các châu lục",
    primary_domains: ["world-culture", "english-play"],
  },

  // Vòng 3 — 8 Chủ đề Tâm hồn, Kỹ năng & Công dân Thế kỷ 21 (2–6 tuổi)
  {
    key: "feelings-mindfulness-yoga",
    ring: 3,
    name_vi: "Cảm xúc, Chánh niệm & Yoga động vật (SEL)",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Gọi tên cảm xúc, thở bong bóng, tư thế con rùa/cò và bình tĩnh nội tâm",
    primary_domains: ["sel-life-skills", "physical-health"],
  },
  {
    key: "safety-superhero",
    ring: 3,
    name_vi: "Siêu nhân An toàn",
    age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Quy tắc 5 ngón tay, người lạ, đi lạc, nhớ số điện thoại, phòng cháy và điện–nước",
    primary_domains: ["sel-life-skills", "world-culture"],
  },
  {
    key: "media-ai-detective",
    ring: 3,
    name_vi: "Thám tử Sự thật: Màn hình, Truyền thông & AI",
    age_stages: ["choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Ảnh thật vs hình AI/vẽ, người thật vs máy trả lời, sáng tạo thay xem thụ động",
    primary_domains: ["sel-life-skills", "thinking-ef"],
  },
  {
    key: "big-questions-p4c",
    ring: 3,
    name_vi: "Những Câu hỏi Lớn của Bé (Triết học P4C)",
    age_stages: ["choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Công bằng, sự khác biệt, dũng cảm nói không và biết lắng nghe đa chiều",
    primary_domains: ["sel-life-skills", "vietnamese-language"],
  },
  {
    key: "finance-design-market",
    ring: 3,
    name_vi: "Đồng xu, Heo đất & Chợ phiên Nhí",
    age_stages: ["choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Phân biệt cần vs muốn, tiết kiệm và thiết kế món quà đúng sở thích bạn",
    primary_domains: ["sel-life-skills", "mathematics"],
  },
  {
    key: "montessori-life-skills",
    ring: 3,
    name_vi: "Tự phục vụ & Kỹ năng sống Montessori",
    age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Mặc áo, gấp đồ, rót nước, dọn góc học và chuẩn bị cặp sách lớp 1",
    primary_domains: ["sel-life-skills", "physical-health"],
  },
  {
    key: "show-tell-puppet-stage",
    ring: 3,
    name_vi: "Thuyết trình nhí (Show & Tell) & Kịch rối",
    age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Kể lại món đồ yêu thích theo 3 ý: là gì, có gì hay và con thích vì sao",
    primary_domains: ["vietnamese-language", "visual-arts"],
  },
  {
    key: "bilingual-play-world",
    ring: 3,
    name_vi: "Thế giới Song ngữ qua Bài hát & Đóng vai",
    age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    focus_vi:
      "Nhập vai siêu thị, bác sĩ, sở thú và hát vần điệu song ngữ Việt–Anh",
    primary_domains: ["english-play", "music-rhythm"],
  },
];
