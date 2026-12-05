import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C5_TMK_02_IDENTITY: SkillIdentity = {
  code: "C5.TMK.02",
  taxonomy_key: "language.pre-reading.tone-mark-acute-and-dot",
  strand_code: "C5.TMK",
  competency_code: "C5",
  name: "Dấu sắc và dấu nặng",
  age_min: 5,
  age_max: 5,
  difficulty: 3,
  thinking_processes: ["observe", "compare"],
  tier: "core",
  prerequisites: ["C5.TMK.01"],
  learning_objectives: [
    {
      code: "LO-C5.TMK.02-01",
      behaviour: "Nhận biết và thực hành Dấu sắc và dấu nặng ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C5.TMK.02-02",
      behaviour:
        "Phân biệt và so sánh Dấu sắc và dấu nặng trong các ngữ cảnh khác nhau",
      observable_criteria:
        "Trẻ phân biệt đúng giữa các phương án gây nhiễu trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C5.TMK.02-03",
      behaviour: "Vận dụng và ghi nhớ Dấu sắc và dấu nặng",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C5_TMK_02_DATASET: SkillDataset = {
  skill_code: "C5.TMK.02",
  concept_label: "Dấu sắc và dấu nặng",
  surface: "game",
  items: [
    {
      id: "tmk_ca_sac",
      label: "dấu sắc (con cá)",
      glyph: "cá",
      image: {
        kind: "emoji",
        ref: "🐟",
      },
      category: {
        type: "dấu sắc",
        label: "Tiếng có dấu sắc",
      },
      value: 1,
      contrast_group: "primary",
    },
    {
      id: "tmk_la_sac",
      label: "dấu sắc (chiếc lá)",
      glyph: "lá",
      image: {
        kind: "emoji",
        ref: "🍃",
      },
      category: {
        type: "dấu sắc",
        label: "Tiếng có dấu sắc",
      },
      value: 2,
      contrast_group: "primary",
    },
    {
      id: "tmk_non_sac",
      label: "dấu sắc (cái nón)",
      glyph: "nón",
      image: {
        kind: "emoji",
        ref: "👒",
      },
      category: {
        type: "dấu sắc",
        label: "Tiếng có dấu sắc",
      },
      value: 3,
      contrast_group: "primary",
    },
    {
      id: "tmk_vit_nang",
      label: "dấu nặng (con vịt)",
      glyph: "vịt",
      image: {
        kind: "emoji",
        ref: "🦆",
      },
      category: {
        type: "dấu nặng",
        label: "Tiếng có dấu nặng",
      },
      value: 4,
      contrast_group: "contrast",
    },
    {
      id: "tmk_keo_nang",
      label: "dấu nặng (viên kẹo)",
      glyph: "kẹo",
      image: {
        kind: "emoji",
        ref: "🍬",
      },
      category: {
        type: "dấu nặng",
        label: "Tiếng có dấu nặng",
      },
      value: 5,
      contrast_group: "contrast",
    },
    {
      id: "tmk_ngua_nang",
      label: "dấu nặng (con ngựa)",
      glyph: "ngựa",
      image: {
        kind: "emoji",
        ref: "🐴",
      },
      category: {
        type: "dấu nặng",
        label: "Tiếng có dấu nặng",
      },
      value: 6,
      contrast_group: "contrast",
    },
  ],
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Dấu sắc và dấu nặng",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Dấu sắc và dấu nặng",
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
    narration_template: "Chúng mình cùng tìm hiểu về Dấu sắc và dấu nặng nhé",
  },
  ordering: [
    "tmk_ca_sac",
    "tmk_la_sac",
    "tmk_non_sac",
    "tmk_vit_nang",
    "tmk_keo_nang",
    "tmk_ngua_nang",
  ],
  axes: {
    category: {
      values: ["dấu sắc", "dấu nặng"],
      ordered: true,
    },
  },
  relations: [
    {
      type: "pair",
      source_id: "tmk_ca_sac",
      target_id: "tmk_la_sac",
    },
    {
      type: "pair",
      source_id: "tmk_vit_nang",
      target_id: "tmk_keo_nang",
    },
    {
      type: "contrast",
      source_id: "tmk_ca_sac",
      target_id: "tmk_vit_nang",
    },
  ],
};

export const C5_TMK_02_SEED: SkillSeed = {
  identity: C5_TMK_02_IDENTITY,
  dataset: C5_TMK_02_DATASET,
  levels: [
    {
      code: "GL-C5-TMK-INTRO-0002",
      template: "GT-000",
      band: "5-6",
      difficulty: 1,
      theme: "family",
      rounds: 1,
      sequence_no: 1,
      skill_codes: ["C5.TMK.02"],
    },
    {
      code: "GL-C5-TMK-TAP-0006",
      template: "GT-001",
      band: "5-6",
      difficulty: 2,
      theme: "school",
      rounds: 3,
    },
    {
      code: "GL-C5-TMK-TAP-0008",
      template: "GT-001",
      band: "5-6",
      difficulty: 3,
      theme: "home",
      rounds: 3,
    },
    {
      code: "GL-C5-TMK-PAIR-0006",
      template: "GT-003",
      band: "5-6",
      difficulty: 2,
      theme: "food",
      rounds: 3,
    },
    {
      code: "GL-C5-TMK-BEAT-6003",
      template: "GT-034",
      band: "5-6",
      difficulty: 2,
      theme: "ocean",
      rounds: 3,
      sequence_no: 61,
    },
  ],
};
