import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C1_PAT_02_IDENTITY: SkillIdentity = {
  code: "C1.PAT.02",
  taxonomy_key: "mathematics.patterns.pattern-abb",
  strand_code: "C1.PAT",
  competency_code: "C1",
  name: "Quy luật ABB",
  age_min: 4,
  age_max: 4,
  difficulty: 2,
  thinking_processes: ["observe", "predict"],
  tier: "basic",
  prerequisites: ["C1.PAT.01"],
  learning_objectives: [
    {
      code: "LO-C1.PAT.02-01",
      behaviour: "Nhận biết và thực hành Quy luật ABB ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C1.PAT.02-02",
      behaviour: "Vận dụng Quy luật ABB trong môi trường tương tác",
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C1.PAT.02-03",
      behaviour: "Giải quyết vấn đề nâng cao liên quan tới Quy luật ABB",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C1_PAT_02_DATASET: SkillDataset = {
  skill_code: "C1.PAT.02",
  concept_label: "Quy luật ABB",
  surface: "game",
  items: [
    {
      id: "pat_1",
      label: "bông hoa đào",
      value: 1,
      image: {
        kind: "emoji",
        ref: "🌸",
      },
      contrast_group: "group_a",
      category: {
        type: "nhóm hoa",
        cycle: "A",
      },
    },
    {
      id: "pat_2",
      label: "cỏ bốn lá",
      value: 2,
      image: {
        kind: "emoji",
        ref: "🍀",
      },
      contrast_group: "group_b",
      category: {
        type: "nhóm lá",
        cycle: "B",
      },
    },
    {
      id: "pat_3",
      label: "nhành lá xanh",
      value: 3,
      image: {
        kind: "emoji",
        ref: "🌿",
      },
      contrast_group: "group_b",
      category: {
        type: "nhóm lá",
        cycle: "B",
      },
    },
    {
      id: "pat_4",
      label: "hoa hướng dương",
      value: 4,
      image: {
        kind: "emoji",
        ref: "🌻",
      },
      contrast_group: "group_a",
      category: {
        type: "nhóm hoa",
        cycle: "A",
      },
    },
    {
      id: "pat_5",
      label: "chiếc lá bay",
      value: 5,
      image: {
        kind: "emoji",
        ref: "🍃",
      },
      contrast_group: "group_b",
      category: {
        type: "nhóm lá",
        cycle: "B",
      },
    },
    {
      id: "pat_6",
      label: "mầm cây non",
      value: 6,
      image: {
        kind: "emoji",
        ref: "🌱",
      },
      contrast_group: "group_b",
      category: {
        type: "nhóm lá",
        cycle: "B",
      },
    },
    {
      id: "apple_red",
      label: "quả táo đỏ",
      value: 1,
      image: {
        kind: "emoji",
        ref: "🍎",
      },
    },
    {
      id: "pear_green",
      label: "quả lê xanh",
      value: 2,
      image: {
        kind: "emoji",
        ref: "🍐",
      },
    },
    {
      id: "rabbit_white",
      label: "thỏ trắng",
      value: 3,
      image: {
        kind: "emoji",
        ref: "🐰",
      },
    },
  ],
  relations: [
    {
      type: "sequence",
      source_id: "pat_1",
      target_id: "pat_2",
      metadata: {
        rule: "ABB",
        period: 3,
      },
    },
    {
      type: "sequence",
      source_id: "pat_2",
      target_id: "pat_3",
      metadata: {
        rule: "ABB",
        period: 3,
      },
    },
    {
      type: "sequence",
      source_id: "pat_3",
      target_id: "pat_4",
      metadata: {
        rule: "ABB",
        period: 3,
      },
    },
    {
      type: "sequence",
      source_id: "pat_4",
      target_id: "pat_5",
      metadata: {
        rule: "ABB",
        period: 3,
      },
    },
    {
      type: "sequence",
      source_id: "pat_5",
      target_id: "pat_6",
      metadata: {
        rule: "ABB",
        period: 3,
      },
    },
  ],
  axes: {
    cycle: {
      values: ["A", "B"],
      ordered: true,
    },
  },
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với quy luật ABB",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng quy luật ABB",
    },
    {
      rung: 3,
      dimension: "distractor_count",
      description: "Phân biệt quy luật ABB với phương án nhiễu",
    },
    {
      rung: 4,
      dimension: "item_count",
      description: "Mở rộng phạm vi quy luật ABB",
    },
    {
      rung: 5,
      dimension: "speed_scaffolding",
      description: "Thuần thục quy luật ABB và tự làm một mình",
    },
  ],
  phrasing: {
    prompt_template: "Bé hãy chọn đúng {label} nhé!",
    narration_template: "Chúng mình cùng tìm hiểu về quy luật ABB nhé",
  },
  ordering: [
    "pat_1",
    "pat_2",
    "pat_3",
    "pat_4",
    "pat_5",
    "pat_6",
    "apple_red",
    "pear_green",
    "rabbit_white",
  ],
};

export const C1_PAT_02_SEED: SkillSeed = {
  identity: C1_PAT_02_IDENTITY,
  dataset: C1_PAT_02_DATASET,
  levels: [
    {
      template: "GT-000",
      band: "4-5",
      difficulty: 1,
      theme: "school",
    },
    {
      code: "GL-C3-PXT-SLOT-0001",
      template: "GT-008",
      band: "3-4",
      difficulty: 1,
      theme: "school",
      rounds: 3,
    },
    {
      code: "GL-C3-PXT-SLOT-0002",
      template: "GT-008",
      band: "3-4",
      difficulty: 2,
      theme: "farm",
      rounds: 3,
    },
    {
      code: "GL-C1-PAT-TCNT-0001",
      template: "GT-002",
      band: "4-5",
      difficulty: 1,
      theme: "nature",
      rounds: 3,
    },
    {
      code: "GL-C1-PAT-TCNT-0002",
      template: "GT-002",
      band: "4-5",
      difficulty: 2,
      theme: "ocean",
      rounds: 3,
    },
    {
      code: "GL-C1-PAT-TCNT-0004",
      template: "GT-002",
      band: "4-5",
      difficulty: 1,
      theme: "vehicle",
      rounds: 3,
    },
    {
      code: "GL-C1-PAT-PAIR-0001",
      template: "GT-004",
      band: "4-5",
      difficulty: 1,
      theme: "weather",
      rounds: 3,
    },
    {
      code: "GL-C1-PAT-PAIR-0004",
      template: "GT-004",
      band: "4-5",
      difficulty: 1,
      theme: "homeland",
      rounds: 3,
    },
    {
      code: "GL-C1-PAT-CARD-0202",
      template: "GT-001",
      band: "5-6",
      difficulty: 2,
      access_tier: "login",
      theme: "food",
      rounds: 3,
      montessori_ref: "WB15-D1",
    },
  ],
};
