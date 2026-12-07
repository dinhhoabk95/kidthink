import { RM_3_4_MAM_01 } from "./rm-3-4-mam-01.js";
import { RM_3_4_MAM_02 } from "./rm-3-4-mam-02.js";
import { RM_3_4_MAM_YEAR_01 } from "./rm-3-4-mam-year-01.js";
import { RM_3_4_TOAN_DIEN_NGON_NGU_KHAM_PHA_01 } from "./rm-3-4-toan-dien-ngon-ngu-kham-pha-01.js";
import { RM_3_4_TOAN_DIEN_TOAN_LOGIC_01 } from "./rm-3-4-toan-dien-toan-logic-01.js";
import { RM_3_4_TOAN_DIEN_YEAR_01 } from "./rm-3-4-toan-dien-year-01.js";
import { RM_4_5_CHI_01 } from "./rm-4-5-chi-01.js";
import { RM_4_5_CHI_02 } from "./rm-4-5-chi-02.js";
import { RM_4_5_CHI_YEAR_01 } from "./rm-4-5-chi-year-01.js";
import { RM_4_5_TOAN_DIEN_NGON_NGU_KHAM_PHA_01 } from "./rm-4-5-toan-dien-ngon-ngu-kham-pha-01.js";
import { RM_4_5_TOAN_DIEN_TOAN_LOGIC_01 } from "./rm-4-5-toan-dien-toan-logic-01.js";
import { RM_4_5_TOAN_DIEN_YEAR_01 } from "./rm-4-5-toan-dien-year-01.js";
import { RM_5_6_LA_01 } from "./rm-5-6-la-01.js";
import { RM_5_6_LA_02 } from "./rm-5-6-la-02.js";
import { RM_5_6_LA_YEAR_01 } from "./rm-5-6-la-year-01.js";
import { RM_5_6_TOAN_DIEN_NGON_NGU_KHAM_PHA_01 } from "./rm-5-6-toan-dien-ngon-ngu-kham-pha-01.js";
import { RM_5_6_TOAN_DIEN_TOAN_LOGIC_01 } from "./rm-5-6-toan-dien-toan-logic-01.js";
import { RM_5_6_TOAN_DIEN_YEAR_01 } from "./rm-5-6-toan-dien-year-01.js";
import type { RoadmapSeed } from "./types.js";

export { RM_3_4_MAM_01 } from "./rm-3-4-mam-01.js";
export { RM_3_4_MAM_02 } from "./rm-3-4-mam-02.js";
export { RM_3_4_MAM_YEAR_01 } from "./rm-3-4-mam-year-01.js";
export { RM_3_4_TOAN_DIEN_NGON_NGU_KHAM_PHA_01 } from "./rm-3-4-toan-dien-ngon-ngu-kham-pha-01.js";
export { RM_3_4_TOAN_DIEN_TOAN_LOGIC_01 } from "./rm-3-4-toan-dien-toan-logic-01.js";
export { RM_3_4_TOAN_DIEN_YEAR_01 } from "./rm-3-4-toan-dien-year-01.js";
export { RM_4_5_CHI_01 } from "./rm-4-5-chi-01.js";
export { RM_4_5_CHI_02 } from "./rm-4-5-chi-02.js";
export { RM_4_5_CHI_YEAR_01 } from "./rm-4-5-chi-year-01.js";
export { RM_4_5_TOAN_DIEN_NGON_NGU_KHAM_PHA_01 } from "./rm-4-5-toan-dien-ngon-ngu-kham-pha-01.js";
export { RM_4_5_TOAN_DIEN_TOAN_LOGIC_01 } from "./rm-4-5-toan-dien-toan-logic-01.js";
export { RM_4_5_TOAN_DIEN_YEAR_01 } from "./rm-4-5-toan-dien-year-01.js";
export { RM_5_6_LA_01 } from "./rm-5-6-la-01.js";
export { RM_5_6_LA_02 } from "./rm-5-6-la-02.js";
export { RM_5_6_LA_YEAR_01 } from "./rm-5-6-la-year-01.js";
export { RM_5_6_TOAN_DIEN_NGON_NGU_KHAM_PHA_01 } from "./rm-5-6-toan-dien-ngon-ngu-kham-pha-01.js";
export { RM_5_6_TOAN_DIEN_TOAN_LOGIC_01 } from "./rm-5-6-toan-dien-toan-logic-01.js";
export { RM_5_6_TOAN_DIEN_YEAR_01 } from "./rm-5-6-toan-dien-year-01.js";
export type * from "./types.js";

export const COMPREHENSIVE_ROADMAPS: readonly RoadmapSeed[] = [
  RM_3_4_TOAN_DIEN_NGON_NGU_KHAM_PHA_01,
  RM_4_5_TOAN_DIEN_NGON_NGU_KHAM_PHA_01,
  RM_5_6_TOAN_DIEN_NGON_NGU_KHAM_PHA_01,
  RM_3_4_TOAN_DIEN_TOAN_LOGIC_01,
  RM_4_5_TOAN_DIEN_TOAN_LOGIC_01,
  RM_5_6_TOAN_DIEN_TOAN_LOGIC_01,
  RM_3_4_TOAN_DIEN_YEAR_01,
  RM_4_5_TOAN_DIEN_YEAR_01,
  RM_5_6_TOAN_DIEN_YEAR_01,
];

export const ALL_ROADMAPS: readonly RoadmapSeed[] = [
  RM_3_4_MAM_01,
  RM_3_4_MAM_02,
  RM_4_5_CHI_01,
  RM_4_5_CHI_02,
  RM_5_6_LA_01,
  RM_5_6_LA_02,
  RM_3_4_MAM_YEAR_01,
  RM_4_5_CHI_YEAR_01,
  RM_5_6_LA_YEAR_01,
  ...COMPREHENSIVE_ROADMAPS,
];
