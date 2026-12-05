import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C2_GRD_01_IDENTITY: SkillIdentity = {
  code: "C2.GRD.01",
  taxonomy_key: "mathematics.shapes-space.grid-rows-and-columns",
  strand_code: "C2.GRD",
  competency_code: "C2",
  name: "Hàng và cột",
  age_min: 5,
  age_max: 5,
  difficulty: 3,
  thinking_processes: ["observe", "sort"],
  tier: "core",
  prerequisites: ["C2.ORI.03", "C2.ORI.01"],
  learning_objectives: [
    {
      code: "LO-C2.GRD.01-01",
      behaviour: "Nhận biết và thực hành Hàng và cột ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C2.GRD.01-02",
      behaviour: "Vận dụng Hàng và cột trong môi trường tương tác",
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C2.GRD.01-03",
      behaviour: "Giải quyết vấn đề nâng cao liên quan tới Hàng và cột",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C2_GRD_01_DATASET: SkillDataset = {
  skill_code: "C2.GRD.01",
  concept_label: "Hàng và cột",
  surface: "game",
  items: [
    {
      id: "treasure_chest",
      label: "đồng xu kho báu",
      image: {
        kind: "emoji",
        ref: "🪙",
      },
      category: {
        type: "điểm đích",
      },
      contrast_group: "grid_target",
      value: 1,
      ordering: 1,
    },
    {
      id: "target_flag",
      label: "lá cờ chiến thắng",
      image: {
        kind: "emoji",
        ref: "🚩",
      },
      category: {
        type: "điểm đích",
      },
      contrast_group: "grid_target",
      value: 2,
      ordering: 2,
    },
    {
      id: "target_house",
      label: "ngôi nhà ấm áp",
      image: {
        kind: "emoji",
        ref: "🏡",
      },
      category: {
        type: "điểm đích",
      },
      contrast_group: "grid_target",
      value: 3,
      ordering: 3,
    },
    {
      id: "target_star",
      label: "ngôi sao vàng",
      image: {
        kind: "emoji",
        ref: "⭐",
      },
      category: {
        type: "điểm đích",
      },
      contrast_group: "grid_target",
      value: 4,
      ordering: 4,
    },
    {
      id: "obstacle_rock",
      label: "tảng đá lớn",
      image: {
        kind: "emoji",
        ref: "🪨",
      },
      category: {
        type: "vật cản",
      },
      contrast_group: "grid_obstacle",
      value: 5,
      ordering: 5,
    },
    {
      id: "obstacle_tree",
      label: "cây xanh rậm rạp",
      image: {
        kind: "emoji",
        ref: "🌳",
      },
      category: {
        type: "vật cản",
      },
      contrast_group: "grid_obstacle",
      value: 6,
      ordering: 6,
    },
    {
      id: "obstacle_water",
      label: "vũng nước sâu",
      image: {
        kind: "emoji",
        ref: "💧",
      },
      category: {
        type: "vật cản",
      },
      contrast_group: "grid_obstacle",
      value: 7,
      ordering: 7,
    },
    {
      id: "obstacle_fence",
      label: "hàng rào gỗ",
      image: {
        kind: "emoji",
        ref: "🪵",
      },
      category: {
        type: "vật cản",
      },
      contrast_group: "grid_obstacle",
      value: 8,
      ordering: 8,
    },
  ],
  relations: [
    {
      type: "pair",
      source_id: "treasure_chest",
      target_id: "obstacle_rock",
    },
    {
      type: "pair",
      source_id: "target_flag",
      target_id: "obstacle_tree",
    },
    {
      type: "pair",
      source_id: "target_house",
      target_id: "obstacle_water",
    },
    {
      type: "pair",
      source_id: "target_star",
      target_id: "obstacle_fence",
    },
    {
      type: "contrast",
      source_id: "treasure_chest",
      target_id: "obstacle_rock",
    },
  ],
  axes: {
    category: {
      values: ["điểm đích", "vật cản"],
    },
    order: {
      values: ["1", "2", "3", "4", "5", "6", "7", "8"],
      ordered: true,
    },
  },
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Hàng và cột",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Hàng và cột",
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
    narration_template: "Chúng mình cùng tìm hiểu về Hàng và cột nhé",
  },
  ordering: [
    "treasure_chest",
    "target_flag",
    "target_house",
    "target_star",
    "obstacle_rock",
    "obstacle_tree",
    "obstacle_water",
    "obstacle_fence",
  ],
};

export const C2_GRD_01_SEED: SkillSeed = {
  identity: C2_GRD_01_IDENTITY,
  dataset: C2_GRD_01_DATASET,
  levels: [
    {
      template: "GT-000",
      band: "4-5",
      difficulty: 1,
      theme: "school",
    },
    {
      code: "GL-C2-GRD-TAP-0001",
      template: "GT-001",
      band: "4-5",
      difficulty: 2,
      theme: "food",
      rounds: 3,
    },
    {
      code: "GL-C2-GRD-TAP-0002",
      template: "GT-001",
      band: "4-5",
      difficulty: 3,
      theme: "vehicle",
      rounds: 3,
    },
    {
      code: "GL-C2-GRD-TCNT-0001",
      template: "GT-002",
      band: "4-5",
      difficulty: 2,
      theme: "art",
      rounds: 3,
    },
    {
      code: "GL-C2-GRD-TCMP-0001",
      template: "GT-003",
      band: "4-5",
      difficulty: 2,
      theme: "family",
      rounds: 3,
    },
    {
      code: "GL-C2-GRD-PAIR-0001",
      template: "GT-004",
      band: "4-5",
      difficulty: 2,
      theme: "weather",
      rounds: 3,
    },
    {
      code: "GL-C2-GRD-PATT-0001",
      template: "GT-005",
      band: "4-5",
      difficulty: 2,
      theme: "job",
      rounds: 3,
    },
    {
      code: "GL-C2-GRD-MAZE-0005",
      template: "GT-013",
      band: "5-6",
      difficulty: 1,
      theme: "school",
      rounds: 3,
    },
    {
      code: "GL-C2-GRD-SLOT-0003",
      template: "GT-008",
      band: "5-6",
      difficulty: 3,
      theme: "school",
      rounds: 3,
    },
    {
      code: "GL-C2-GRD-SLOT-0004",
      template: "GT-008",
      band: "5-6",
      difficulty: 4,
      theme: "farm",
      rounds: 3,
    },
  ],
};
