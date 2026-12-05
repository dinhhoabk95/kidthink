import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C5_DES_04_IDENTITY: SkillIdentity = {
  code: "C5.DES.04",
  taxonomy_key: "language.speaking.describe-explain-choice",
  strand_code: "C5.DES",
  competency_code: "C5",
  name: "Giải thích lý do chọn",
  age_min: 5,
  age_max: 6,
  difficulty: 5,
  thinking_processes: ["describe", "deduce"],
  tier: "advanced",
  prerequisites: ["C3.DED.03"],
  learning_objectives: [
    {
      code: "LO-C5.DES.04-01",
      behaviour: "Nhận biết và thực hành Giải thích lý do chọn ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C5.DES.04-02",
      behaviour: "Vận dụng Giải thích lý do chọn trong môi trường tương tác",
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C5.DES.04-03",
      behaviour:
        "Giải quyết vấn đề nâng cao liên quan tới Giải thích lý do chọn",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C5_DES_04_DATASET: SkillDataset = {
  skill_code: "C5.DES.04",
  concept_label: "Giải thích lý do chọn",
  surface: "worksheet",
  items: [
    {
      id: "des_ly_do_mua",
      label: "chọn chiếc ô che mưa",
      image: {
        kind: "emoji",
        ref: "☂️",
      },
      category: {
        type: "đồ dùng thời tiết",
        label: "Đồ dùng thời tiết",
      },
      contrast_group: "primary",
      value: 1,
      ordering: 1,
    },
    {
      id: "des_ly_do_nang",
      label: "chọn chiếc mũ che nắng",
      image: {
        kind: "emoji",
        ref: "🧢",
      },
      category: {
        type: "đồ dùng thời tiết",
        label: "Đồ dùng thời tiết",
      },
      contrast_group: "primary",
      value: 2,
      ordering: 2,
    },
    {
      id: "des_ly_do_ret",
      label: "chọn khăn quàng ấm",
      image: {
        kind: "emoji",
        ref: "🧣",
      },
      category: {
        type: "đồ dùng thời tiết",
        label: "Đồ dùng thời tiết",
      },
      contrast_group: "primary",
      value: 3,
      ordering: 3,
    },
    {
      id: "des_ly_do_uong",
      label: "chọn cốc uống nước",
      image: {
        kind: "emoji",
        ref: "🥛",
      },
      category: {
        type: "đồ dùng sinh hoạt",
        label: "Đồ dùng sinh hoạt",
      },
      contrast_group: "contrast",
      value: 4,
      ordering: 4,
    },
    {
      id: "des_ly_do_an",
      label: "chọn chiếc thìa ăn",
      image: {
        kind: "emoji",
        ref: "🥄",
      },
      category: {
        type: "đồ dùng sinh hoạt",
        label: "Đồ dùng sinh hoạt",
      },
      contrast_group: "contrast",
      value: 5,
      ordering: 5,
    },
    {
      id: "des_ly_do_ngu",
      label: "chọn chiếc gối ngủ",
      image: {
        kind: "emoji",
        ref: "🛏️",
      },
      category: {
        type: "đồ dùng sinh hoạt",
        label: "Đồ dùng sinh hoạt",
      },
      contrast_group: "contrast",
      value: 6,
      ordering: 6,
    },
  ],
  relations: [
    {
      type: "pair",
      source_id: "des_ly_do_mua",
      target_id: "des_ly_do_nang",
      explanation: "cùng là đồ dùng theo thời tiết",
    },
    {
      type: "pair",
      source_id: "des_ly_do_uong",
      target_id: "des_ly_do_an",
      explanation: "cùng là đồ dùng sinh hoạt hằng ngày",
    },
    {
      type: "contrast",
      source_id: "des_ly_do_mua",
      target_id: "des_ly_do_uong",
      explanation: "đồ dùng thời tiết đối lập với đồ dùng sinh hoạt",
    },
  ],
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Giải thích lý do chọn",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Giải thích lý do chọn",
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
    narration_template: "Chúng mình cùng tìm hiểu về Giải thích lý do chọn nhé",
  },
  ordering: [
    "des_ly_do_mua",
    "des_ly_do_nang",
    "des_ly_do_ret",
    "des_ly_do_uong",
    "des_ly_do_an",
    "des_ly_do_ngu",
  ],
};

export const C5_DES_04_SEED: SkillSeed = {
  identity: C5_DES_04_IDENTITY,
  dataset: C5_DES_04_DATASET,
  levels: [
    {
      code: "GL-C5-DES-RSN-0001",
      template: "GT-001",
      band: "5-6",
      difficulty: 3,
      theme: "job",
      rounds: 3,
    },
    {
      code: "GL-C5-DES-RSN-0002",
      template: "GT-003",
      band: "5-6",
      difficulty: 3,
      theme: "homeland",
      rounds: 3,
    },
    {
      code: "GL-C5-DES-TAP-0005",
      template: "GT-001",
      band: "5-6",
      difficulty: 4,
      theme: "school",
      rounds: 3,
    },
    {
      code: "GL-C5-DES-INTRO-6004",
      template: "GT-000",
      band: "5-6",
      difficulty: 4,
      theme: "food",
      rounds: 3,
      sequence_no: 61,
    },
    {
      code: "GL-C5-DES-ORD-6004",
      template: "GT-006",
      band: "5-6",
      difficulty: 5,
      theme: "art",
      rounds: 3,
      sequence_no: 63,
    },
    {
      code: "GL-C5-DES-BEAT-6006",
      template: "GT-034",
      band: "5-6",
      difficulty: 5,
      theme: "family",
      rounds: 3,
      sequence_no: 65,
    },
    {
      code: "GL-C5-DES-MATCH-6008",
      template: "GT-005",
      band: "5-6",
      difficulty: 5,
      theme: "weather",
      rounds: 3,
      sequence_no: 67,
    },
  ],
};
