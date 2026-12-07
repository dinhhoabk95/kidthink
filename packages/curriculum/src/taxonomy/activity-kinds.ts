import type { ActivityKindMetadata } from "#src/schema/registry";

export const ACTIVITY_KINDS: readonly ActivityKindMetadata[] = [
  {
    key: "explore-card",
    name_vi: "Thẻ Khám Phá Nghe–Chạm",
    interaction_summary_vi:
      "Hình lớn, chạm nghe phát âm, tiếng động hoặc sự thật vui theo nhịp chậm kèm câu hỏi gợi mở cho người lớn.",
    pedagogical_focus_vi:
      "Nhóm 2–3 tuổi, vốn từ vựng, khoa học và khám phá thế giới",
    sub_templates: [],
  },
  {
    key: "story-rhyme",
    name_vi: "Truyện Tương Tác & Đồng Dao",
    interaction_summary_vi:
      "Truyện 4–8 trang hoặc đồng dao có giọng đọc, điểm chạm nhân vật và câu hỏi cảm xúc ở cuối truyện.",
    pedagogical_focus_vi: "Ngôn ngữ tiếng Việt, văn hóa Việt, SEL và song ngữ",
    sub_templates: ["story", "rhyme"],
  },
  {
    key: "think-play",
    name_vi: "Hoạt Động Tư Duy Tương Tác",
    interaction_summary_vi:
      "Bảy mẫu tương tác web-native chạm lớn: chọn đáp án, nối cặp, phân loại, quy luật, thẻ nhớ, ghép hình, lệnh lưới.",
    pedagogical_focus_vi:
      "Toán học, tư duy logic, chức năng điều hành, khoa học và lập trình không máy tính",
    sub_templates: [
      "pick",
      "pair-match",
      "sort-groups",
      "sequence-pattern",
      "memory-cards",
      "shape-puzzle",
      "grid-command",
    ],
  },
  {
    key: "literacy-trace",
    name_vi: "Luyện Âm Vần & Tô Nét Tiền Tiểu Học",
    interaction_summary_vi:
      "Nhận diện 29 chữ cái tiếng Việt và dấu thanh, ghép vần nghe–chạm trực quan, tô nét trên ô ly dẫn hướng.",
    pedagogical_focus_vi:
      "Tiếng Việt Tiền tiểu học (5–6 tuổi) và vận động tinh",
    sub_templates: [
      "letter-recognition",
      "tone-mark",
      "syllable-blend",
      "stroke-trace",
    ],
  },
  {
    key: "creative-lab",
    name_vi: "Xưởng Sáng Tạo & Âm Nhạc",
    interaction_summary_vi:
      "Ba xưởng mở không đúng/sai: vẽ và tô màu tự do, bàn nhạc ngũ cung/gõ nhịp, xưởng pha màu và ghép tranh.",
    pedagogical_focus_vi: "Mỹ thuật, âm nhạc và biểu đạt tự do",
    sub_templates: ["free-draw", "music-pad", "collage-mix"],
  },
  {
    key: "inquiry-dialogue",
    name_vi: "Thẻ Đối Thoại & Truy Vấn Mở",
    interaction_summary_vi:
      "Tình huống tranh/âm thanh mở không có một đáp án duy nhất kèm câu hỏi gợi mở bé diễn đạt suy nghĩ.",
    pedagogical_focus_vi:
      "Triết học P4C, SEL, thuyết trình nhí và năng lực số/AI",
    sub_templates: [],
  },
  {
    key: "real-world",
    name_vi: "Trải Nghiệm Đời Thực & Thí Nghiệm STEAM",
    interaction_summary_vi:
      "Thẻ hướng dẫn 3 bước ngoài màn hình (5–15 phút) dùng vật liệu sẵn có cùng câu hỏi Taiwa cho người lớn.",
    pedagogical_focus_vi:
      "Nhóm 2–3 tuổi, thể chất, Montessori, thực dục Shokuiku và thí nghiệm STEAM",
    sub_templates: [],
  },
  {
    key: "milestone-check",
    name_vi: "Thẻ Quan Sát Phát Triển",
    interaction_summary_vi:
      "Mô tả hành vi định tính để người lớn ghi nhận mức độ tự nhiên (chưa thấy / cần gợi ý / tự tin làm được), không điểm số.",
    pedagogical_focus_vi:
      "Theo dõi tiến trình phát triển tự nhiên cho người lớn",
    sub_templates: [],
  },
];
