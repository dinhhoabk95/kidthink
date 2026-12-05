import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C2_SOL_06_IDENTITY: SkillIdentity = {
  code: "C2.SOL.06",
  taxonomy_key: "mathematics.shapes-space.solid-cone",
  strand_code: "C2.SOL",
  competency_code: "C2",
  name: "Khối nón",
  age_min: 5,
  age_max: 5,
  difficulty: 4,
  thinking_processes: ["observe", "compare"],
  tier: "advanced",
  prerequisites: ["C2.SOL.03", "C2.GEO.03"],
  learning_objectives: [
    {
      code: "LO-C2.SOL.06-01",
      behaviour: "Nhận biết và thực hành Khối nón ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C2.SOL.06-02",
      behaviour: "Vận dụng Khối nón trong môi trường tương tác",
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C2.SOL.06-03",
      behaviour: "Giải quyết vấn đề nâng cao liên quan tới Khối nón",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C2_SOL_06_DATASET: SkillDataset = {
  skill_code: "C2.SOL.06",
  concept_label: "Khối nón",
  surface: "game",
  items: [
    {
      id: "icecream_cone",
      label: "kem ốc quế",
      value: 1,
      image: {
        kind: "emoji",
        ref: "🍦",
      },
      category: {
        type: "khối nón",
      },
      contrast_group: "cone",
    },
    {
      id: "party_hat",
      label: "ống hoa giấy chóp nhọn",
      value: 2,
      image: {
        kind: "emoji",
        ref: "🎉",
      },
      category: {
        type: "khối nón",
      },
      contrast_group: "cone",
    },
    {
      id: "tent_cone",
      label: "lều chóp nón",
      value: 3,
      image: {
        kind: "emoji",
        ref: "⛺",
      },
      category: {
        type: "khối nón",
      },
      contrast_group: "cone",
    },
    {
      id: "carrot_cone",
      label: "củ cà rốt chóp nhọn",
      value: 4,
      image: {
        kind: "emoji",
        ref: "🥕",
      },
      category: {
        type: "khối nón",
      },
      contrast_group: "cone",
    },
    {
      id: "ball_other",
      label: "quả bóng tròn",
      value: 5,
      image: {
        kind: "emoji",
        ref: "⚽",
      },
      category: {
        type: "khối khác",
      },
      contrast_group: "other_solid",
    },
    {
      id: "dice_other",
      label: "xúc xắc vuông",
      value: 6,
      image: {
        kind: "emoji",
        ref: "🎲",
      },
      category: {
        type: "khối khác",
      },
      contrast_group: "other_solid",
    },
    {
      id: "can_other",
      label: "lon nước trụ",
      value: 7,
      image: {
        kind: "emoji",
        ref: "🥫",
      },
      category: {
        type: "khối khác",
      },
      contrast_group: "other_solid",
    },
    {
      id: "box_other",
      label: "hộp các-tông",
      value: 8,
      image: {
        kind: "emoji",
        ref: "📦",
      },
      category: {
        type: "khối khác",
      },
      contrast_group: "other_solid",
    },
  ],
  relations: [
    {
      type: "contrast",
      source_id: "icecream_cone",
      target_id: "ball_other",
      metadata: {
        dimension: "solid_type",
      },
    },
    {
      type: "contrast",
      source_id: "party_hat",
      target_id: "dice_other",
      metadata: {
        dimension: "solid_type",
      },
    },
    {
      type: "pair",
      source_id: "icecream_cone",
      target_id: "party_hat",
      metadata: {
        relation: "cùng khối nón",
      },
    },
    {
      type: "pair",
      source_id: "ball_other",
      target_id: "dice_other",
      metadata: {
        relation: "cùng khối khác",
      },
    },
  ],
  axes: {
    solid_type: {
      values: ["khối nón", "khối khác"],
      ordered: true,
    },
  },
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Khối nón",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Khối nón",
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
    narration_template: "Chúng mình cùng tìm hiểu về Khối nón nhé",
  },
  ordering: [
    "icecream_cone",
    "party_hat",
    "tent_cone",
    "carrot_cone",
    "ball_other",
    "dice_other",
    "can_other",
    "box_other",
  ],
};

export const C2_SOL_06_SEED: SkillSeed = {
  identity: C2_SOL_06_IDENTITY,
  dataset: C2_SOL_06_DATASET,
  levels: [
    {
      code: "GL-C2-SOL-TAP-0011",
      template: "GT-001",
      band: "4-5",
      difficulty: 3,
      theme: "home",
      rounds: 3,
    },
    {
      code: "GL-C2-SOL-TAP-0012",
      template: "GT-001",
      band: "4-5",
      difficulty: 4,
      theme: "animal",
      rounds: 3,
    },
    {
      code: "GL-C2-SOL-TCNT-0011",
      template: "GT-002",
      band: "4-5",
      difficulty: 3,
      theme: "nature",
      rounds: 3,
    },
  ],
};
