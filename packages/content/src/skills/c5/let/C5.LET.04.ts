import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C5_LET_04_IDENTITY: SkillIdentity = {
  code: "C5.LET.04",
  taxonomy_key: "language.pre-reading.letter-consonants-group-two",
  strand_code: "C5.LET",
  competency_code: "C5",
  name: "Nhận biết k · l · m · n · p · q",
  age_min: 5,
  age_max: 5,
  difficulty: 2,
  thinking_processes: ["observe", "match"],
  tier: "core",
  prerequisites: ["C5.LET.03"],
  learning_objectives: [
    {
      code: "LO-C5.LET.04-01",
      behaviour:
        "Nhận biết và thực hành Nhận biết k · l · m · n · p · q ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C5.LET.04-02",
      behaviour:
        "Phân biệt và so sánh Nhận biết k · l · m · n · p · q trong các ngữ cảnh khác nhau",
      observable_criteria:
        "Trẻ phân biệt đúng giữa các phương án gây nhiễu trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C5.LET.04-03",
      behaviour: "Vận dụng và ghi nhớ Nhận biết k · l · m · n · p · q",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C5_LET_04_DATASET: SkillDataset = {
  skill_code: "C5.LET.04",
  concept_label: "Nhận biết k · l · m · n · p · q",
  surface: "game",
  items: [
    {
      id: "let_k",
      label: "chữ k (viên kẹo)",
      glyph: "k",
      image: {
        kind: "emoji",
        ref: "🍬",
      },
      category: {
        type: "phụ âm nhóm 1",
        label: "Phụ âm nhóm 1",
      },
      contrast_group: "primary",
      value: 1,
      ordering: 1,
    },
    {
      id: "let_l",
      label: "chữ l (chiếc lá)",
      glyph: "l",
      image: {
        kind: "emoji",
        ref: "🍃",
      },
      category: {
        type: "phụ âm nhóm 1",
        label: "Phụ âm nhóm 1",
      },
      contrast_group: "primary",
      value: 2,
      ordering: 2,
    },
    {
      id: "let_m",
      label: "chữ m (con mèo)",
      glyph: "m",
      image: {
        kind: "emoji",
        ref: "🐱",
      },
      category: {
        type: "phụ âm nhóm 1",
        label: "Phụ âm nhóm 1",
      },
      contrast_group: "primary",
      value: 3,
      ordering: 3,
    },
    {
      id: "let_n",
      label: "chữ n (cây nấm)",
      glyph: "n",
      image: {
        kind: "emoji",
        ref: "🍄",
      },
      category: {
        type: "phụ âm nhóm 2",
        label: "Phụ âm nhóm 2",
      },
      contrast_group: "contrast",
      value: 4,
      ordering: 4,
    },
    {
      id: "let_p",
      label: "chữ p (cục pin)",
      glyph: "p",
      image: {
        kind: "emoji",
        ref: "🔋",
      },
      category: {
        type: "phụ âm nhóm 2",
        label: "Phụ âm nhóm 2",
      },
      contrast_group: "contrast",
      value: 5,
      ordering: 5,
    },
    {
      id: "let_q",
      label: "chữ q (hộp quà)",
      glyph: "q",
      image: {
        kind: "emoji",
        ref: "🎁",
      },
      category: {
        type: "phụ âm nhóm 2",
        label: "Phụ âm nhóm 2",
      },
      contrast_group: "contrast",
      value: 6,
      ordering: 6,
    },
  ],
  relations: [
    {
      type: "pair",
      source_id: "let_k",
      target_id: "let_l",
      explanation: "cùng là phụ âm nhóm một",
    },
    {
      type: "pair",
      source_id: "let_n",
      target_id: "let_p",
      explanation: "cùng là phụ âm nhóm hai",
    },
    {
      type: "contrast",
      source_id: "let_k",
      target_id: "let_n",
      explanation: "khác nhóm phụ âm",
    },
  ],
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Nhận biết k · l · m · n · p · q",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Nhận biết k · l · m · n · p · q",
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
      "Chúng mình cùng tìm hiểu về Nhận biết k · l · m · n · p · q nhé",
  },
  ordering: ["let_k", "let_l", "let_m", "let_n", "let_p", "let_q"],
};

export const C5_LET_04_SEED: SkillSeed = {
  identity: C5_LET_04_IDENTITY,
  dataset: C5_LET_04_DATASET,
  levels: [
    {
      code: "GL-C5-LET-INTRO-0004",
      template: "GT-000",
      band: "5-6",
      difficulty: 1,
      theme: "school",
      rounds: 1,
      sequence_no: 1,
      skill_codes: ["C5.LET.04"],
    },
    {
      code: "GL-C5-LET-TAP-0016",
      template: "GT-001",
      band: "5-6",
      difficulty: 1,
      theme: "vehicle",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-TAP-0017",
      template: "GT-001",
      band: "5-6",
      difficulty: 2,
      theme: "ocean",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-TAP-0018",
      template: "GT-001",
      band: "5-6",
      difficulty: 2,
      theme: "space",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-MULTI-0016",
      template: "GT-002",
      band: "5-6",
      difficulty: 1,
      theme: "animal",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-MULTI-0017",
      template: "GT-002",
      band: "5-6",
      difficulty: 2,
      theme: "farm",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-MULTI-0018",
      template: "GT-002",
      band: "5-6",
      difficulty: 2,
      theme: "home",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-HUNT-0008",
      template: "GT-037",
      band: "5-6",
      difficulty: 2,
      theme: "home",
      rounds: 3,
    },
    {
      code: "GL-C5-LET-MATCH-6003",
      template: "GT-005",
      band: "4-5",
      difficulty: 1,
      theme: "vehicle",
      rounds: 3,
      sequence_no: 61,
    },
    {
      code: "GL-C5-LET-SLOT-6005",
      template: "GT-008",
      band: "4-5",
      difficulty: 2,
      theme: "family",
      rounds: 3,
      sequence_no: 63,
    },
    {
      code: "GL-C5-LET-DROP-6007",
      template: "GT-003",
      band: "4-5",
      difficulty: 2,
      theme: "weather",
      rounds: 3,
      sequence_no: 65,
    },
    {
      code: "GL-C5-LET-SORT-6009",
      template: "GT-004",
      band: "4-5",
      difficulty: 2,
      theme: "job",
      rounds: 3,
      sequence_no: 67,
    },
    {
      code: "GL-C5-LET-DED-6011",
      template: "GT-009",
      band: "4-5",
      difficulty: 2,
      theme: "farm",
      rounds: 3,
      sequence_no: 69,
    },
  ],
};
