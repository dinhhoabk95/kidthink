import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C6_INI_03_IDENTITY: SkillIdentity = {
  code: "C6.INI.03",
  taxonomy_key: "cognition.executive-function.initiative-notice-need-for-help",
  strand_code: "C6.INI",
  competency_code: "C6",
  name: "Nhận ra khi cần giúp",
  age_min: 5,
  age_max: 5,
  difficulty: 4,
  thinking_processes: ["verify", "describe"],
  tier: "advanced",
  prerequisites: ["C6.MON.01"],
  learning_objectives: [
    {
      code: "LO-C6.INI.03-01",
      behaviour: "Nhận biết và thực hành Nhận ra khi cần giúp ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C6.INI.03-02",
      behaviour: "Vận dụng Nhận ra khi cần giúp trong môi trường tương tác",
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C6.INI.03-03",
      behaviour:
        "Giải quyết vấn đề nâng cao liên quan tới Nhận ra khi cần giúp",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C6_INI_03_DATASET: SkillDataset = {
  skill_code: "C6.INI.03",
  concept_label: "Nhận ra khi cần giúp",
  surface: "game",
  items: [
    {
      id: "butterfly",
      label: "con bướm",
      image: {
        kind: "emoji",
        ref: "🦋",
      },
      category: {
        type: "thú trên cạn",
        color: "blue",
        shape: "triangle",
      },
      value: 1,
      ordering: 1,
      contrast_group: "land_animals",
    },
    {
      id: "snail",
      label: "ốc sên",
      image: {
        kind: "emoji",
        ref: "🐌",
      },
      category: {
        type: "thú trên cạn",
        color: "yellow",
        shape: "circle",
      },
      value: 2,
      ordering: 2,
      contrast_group: "land_animals",
    },
    {
      id: "owl",
      label: "cú mèo",
      image: {
        kind: "emoji",
        ref: "🦉",
      },
      category: {
        type: "thú trên cạn",
        color: "red",
        shape: "circle",
      },
      value: 3,
      ordering: 3,
      contrast_group: "land_animals",
    },
    {
      id: "bee",
      label: "con ong",
      image: {
        kind: "emoji",
        ref: "🐝",
      },
      category: {
        type: "thú trên cạn",
        color: "yellow",
        shape: "triangle",
      },
      value: 4,
      ordering: 4,
      contrast_group: "land_animals",
    },
    {
      id: "octopus",
      label: "bạch tuộc",
      image: {
        kind: "emoji",
        ref: "🐙",
      },
      category: {
        type: "thú dưới nước",
        color: "red",
        shape: "circle",
      },
      value: 5,
      ordering: 5,
      contrast_group: "sea_animals",
    },
    {
      id: "turtle",
      label: "rùa biển",
      image: {
        kind: "emoji",
        ref: "🐢",
      },
      category: {
        type: "thú dưới nước",
        color: "green",
        shape: "circle",
      },
      value: 6,
      ordering: 6,
      contrast_group: "sea_animals",
    },
    {
      id: "seal",
      label: "hải cẩu",
      image: {
        kind: "emoji",
        ref: "🦭",
      },
      category: {
        type: "thú dưới nước",
        color: "blue",
        shape: "triangle",
      },
      value: 7,
      ordering: 7,
      contrast_group: "sea_animals",
    },
    {
      id: "whale",
      label: "cá voi",
      image: {
        kind: "emoji",
        ref: "🐳",
      },
      category: {
        type: "thú dưới nước",
        color: "blue",
        shape: "circle",
      },
      value: 8,
      ordering: 8,
      contrast_group: "sea_animals",
    },
  ],
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Nhận ra khi cần giúp",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Nhận ra khi cần giúp",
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
    narration_template: "Chúng mình cùng nhận biết khi nào cần nhờ giúp đỡ nhé",
  },
  axes: {
    type: ["thú trên cạn", "thú dưới nước"],
    level: {
      values: ["dễ", "vừa", "khó", "cần giúp"],
      ordered: true,
    },
  },
  relations: [
    {
      source_id: "butterfly",
      target_id: "snail",
      type: "pair",
    },
    {
      source_id: "owl",
      target_id: "bee",
      type: "pair",
    },
    {
      source_id: "octopus",
      target_id: "turtle",
      type: "pair",
    },
    {
      source_id: "seal",
      target_id: "whale",
      type: "pair",
    },
  ],
  ordering: [
    "butterfly",
    "snail",
    "owl",
    "bee",
    "octopus",
    "turtle",
    "seal",
    "whale",
  ],
};

export const C6_INI_03_SEED: SkillSeed = {
  identity: C6_INI_03_IDENTITY,
  dataset: C6_INI_03_DATASET,
  levels: [
    {
      code: "GL-C6-INI-MEAS-0001",
      template: "GT-028",
      band: "4-5",
      difficulty: 3,
      theme: "job",
      rounds: 3,
    },
    {
      code: "GL-C6-INI-TIME-0001",
      template: "GT-029",
      band: "4-5",
      difficulty: 3,
      theme: "school",
      rounds: 3,
    },
    {
      code: "GL-C6-INI-PICT-0001",
      template: "GT-031",
      band: "5-6",
      difficulty: 3,
      theme: "nature",
      rounds: 3,
    },
  ],
};
