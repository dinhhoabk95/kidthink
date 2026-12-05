import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C6_ATT_01_IDENTITY: SkillIdentity = {
  code: "C6.ATT.01",
  taxonomy_key: "cognition.executive-function.attention-sustain-to-task",
  strand_code: "C6.ATT",
  competency_code: "C6",
  name: "Duy trì chú ý tới hết nhiệm vụ",
  age_min: 3,
  age_max: 3,
  difficulty: 2,
  thinking_processes: ["observe"],
  tier: "basic",
  prerequisites: [],
  learning_objectives: [
    {
      code: "LO-C6.ATT.01-01",
      behaviour:
        "Nhận biết và thực hành Duy trì chú ý tới hết nhiệm vụ ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C6.ATT.01-02",
      behaviour:
        "Vận dụng Duy trì chú ý tới hết nhiệm vụ trong môi trường tương tác",
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C6.ATT.01-03",
      behaviour:
        "Giải quyết vấn đề nâng cao liên quan tới Duy trì chú ý tới hết nhiệm vụ",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C6_ATT_01_DATASET: SkillDataset = {
  skill_code: "C6.ATT.01",
  concept_label: "Duy trì chú ý tới hết nhiệm vụ",
  surface: "game",
  items: [
    {
      id: "owl",
      label: "chú cú mèo",
      value: 1,
      ordering: 1,
      image: {
        kind: "emoji",
        ref: "🦉",
      },
      category: {
        type: "chim muông",
      },
      contrast_group: "birds",
    },
    {
      id: "eagle",
      label: "chim đại bàng",
      value: 2,
      ordering: 2,
      image: {
        kind: "emoji",
        ref: "🦅",
      },
      category: {
        type: "chim muông",
      },
      contrast_group: "birds",
    },
    {
      id: "duck",
      label: "chú vịt con",
      value: 3,
      ordering: 3,
      image: {
        kind: "emoji",
        ref: "🦆",
      },
      category: {
        type: "chim muông",
      },
      contrast_group: "birds",
    },
    {
      id: "swan",
      label: "chim thiên nga",
      value: 4,
      ordering: 4,
      image: {
        kind: "emoji",
        ref: "🦢",
      },
      category: {
        type: "chim muông",
      },
      contrast_group: "birds",
    },
    {
      id: "book",
      label: "quyển sách",
      value: 5,
      ordering: 5,
      image: {
        kind: "emoji",
        ref: "📚",
      },
      category: {
        type: "đồ học tập",
      },
      contrast_group: "study_tools",
    },
    {
      id: "notebook",
      label: "quyển vở kẻ",
      value: 6,
      ordering: 6,
      image: {
        kind: "emoji",
        ref: "📓",
      },
      category: {
        type: "đồ học tập",
      },
      contrast_group: "study_tools",
    },
    {
      id: "pencil",
      label: "chiếc bút chì",
      value: 7,
      ordering: 7,
      image: {
        kind: "emoji",
        ref: "✏️",
      },
      category: {
        type: "đồ học tập",
      },
      contrast_group: "study_tools",
    },
    {
      id: "crayon",
      label: "bút sáp màu",
      value: 8,
      ordering: 8,
      image: {
        kind: "emoji",
        ref: "🖍️",
      },
      category: {
        type: "đồ học tập",
      },
      contrast_group: "study_tools",
    },
  ],
  axes: {
    type: ["chim muông", "đồ học tập"],
  },
  relations: [
    {
      type: "pair",
      source_id: "owl",
      target_id: "eagle",
      metadata: { reason: "confusable" },
    },
    {
      type: "pair",
      source_id: "duck",
      target_id: "swan",
      metadata: { reason: "confusable" },
    },
    {
      type: "pair",
      source_id: "book",
      target_id: "notebook",
      metadata: { reason: "confusable" },
    },
    {
      type: "pair",
      source_id: "pencil",
      target_id: "crayon",
      metadata: { reason: "confusable" },
    },
  ],
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Duy trì chú ý tới hết nhiệm vụ",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Duy trì chú ý tới hết nhiệm vụ",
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
      "Chúng mình cùng tập trung chú ý hoàn thành nhiệm vụ nhé",
  },
  ordering: [
    "owl",
    "eagle",
    "duck",
    "swan",
    "book",
    "notebook",
    "pencil",
    "crayon",
  ],
};

export const C6_ATT_01_SEED: SkillSeed = {
  identity: C6_ATT_01_IDENTITY,
  dataset: C6_ATT_01_DATASET,
  levels: [
    {
      template: "GT-000",
      band: "3-4",
      difficulty: 1,
      theme: "school",
    },
    {
      code: "GL-C6-ATT-TAP-0001",
      template: "GT-001",
      band: "3-4",
      difficulty: 1,
      theme: "school",
      rounds: 3,
    },
    {
      code: "GL-C6-ATT-TCMP-0001",
      template: "GT-003",
      band: "3-4",
      difficulty: 1,
      theme: "home",
      rounds: 3,
    },
    {
      code: "GL-C6-ATT-PATT-0001",
      template: "GT-005",
      band: "3-4",
      difficulty: 1,
      theme: "nature",
      rounds: 3,
    },
    {
      code: "GL-C6-ATT-SLOT-0001",
      template: "GT-008",
      band: "3-4",
      difficulty: 1,
      theme: "food",
      rounds: 3,
    },
    {
      code: "GL-C6-ATT-MEMO-0001",
      template: "GT-012",
      band: "3-4",
      difficulty: 1,
      theme: "art",
      rounds: 3,
    },
    {
      code: "GL-C6-ATT-FLIP-6501",
      template: "GT-020",
      band: "3-4",
      difficulty: 1,
      access_tier: "standard",
      theme: "nature",
      rounds: 3,
      sequence_no: 61,
    },
    {
      code: "GL-C6-ATT-INTRO-6503",
      template: "GT-000",
      band: "3-4",
      difficulty: 1,
      access_tier: "standard",
      theme: "vehicle",
      rounds: 3,
      sequence_no: 63,
    },
    {
      code: "GL-C6-ATT-TAP-6505",
      template: "GT-001",
      band: "3-4",
      difficulty: 1,
      access_tier: "standard",
      theme: "body",
      rounds: 3,
      sequence_no: 65,
    },
  ],
};
