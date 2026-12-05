import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C5_TON_02_IDENTITY: SkillIdentity = {
  code: "C5.TON.02",
  taxonomy_key: "language.phonological-awareness.tone-level-and-falling",
  strand_code: "C5.TON",
  competency_code: "C5",
  name: "Thanh ngang và thanh huyền",
  age_min: 5,
  age_max: 5,
  difficulty: 4,
  thinking_processes: ["listen", "match"],
  tier: "advanced",
  prerequisites: ["C5.TON.01"],
  learning_objectives: [
    {
      code: "LO-C5.TON.02-01",
      behaviour:
        "Nhận biết và thực hành Thanh ngang và thanh huyền ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C5.TON.02-02",
      behaviour:
        "Vận dụng Thanh ngang và thanh huyền trong môi trường tương tác",
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C5.TON.02-03",
      behaviour:
        "Giải quyết vấn đề nâng cao liên quan tới Thanh ngang và thanh huyền",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C5_TON_02_DATASET: SkillDataset = {
  skill_code: "C5.TON.02",
  concept_label: "Thanh ngang và thanh huyền",
  surface: "game",
  items: [
    {
      id: "ton_ca",
      label: "tiếng ca",
      glyph: "ca",
      image: {
        kind: "emoji",
        ref: "☕",
      },
      category: {
        type: "tiếng thanh ngang",
      },
      value: 1,
      contrast_group: "primary",
    },
    {
      id: "ton_hoa",
      label: "tiếng hoa",
      glyph: "hoa",
      image: {
        kind: "emoji",
        ref: "🌸",
      },
      category: {
        type: "tiếng thanh ngang",
      },
      value: 2,
      contrast_group: "primary",
    },
    {
      id: "ton_ong",
      label: "tiếng ong",
      glyph: "ong",
      image: {
        kind: "emoji",
        ref: "🐝",
      },
      category: {
        type: "tiếng thanh ngang",
      },
      value: 3,
      contrast_group: "primary",
    },
    {
      id: "ton_ga",
      label: "tiếng gà",
      glyph: "gà",
      image: {
        kind: "emoji",
        ref: "🐔",
      },
      category: {
        type: "tiếng thanh huyền",
      },
      value: 4,
      contrast_group: "contrast",
    },
    {
      id: "ton_nha",
      label: "tiếng nhà",
      glyph: "nhà",
      image: {
        kind: "emoji",
        ref: "🏠",
      },
      category: {
        type: "tiếng thanh huyền",
      },
      value: 5,
      contrast_group: "contrast",
    },
    {
      id: "ton_bo",
      label: "tiếng bò",
      glyph: "bò",
      image: {
        kind: "emoji",
        ref: "🐄",
      },
      category: {
        type: "tiếng thanh huyền",
      },
      value: 6,
      contrast_group: "contrast",
    },
  ],
  axes: {
    category: {
      values: ["tiếng thanh ngang", "tiếng thanh huyền"],
      ordered: true,
    },
  },
  relations: [
    {
      type: "pair",
      source_id: "ton_ca",
      target_id: "ton_ga",
    },
    {
      type: "pair",
      source_id: "ton_hoa",
      target_id: "ton_nha",
    },
    {
      type: "pair",
      source_id: "ton_ong",
      target_id: "ton_bo",
    },
    {
      type: "contrast",
      source_id: "ton_ca",
      target_id: "ton_ga",
    },
    {
      type: "contrast",
      source_id: "ton_hoa",
      target_id: "ton_nha",
    },
    {
      type: "contrast",
      source_id: "ton_ong",
      target_id: "ton_bo",
    },
  ],
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Thanh ngang và thanh huyền",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Thanh ngang và thanh huyền",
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
      "Chúng mình cùng tìm hiểu về Thanh ngang và thanh huyền nhé",
  },
  ordering: ["ton_ca", "ton_hoa", "ton_ong", "ton_ga", "ton_nha", "ton_bo"],
};

export const C5_TON_02_SEED: SkillSeed = {
  identity: C5_TON_02_IDENTITY,
  dataset: C5_TON_02_DATASET,
  levels: [
    {
      code: "GL-C5-TON-TAP-0003",
      template: "GT-001",
      band: "4-5",
      difficulty: 3,
      theme: "art",
      rounds: 3,
    },
    {
      code: "GL-C5-TON-TAP-0004",
      template: "GT-001",
      band: "4-5",
      difficulty: 4,
      theme: "space",
      rounds: 3,
    },
    {
      code: "GL-C5-TON-TCMP-0001",
      template: "GT-003",
      band: "4-5",
      difficulty: 3,
      theme: "family",
      rounds: 3,
    },
    {
      code: "GL-C5-TON-INTRO-6003",
      template: "GT-000",
      band: "5-6",
      difficulty: 3,
      theme: "ocean",
      rounds: 3,
      sequence_no: 61,
    },
    {
      code: "GL-C5-TON-BEAT-6004",
      template: "GT-034",
      band: "5-6",
      difficulty: 4,
      theme: "vehicle",
      rounds: 3,
      sequence_no: 63,
    },
    {
      code: "GL-C5-TON-FCR-6006",
      template: "GT-036",
      band: "5-6",
      difficulty: 4,
      theme: "space",
      rounds: 3,
      sequence_no: 65,
    },
    {
      code: "GL-C5-TON-MATCH-6008",
      template: "GT-005",
      band: "5-6",
      difficulty: 4,
      theme: "body",
      rounds: 3,
      sequence_no: 67,
    },
    {
      code: "GL-C5-TON-SLOT-6010",
      template: "GT-008",
      band: "5-6",
      difficulty: 4,
      theme: "festival",
      rounds: 3,
      sequence_no: 69,
    },
  ],
};
