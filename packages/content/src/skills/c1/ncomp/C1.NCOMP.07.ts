import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";
import { numeralItem } from "#src/inventories/index";

export const C1_NCOMP_07_IDENTITY: SkillIdentity = {
  code: "C1.NCOMP.07",
  taxonomy_key: "mathematics.operations.number-composition-split-eight",
  strand_code: "C1.NCOMP",
  competency_code: "C1",
  name: "Tách số 8",
  age_min: 5,
  age_max: 5,
  difficulty: 4,
  thinking_processes: ["solve"],
  tier: "advanced",
  prerequisites: ["C1.NCOMP.06"],
  learning_objectives: [
    {
      code: "LO-C1.NCOMP.07-01",
      behaviour: "Nhận biết và thực hành Tách số 8 ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C1.NCOMP.07-02",
      behaviour: "Vận dụng Tách số 8 trong môi trường tương tác",
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C1.NCOMP.07-03",
      behaviour: "Giải quyết vấn đề nâng cao liên quan tới Tách số 8",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C1_NCOMP_07_DATASET: SkillDataset = {
  skill_code: "C1.NCOMP.07",
  concept_label: "Tách số 8",
  surface: "game",
  items: [
    numeralItem("n0", {
      label: "số 0",
      image: {
        kind: "emoji",
        ref: "⚪",
      },
      contrast_group: "quantity",
      category: {
        type: "tách số tám",
        role: "phần",
      },
    }),
    numeralItem("n1", {
      image: {
        kind: "emoji",
        ref: "🍎",
      },
      contrast_group: "quantity",
      category: {
        type: "tách số tám",
        role: "phần",
      },
    }),
    numeralItem("n2", {
      image: {
        kind: "emoji",
        ref: "🍐",
      },
      contrast_group: "quantity",
      category: {
        type: "tách số tám",
        role: "phần",
      },
    }),
    numeralItem("n3", {
      image: {
        kind: "emoji",
        ref: "🍊",
      },
      contrast_group: "quantity",
      category: {
        type: "tách số tám",
        role: "phần",
      },
    }),
    numeralItem("n4", {
      image: {
        kind: "emoji",
        ref: "🍋",
      },
      contrast_group: "quantity",
      category: {
        type: "tách số tám",
        role: "phần",
      },
    }),
    numeralItem("n5", {
      image: {
        kind: "emoji",
        ref: "🍓",
      },
      contrast_group: "quantity",
      category: {
        type: "tách số tám",
        role: "phần",
      },
    }),
    numeralItem("n6", {
      image: {
        kind: "emoji",
        ref: "🍇",
      },
      contrast_group: "quantity",
      category: {
        type: "tách số tám",
        role: "phần",
      },
    }),
    numeralItem("n7", {
      image: {
        kind: "emoji",
        ref: "🍉",
      },
      contrast_group: "quantity",
      category: {
        type: "tách số tám",
        role: "phần",
      },
    }),
    numeralItem("n8", {
      image: {
        kind: "emoji",
        ref: "🍒",
      },
      contrast_group: "quantity",
      category: {
        type: "tách số tám",
        role: "tổng",
      },
    }),
  ],
  relations: [
    {
      type: "subset",
      source_id: "n0",
      target_id: "n8",
      metadata: {
        bond_id: "bond_8_0_8",
        part_a: 0,
        part_b: 8,
        whole: 8,
      },
    },
    {
      type: "subset",
      source_id: "n1",
      target_id: "n8",
      metadata: {
        bond_id: "bond_8_1_7",
        part_a: 1,
        part_b: 7,
        whole: 8,
      },
    },
    {
      type: "subset",
      source_id: "n2",
      target_id: "n8",
      metadata: {
        bond_id: "bond_8_2_6",
        part_a: 2,
        part_b: 6,
        whole: 8,
      },
    },
    {
      type: "subset",
      source_id: "n3",
      target_id: "n8",
      metadata: {
        bond_id: "bond_8_3_5",
        part_a: 3,
        part_b: 5,
        whole: 8,
      },
    },
    {
      type: "subset",
      source_id: "n4",
      target_id: "n8",
      metadata: {
        bond_id: "bond_8_4_4",
        part_a: 4,
        part_b: 4,
        whole: 8,
      },
    },
    {
      type: "subset",
      source_id: "n5",
      target_id: "n8",
      metadata: {
        bond_id: "bond_8_5_3",
        part_a: 5,
        part_b: 3,
        whole: 8,
      },
    },
    {
      type: "subset",
      source_id: "n6",
      target_id: "n8",
      metadata: {
        bond_id: "bond_8_6_2",
        part_a: 6,
        part_b: 2,
        whole: 8,
      },
    },
    {
      type: "subset",
      source_id: "n7",
      target_id: "n8",
      metadata: {
        bond_id: "bond_8_7_1",
        part_a: 7,
        part_b: 1,
        whole: 8,
      },
    },
  ],
  axes: {
    role: {
      values: ["phần", "tổng"],
    },
  },
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với tách số 8",
      representation: "discrete-object",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng tách số 8",
      representation: "discrete-object",
    },
    {
      rung: 3,
      dimension: "distractor_count",
      description: "Phân biệt tách số 8 với phương án nhiễu",
      representation: "ten-frame",
    },
    {
      rung: 4,
      dimension: "item_count",
      description: "Mở rộng phạm vi tách số 8",
      representation: "ten-frame",
    },
    {
      rung: 5,
      dimension: "speed_scaffolding",
      description: "Thuần thục tách số 8 và tự làm một mình",
      representation: "ten-frame",
    },
  ],
  phrasing: {
    prompt_template: "Bé hãy chọn {label} nhé!",
    narration_template: "Chúng mình cùng tìm hiểu về Tách số 8 nhé",
  },
  ordering: ["n0", "n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8"],
};

export const C1_NCOMP_07_SEED: SkillSeed = {
  identity: C1_NCOMP_07_IDENTITY,
  dataset: C1_NCOMP_07_DATASET,
  levels: [
    {
      code: "GL-C1-NCOMP-PICT-0011",
      template: "GT-031",
      band: "5-6",
      difficulty: 3,
      theme: "weather",
      rounds: 3,
    },
    {
      code: "GL-C1-NCOMP-PICT-0012",
      template: "GT-031",
      band: "5-6",
      difficulty: 4,
      theme: "festival",
      rounds: 3,
    },
    {
      code: "GL-C1-NCOMP-TAP-0031",
      template: "GT-001",
      band: "4-5",
      difficulty: 3,
      theme: "farm",
      rounds: 3,
    },
    {
      code: "GL-C1-NCOMP-INTRO-6010",
      template: "GT-000",
      band: "5-6",
      difficulty: 3,
      theme: "animal",
      rounds: 3,
      sequence_no: 61,
    },
    {
      code: "GL-C1-NCOMP-BOND-6006",
      template: "GT-007",
      band: "5-6",
      difficulty: 4,
      theme: "ocean",
      rounds: 3,
      sequence_no: 63,
    },
    {
      code: "GL-C1-NCOMP-SLOT-6008",
      template: "GT-008",
      band: "5-6",
      difficulty: 4,
      theme: "vehicle",
      rounds: 3,
      sequence_no: 65,
    },
  ],
};
