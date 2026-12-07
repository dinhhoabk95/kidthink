import type { ProgramBlueprint } from "#src/schema/registry";

export const PROGRAMS: readonly ProgramBlueprint[] = [
  // 4 Khung Cốt lõi theo tuổi
  {
    key: "toddler-rhythm-2-3",
    group: "core",
    name_vi: "Nhà trẻ: Nhịp Sinh Hoạt & Giác Quan",
    description_vi:
      "Lộ trình 2–3 tuổi theo nhịp sinh hoạt hằng ngày, ưu tiên trải nghiệm đời thực và thẻ khám phá tương tác chậm cùng người lớn.",
    audience_vi: "Trẻ 2–3 tuổi (24–36 tháng) học–chơi cùng bố mẹ hoặc cô giáo",
    cadence_summary_vi:
      "Nhịp ngày · 3–5 phút/phiên · ≥60% hoạt động đời thực và thẻ khám phá",
    recommended_age_stages: ["toddler-2-3"],
    access_tier: "free",
    weekly_target_default: 3,
    unit_keys: ["toddler-family-sounds", "mam-body-senses-login"],
  },
  {
    key: "mam-discovery-3-4",
    group: "core",
    name_vi: "Mầm: Khám Phá Thế Giới Quanh Bé",
    description_vi:
      "Lộ trình 3–4 tuổi đi qua 12 chủ đề cốt lõi gần gũi, cân bằng khám phá tương tác, âm nhạc và hoạt động ngoài màn hình.",
    audience_vi: "Trẻ 3–4 tuổi (Mẫu giáo Bé / Mầm)",
    cadence_summary_vi: "Chu kỳ chủ đề gần · 8–10 phút/phiên · 3–5 buổi/tuần",
    recommended_age_stages: ["mam-3-4"],
    access_tier: "free",
    weekly_target_default: 4,
    unit_keys: ["mam-animals-voices", "mam-body-senses-login"],
  },
  {
    key: "choi-steam-4-5",
    group: "core",
    name_vi: "Chồi: Tư Duy Quan Hệ & STEAM",
    description_vi:
      "Lộ trình 4–5 tuổi mở rộng vòng xoắn ốc chủ đề kết hợp thí nghiệm STEAM, tư duy nguyên nhân–kết quả và thực dục.",
    audience_vi: "Trẻ 4–5 tuổi (Mẫu giáo Nhỡ / Chồi)",
    cadence_summary_vi:
      "Vòng xoắn ốc chủ đề + STEAM · 12–15 phút/phiên · 4–5 buổi/tuần",
    recommended_age_stages: ["choi-4-5"],
    access_tier: "free",
    weekly_target_default: 4,
    unit_keys: ["choi-water-float-sink", "choi-shokuiku-veggie-standard"],
  },
  {
    key: "pre-k-readiness-5-6",
    group: "core",
    name_vi: "Lá: Hành Trang Toàn Diện Vào Lớp 1",
    description_vi:
      "Lộ trình 5–6 tuổi bám chuẩn Tiền tiểu học GDPT 2018: làm quen 29 chữ cái tiếng Việt, tư duy logic, tự lập và giao tiếp tự tin.",
    audience_vi: "Trẻ 5–6 tuổi (Mẫu giáo Lớn / Tiền Tiểu Học)",
    cadence_summary_vi:
      "Hành trang vào lớp 1 · 15–25 phút/phiên · 4–5 buổi/tuần",
    recommended_age_stages: ["pre-k-5-6"],
    access_tier: "free",
    weekly_target_default: 5,
    unit_keys: [
      "prek-vietnamese-letters-garden",
      "prek-heritage-story-standard",
      "prek-traffic-logic-premium",
    ],
  },

  // 4 Khung Định hướng mở rộng
  {
    key: "gdmn-vn-36w",
    group: "extended",
    name_vi: "GDMN Việt Nam Trọn Năm Học (36 Tuần)",
    description_vi:
      "Khung đồng tâm trọn 12 chủ đề cốt lõi GDMN Việt Nam theo lịch 36 tuần năm học cho gia đình và nhóm trẻ.",
    audience_vi: "Phụ huynh và giáo viên muốn đi đều trọn năm học 2–6 tuổi",
    cadence_summary_vi: "Chu kỳ 36 tuần · 12 chủ đề cốt lõi GDMN Việt Nam",
    recommended_age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    access_tier: "standard",
    weekly_target_default: 4,
    unit_keys: [
      "toddler-family-sounds",
      "mam-animals-voices",
      "choi-water-float-sink",
      "prek-vietnamese-letters-garden",
      "prek-heritage-story-standard",
    ],
  },
  {
    key: "steam-makers",
    group: "extended",
    name_vi: "STEAM, Khoa Học & Lập Trình Nhí",
    description_vi:
      "Tập trung thí nghiệm an toàn, quan sát thiên nhiên, chế tác vật liệu rời và tư duy thuật toán không máy tính.",
    audience_vi: "Trẻ 3–6 tuổi thích khám phá khoa học, thí nghiệm và lắp ghép",
    cadence_summary_vi: "Dự án STEAM và thử nghiệm · 3–4 buổi/tuần",
    recommended_age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    access_tier: "standard",
    weekly_target_default: 3,
    unit_keys: [
      "choi-water-float-sink",
      "prek-vietnamese-letters-garden",
      "prek-traffic-logic-premium",
    ],
  },
  {
    key: "montessori-shokuiku",
    group: "extended",
    name_vi: "Tự Lập Montessori, Thực Dục & Chánh Niệm",
    description_vi:
      "Đề cao kỹ năng tự phục vụ Montessori, giáo dục bữa ăn Shokuiku, điều hòa cảm xúc và gắn kết đời thực.",
    audience_vi:
      "Gia đình ưu tiên nề nếp tự lập, dinh dưỡng và cảm xúc an lành",
    cadence_summary_vi: "Thực hành đời sống và giác quan · 3–5 buổi/tuần",
    recommended_age_stages: ["toddler-2-3", "mam-3-4", "choi-4-5", "pre-k-5-6"],
    access_tier: "standard",
    weekly_target_default: 4,
    unit_keys: [
      "toddler-family-sounds",
      "mam-body-senses-login",
      "choi-shokuiku-veggie-standard",
    ],
  },
  {
    key: "global-inquiry",
    group: "extended",
    name_vi: "Công Dân Toàn Cầu (Phần Lan / IB / P4C / Anh)",
    description_vi:
      "Tích hợp tư duy truy vấn mở P4C, văn hóa Việt–thế giới, làm quen tiếng Anh qua chơi và năng lực số sớm.",
    audience_vi:
      "Trẻ 3–6 tuổi rèn tư duy phản biện, đa văn hóa và song ngữ tự nhiên",
    cadence_summary_vi: "Truy vấn đa lĩnh vực và đối thoại mở · 3–4 buổi/tuần",
    recommended_age_stages: ["mam-3-4", "choi-4-5", "pre-k-5-6"],
    access_tier: "premium",
    weekly_target_default: 3,
    unit_keys: [
      "mam-animals-voices",
      "prek-heritage-story-standard",
      "prek-traffic-logic-premium",
    ],
  },
];
