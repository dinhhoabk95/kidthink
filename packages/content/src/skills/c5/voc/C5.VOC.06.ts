import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C5_VOC_06_IDENTITY: SkillIdentity = {
  code: "C5.VOC.06",
  taxonomy_key: "language.speaking.vocab-school-supplies",
  strand_code: "C5.VOC",
  competency_code: "C5",
  name: "Từ vựng đồ dùng học tập",
  age_min: 4,
  age_max: 4,
  difficulty: 2,
  thinking_processes: ["match", "recall"],
  tier: "basic",
  prerequisites: [],
  learning_objectives: [
    {
      code: "LO-C5.VOC.06-01",
      behaviour: "Nhận biết và thực hành Từ vựng đồ dùng học tập ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C5.VOC.06-02",
      behaviour:
        "Phân biệt và so sánh Từ vựng đồ dùng học tập trong các ngữ cảnh khác nhau",
      observable_criteria:
        "Trẻ phân biệt đúng giữa các phương án gây nhiễu trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C5.VOC.06-03",
      behaviour: "Vận dụng và ghi nhớ Từ vựng đồ dùng học tập",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C5_VOC_06_DATASET: SkillDataset = {
  skill_code: "C5.VOC.06",
  concept_label: "Từ vựng đồ dùng học tập",
  surface: "game",
  items: [
    {
      id: "voc_but_chi",
      label: "bút chì",
      image: {
        kind: "emoji",
        ref: "✏️",
      },
      category: {
        type: "đồ viết vẽ",
      },
      value: 1,
      contrast_group: "primary",
    },
    {
      id: "voc_thuoc_ke",
      label: "thước kẻ",
      image: {
        kind: "emoji",
        ref: "📏",
      },
      category: {
        type: "đồ viết vẽ",
      },
      value: 2,
      contrast_group: "primary",
    },
    {
      id: "voc_vo_ve",
      label: "vở vẽ",
      image: {
        kind: "emoji",
        ref: "📓",
      },
      category: {
        type: "đồ viết vẽ",
      },
      value: 3,
      contrast_group: "primary",
    },
    {
      id: "voc_cap_sach",
      label: "cặp sách",
      image: {
        kind: "emoji",
        ref: "🎒",
      },
      category: {
        type: "đồ viết vẽ",
      },
      value: 4,
      contrast_group: "primary",
    },
    {
      id: "voc_cuc_tay",
      label: "bút sáp màu",
      image: {
        kind: "emoji",
        ref: "🖍️",
      },
      category: {
        type: "đồ thủ công",
      },
      value: 5,
      contrast_group: "contrast",
    },
    {
      id: "voc_keo_cat",
      label: "kéo thủ công",
      image: {
        kind: "emoji",
        ref: "✂️",
      },
      category: {
        type: "đồ thủ công",
      },
      value: 6,
      contrast_group: "contrast",
    },
    {
      id: "voc_ho_dan",
      label: "kẹp giấy",
      image: {
        kind: "emoji",
        ref: "📎",
      },
      category: {
        type: "đồ thủ công",
      },
      value: 7,
      contrast_group: "contrast",
    },
    {
      id: "voc_bang_con",
      label: "bảng pha màu",
      image: {
        kind: "emoji",
        ref: "🎨",
      },
      category: {
        type: "đồ thủ công",
      },
      value: 8,
      contrast_group: "contrast",
    },
  ],
  axes: {
    category: {
      values: ["đồ viết vẽ", "đồ thủ công"],
      ordered: true,
    },
  },
  relations: [
    { type: "pair", source_id: "voc_but_chi", target_id: "voc_thuoc_ke" },
    { type: "pair", source_id: "voc_vo_ve", target_id: "voc_cap_sach" },
    { type: "pair", source_id: "voc_cuc_tay", target_id: "voc_keo_cat" },
    { type: "pair", source_id: "voc_ho_dan", target_id: "voc_bang_con" },
    { type: "contrast", source_id: "voc_but_chi", target_id: "voc_cuc_tay" },
    { type: "contrast", source_id: "voc_thuoc_ke", target_id: "voc_keo_cat" },
    { type: "contrast", source_id: "voc_vo_ve", target_id: "voc_ho_dan" },
    { type: "contrast", source_id: "voc_cap_sach", target_id: "voc_bang_con" },
  ],
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Từ vựng đồ dùng học tập",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Từ vựng đồ dùng học tập",
    },
    {
      rung: 3,
      dimension: "distractor_count",
      description: "Phân biệt với phương án nhiễu",
    },
    {
      rung: 4,
      dimension: "item_count",
      description: "Mở rộng phạm vi và số lượng",
    },
    {
      rung: 5,
      dimension: "speed_scaffolding",
      description: "Thuần thục và độc lập thực hiện",
    },
  ],
  phrasing: {
    prompt_template: "Bé hãy chọn đúng {label} nhé!",
    narration_template:
      "Chúng mình cùng tìm hiểu về Từ vựng đồ dùng học tập nhé",
  },
  ordering: [
    "voc_but_chi",
    "voc_thuoc_ke",
    "voc_vo_ve",
    "voc_cap_sach",
    "voc_cuc_tay",
    "voc_keo_cat",
    "voc_ho_dan",
    "voc_bang_con",
  ],
};

export const C5_VOC_06_SEED: SkillSeed = {
  identity: C5_VOC_06_IDENTITY,
  dataset: C5_VOC_06_DATASET,
  levels: [
    {
      code: "GL-C5-VOC-INTRO-0001",
      template: "GT-000",
      band: "4-5",
      difficulty: 1,
      theme: "school",
      rounds: 1,
      sequence_no: 1,
      skill_codes: ["C5.VOC.06"],
    },
    {
      code: "GL-C5-VOC-TAP-0011",
      template: "GT-001",
      band: "4-5",
      difficulty: 2,
      theme: "school",
      rounds: 3,
    },
    {
      code: "GL-C5-VOC-TAP-0013",
      template: "GT-001",
      band: "4-5",
      difficulty: 3,
      theme: "home",
      rounds: 3,
    },
    {
      code: "GL-C5-VOC-MULTI-0001",
      template: "GT-002",
      band: "4-5",
      difficulty: 2,
      theme: "food",
      rounds: 3,
    },
  ],
};
