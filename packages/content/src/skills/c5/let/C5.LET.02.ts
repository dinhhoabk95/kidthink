import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C5_LET_02_IDENTITY: SkillIdentity = {
  code: "C5.LET.02",
  taxonomy_key: "language.pre-reading.letter-vowels-group-two",
  strand_code: "C5.LET",
  competency_code: "C5",
  name: "Nhận biết ă · â · ê · ô · ơ · ư",
  age_min: 4,
  age_max: 4,
  difficulty: 2,
  thinking_processes: ["observe", "compare"],
  tier: "basic",
  prerequisites: ["C5.LET.01"],
  learning_objectives: [
    {
      code: "LO-C5.LET.02-01",
      behaviour:
        "Nhận biết và thực hành Nhận biết ă · â · ê · ô · ơ · ư ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C5.LET.02-02",
      behaviour:
        "Phân biệt và so sánh Nhận biết ă · â · ê · ô · ơ · ư trong các ngữ cảnh khác nhau",
      observable_criteria:
        "Trẻ phân biệt đúng giữa các phương án gây nhiễu trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C5.LET.02-03",
      behaviour: "Vận dụng và ghi nhớ Nhận biết ă · â · ê · ô · ơ · ư",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C5_LET_02_DATASET: SkillDataset = {
  skill_code: "C5.LET.02",
  concept_label: "Nhận biết ă · â · ê · ô · ơ · ư",
  surface: "game",
  items: [
    {
      id: "let_â",
      label: "chữ â (đám mây)",
      glyph: "â",
      image: {
        kind: "emoji",
        ref: "☁️",
      },
      category: {
        type: "chữ có dấu mũ",
        label: "Chữ có dấu mũ",
      },
      contrast_group: "primary",
      value: 1,
      ordering: 1,
    },
    {
      id: "let_ê",
      label: "chữ ê (chú ếch)",
      glyph: "ê",
      image: {
        kind: "emoji",
        ref: "🐸",
      },
      category: {
        type: "chữ có dấu mũ",
        label: "Chữ có dấu mũ",
      },
      contrast_group: "primary",
      value: 2,
      ordering: 2,
    },
    {
      id: "let_ô",
      label: "chữ ô (cái ô)",
      glyph: "ô",
      image: {
        kind: "emoji",
        ref: "☂️",
      },
      category: {
        type: "chữ có dấu mũ",
        label: "Chữ có dấu mũ",
      },
      contrast_group: "primary",
      value: 3,
      ordering: 3,
    },
    {
      id: "let_ă",
      label: "chữ ă (cái khăn)",
      glyph: "ă",
      image: {
        kind: "emoji",
        ref: "🧣",
      },
      category: {
        type: "chữ có dấu móc",
        label: "Chữ có dấu móc",
      },
      contrast_group: "contrast",
      value: 4,
      ordering: 4,
    },
    {
      id: "let_ơ",
      label: "chữ ơ (lá cờ)",
      glyph: "ơ",
      image: {
        kind: "emoji",
        ref: "🚩",
      },
      category: {
        type: "chữ có dấu móc",
        label: "Chữ có dấu móc",
      },
      contrast_group: "contrast",
      value: 5,
      ordering: 5,
    },
    {
      id: "let_ư",
      label: "chữ ư (sư tử)",
      glyph: "ư",
      image: {
        kind: "emoji",
        ref: "🦁",
      },
      category: {
        type: "chữ có dấu móc",
        label: "Chữ có dấu móc",
      },
      contrast_group: "contrast",
      value: 6,
      ordering: 6,
    },
  ],
  axes: {
    category: {
      values: ["chữ có dấu mũ", "chữ có dấu móc"],
      ordered: true,
    },
  },
  relations: [
    {
      type: "pair",
      source_id: "let_â",
      target_id: "let_ê",
      explanation: "cùng là chữ có dấu mũ",
    },
    {
      type: "pair",
      source_id: "let_ă",
      target_id: "let_ơ",
      explanation: "cùng là chữ có dấu móc",
    },
    {
      type: "contrast",
      source_id: "let_â",
      target_id: "let_ă",
      explanation: "chữ có dấu mũ đối lập với chữ có dấu móc",
    },
  ],
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Nhận biết ă · â · ê · ô · ơ · ư",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Nhận biết ă · â · ê · ô · ơ · ư",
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
      "Chúng mình cùng tìm hiểu về Nhận biết ă · â · ê · ô · ơ · ư nhé",
  },
  ordering: ["let_â", "let_ê", "let_ô", "let_ă", "let_ơ", "let_ư"],
};

export const C5_LET_02_SEED: SkillSeed = {
  identity: C5_LET_02_IDENTITY,
  dataset: C5_LET_02_DATASET,
  levels: [
    {
      code: "GL-C5-LET-INTRO-0002",
      template: "GT-000",
      band: "4-5",
      difficulty: 1,
      theme: "school",
      rounds: 1,
      sequence_no: 1,
      skill_codes: ["C5.LET.02"],
    },
    {
      code: "GL-C5-LET-TAP-0006",
      template: "GT-001",
      band: "4-5",
      difficulty: 1,
      theme: "festival",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-TAP-0007",
      template: "GT-001",
      band: "4-5",
      difficulty: 1,
      theme: "job",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-TAP-0008",
      template: "GT-001",
      band: "4-5",
      difficulty: 2,
      theme: "homeland",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-MULTI-0006",
      template: "GT-002",
      band: "4-5",
      difficulty: 1,
      theme: "food",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-MULTI-0007",
      template: "GT-002",
      band: "4-5",
      difficulty: 1,
      theme: "family",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-MULTI-0008",
      template: "GT-002",
      band: "4-5",
      difficulty: 2,
      theme: "home",
      rounds: 3,
    },
  ],
};
