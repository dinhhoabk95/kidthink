import type { SkillDataset, SkillIdentity, SkillSeed } from "@mindkid/shared";

export const C5_PRA_05_IDENTITY: SkillIdentity = {
  code: "C5.PRA.05",
  taxonomy_key: "language.speaking.conversation-retell-to-absent-person",
  strand_code: "C5.PRA",
  competency_code: "C5",
  name: "Kể lại cho người vắng mặt",
  age_min: 5,
  age_max: 5,
  difficulty: 4,
  thinking_processes: ["recall", "describe"],
  tier: "advanced",
  prerequisites: ["C5.STO.01", "C5.PRA.03"],
  learning_objectives: [
    {
      code: "LO-C5.PRA.05-01",
      behaviour:
        "Nhận biết và thực hành Kể lại cho người vắng mặt ở mức cơ bản",
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: "LO-C5.PRA.05-02",
      behaviour:
        "Vận dụng Kể lại cho người vắng mặt trong môi trường tương tác",
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: "LO-C5.PRA.05-03",
      behaviour:
        "Giải quyết vấn đề nâng cao liên quan tới Kể lại cho người vắng mặt",
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ],
};

export const C5_PRA_05_DATASET: SkillDataset = {
  skill_code: "C5.PRA.05",
  concept_label: "Kể lại cho người vắng mặt",
  surface: "game",
  items: [
    {
      id: "pra_ke_chuyen_truong",
      label: "kể chuyện ở lớp",
      image: {
        kind: "emoji",
        ref: "🏫",
      },
      category: {
        type: "chuyện ở lớp",
        label: "Chuyện ở lớp",
      },
      contrast_group: "primary",
      value: 1,
      ordering: 1,
      audio_path: "/audio/voice/kể-chuyện-ở-lớp.mp3",
    },
    {
      id: "pra_ke_tro_choi",
      label: "kể trò chơi với bạn",
      image: {
        kind: "emoji",
        ref: "🏃",
      },
      category: {
        type: "chuyện ở lớp",
        label: "Chuyện ở lớp",
      },
      contrast_group: "primary",
      value: 2,
      ordering: 2,
      audio_path: "/audio/voice/kể-trò-chơi-với-bạn.mp3",
    },
    {
      id: "pra_ke_bua_an",
      label: "kể bữa ăn trưa ngon",
      image: {
        kind: "emoji",
        ref: "🥣",
      },
      category: {
        type: "chuyện ở lớp",
        label: "Chuyện ở lớp",
      },
      contrast_group: "primary",
      value: 3,
      ordering: 3,
      audio_path: "/audio/voice/kể-bữa-ăn-trưa-ngon.mp3",
    },
    {
      id: "pra_ke_khen_thuong",
      label: "kể được khen thưởng",
      image: {
        kind: "emoji",
        ref: "⭐",
      },
      category: {
        type: "chuyện ở nhà",
        label: "Chuyện ở nhà",
      },
      contrast_group: "contrast",
      value: 4,
      ordering: 4,
      audio_path: "/audio/voice/kể-được-khen-thưởng.mp3",
    },
    {
      id: "pra_ke_di_choi",
      label: "kể chuyến đi dạo",
      image: {
        kind: "emoji",
        ref: "🌳",
      },
      category: {
        type: "chuyện ở nhà",
        label: "Chuyện ở nhà",
      },
      contrast_group: "contrast",
      value: 5,
      ordering: 5,
      audio_path: "/audio/voice/kể-chuyến-đi-dạo.mp3",
    },
    {
      id: "pra_ke_ve_tranh",
      label: "kể bức tranh bé vẽ",
      image: {
        kind: "emoji",
        ref: "🎨",
      },
      category: {
        type: "chuyện ở nhà",
        label: "Chuyện ở nhà",
      },
      contrast_group: "contrast",
      value: 6,
      ordering: 6,
      audio_path: "/audio/voice/kể-bức-tranh-bé-vẽ.mp3",
    },
  ],
  axes: {
    category: {
      values: ["chuyện ở lớp", "chuyện ở nhà"],
      ordered: true,
    },
  },
  relations: [
    {
      type: "contrast",
      source_id: "pra_ke_chuyen_truong",
      target_id: "pra_ke_khen_thuong",
      explanation: "Chuyện ở lớp học đối lập với chuyện kể ở nhà",
    },
    {
      type: "contrast",
      source_id: "pra_ke_tro_choi",
      target_id: "pra_ke_di_choi",
      explanation: "Trò chơi ở trường đối lập với chuyến đi chơi ở nhà",
    },
    {
      type: "contrast",
      source_id: "pra_ke_bua_an",
      target_id: "pra_ke_ve_tranh",
      explanation: "Bữa ăn ở lớp đối lập với tranh vẽ ở nhà",
    },
    {
      type: "pair",
      source_id: "pra_ke_chuyen_truong",
      target_id: "pra_ke_khen_thuong",
      explanation: "Cặp câu chuyện bé kể lại cho gia đình",
    },
    {
      type: "pair",
      source_id: "pra_ke_tro_choi",
      target_id: "pra_ke_di_choi",
      explanation: "Cặp hoạt động vui chơi bé kể lại",
    },
    {
      type: "pair",
      source_id: "pra_ke_bua_an",
      target_id: "pra_ke_ve_tranh",
      explanation: "Cặp hoạt động hàng ngày bé chia sẻ",
    },
  ],
  ladder: [
    {
      rung: 1,
      dimension: "range",
      description: "Làm quen cơ bản với Kể lại cho người vắng mặt",
    },
    {
      rung: 2,
      dimension: "range",
      description: "Nhận biết và chọn đúng Kể lại cho người vắng mặt",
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
      "Chúng mình cùng tìm hiểu về Kể lại cho người vắng mặt nhé",
  },
  ordering: [
    "pra_ke_chuyen_truong",
    "pra_ke_tro_choi",
    "pra_ke_bua_an",
    "pra_ke_khen_thuong",
    "pra_ke_di_choi",
    "pra_ke_ve_tranh",
  ],
};

export const C5_PRA_05_SEED: SkillSeed = {
  identity: C5_PRA_05_IDENTITY,
  dataset: C5_PRA_05_DATASET,
  levels: [
    {
      code: "GL-C5-PRA-PATT-0001",
      template: "GT-005",
      band: "4-5",
      difficulty: 3,
      theme: "home",
      rounds: 3,
    },
    {
      code: "GL-C5-PRA-PATT-0002",
      template: "GT-005",
      band: "4-5",
      difficulty: 4,
      theme: "animal",
      rounds: 3,
    },
    {
      code: "GL-C5-PRA-MEMO-0001",
      template: "GT-012",
      band: "4-5",
      difficulty: 3,
      theme: "art",
      rounds: 3,
    },
  ],
};
