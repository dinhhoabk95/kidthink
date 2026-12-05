/**
 * Type definitions for SkillDataset & Projections (Task #207).
 * Spec: `docs/specs/05-content/skill-dataset-model.md` §7.1 & §7.3
 *
 * Invariant: Strict TypeScript — NO `any`, NO `unknown`.
 */

/**
 * Tám lối biểu diễn lượng của kho `c1-quantity-rep` (Task #265 / BR-SVI-06..07),
 * xếp theo thang cụ thể → trừu tượng (CPA / Montessori).
 *
 * Union sống ở đây vì cả `@mindkid/content` (kho giá trị) lẫn
 * `@mindkid/game-engine` (primitive vẽ) đều đọc nó, và cả hai đã phụ thuộc
 * `@mindkid/shared`. Cấm — NEVER khai lại union này ở package khác: một bản sao
 * thứ hai sẽ trôi khỏi bản gốc mà không cổng nào bắt.
 *
 * `numeral` KHÔNG thuộc kho này — nó ở tầng abstract riêng (`c1-numeral.ts`).
 */
export type QuantityRepKind =
  | "discrete-object"
  | "finger"
  | "number-rod"
  | "rekenrek"
  | "ten-frame"
  | "dot-pattern"
  | "tally"
  | "number-line";

import type {
  SkillProgressionTier,
  ThinkingProcess,
} from "./taxonomy-types.js";

export type SkillDatasetSurface = "game" | "worksheet";

export interface SkillLearningObjective {
  readonly code: string;
  readonly behaviour: string;
  readonly observable_criteria: string;
  readonly position: number;
}

export interface SkillIdentity {
  readonly code: string;
  /**
   * Khóa slug phân cấp `domain.strand.skill` (spec `taxonomy-domains`), cộng thêm cạnh mã
   * legacy `code`. Bảng nguồn: `packages/taxonomy/src/domains/legacy-map.json`.
   */
  readonly taxonomy_key: string;
  readonly strand_code: string;
  readonly competency_code: string;
  readonly name: string;
  readonly age_min: number;
  readonly age_max: number;
  readonly difficulty: number;
  readonly thinking_processes: readonly ThinkingProcess[];
  readonly tier: SkillProgressionTier;
  readonly prerequisites: readonly string[];
  readonly learning_objectives?: readonly SkillLearningObjective[];
}

export type DatasetAsset =
  | { readonly kind: "emoji"; readonly ref: string }
  | { readonly kind: "image"; readonly path: string }
  | { readonly kind: "text"; readonly text: string };

export interface DatasetItem {
  readonly id: string;
  readonly label: string;
  /** Nhãn đọc tiếng Việt cho biểu diễn lượng — `BR-NRL-09`. Mặc định dùng `label` nếu không khai riêng. */
  readonly spokenLabel?: string;
  readonly glyph?: string;
  readonly image?: DatasetAsset;
  readonly value?: number;
  readonly ordering?: number;
  readonly category?: Readonly<Record<string, string>>;
  readonly audio_path?: string;
  readonly contrast_group?: string;
  readonly metadata?: Readonly<Record<string, string | number | boolean>>;
}

export type DatasetRelationType = "pair" | "contrast" | "sequence" | "subset";

export interface DatasetRelation {
  readonly type: DatasetRelationType;
  readonly source_id: string;
  readonly target_id: string;
  readonly explanation?: string;
  readonly metadata?: Readonly<Record<string, string | number | boolean>>;
}

export interface DifficultyRung {
  readonly rung: number;
  readonly dimension: string;
  readonly description: string;
  readonly representation?: QuantityRepKind | "numeral";
}

export interface SkillPhrasing {
  readonly prompt_template: string;
  readonly narration_template?: string;
}

export interface DatasetAxisObject {
  readonly values: readonly string[];
  readonly ordered?: boolean;
}

export type DatasetAxis = readonly string[] | DatasetAxisObject;

export interface SkillDataset {
  readonly skill_code: string;
  readonly concept_label: string;
  readonly surface: SkillDatasetSurface;
  readonly items: readonly DatasetItem[];
  readonly relations?: readonly DatasetRelation[];
  readonly ordering?: readonly string[];
  readonly axes?: Readonly<Record<string, DatasetAxis>>;
  readonly ladder: readonly DifficultyRung[];
  readonly phrasing: SkillPhrasing;
  readonly extends?: string;
}

import type { AgeBand } from "./age-bands.js";

export type ItemFacet =
  | "glyph"
  | "value"
  | "category"
  | "audio"
  | "contrast_group";

export type AgeBandString = AgeBand | "3-5" | "4-6";

export interface ProjectOptions {
  readonly band: AgeBandString;
  readonly difficulty: number;
  readonly theme: string;
  readonly seed: number;
  readonly round_index?: number;
  /** Mã các kỹ năng chơi mà một level dạy thực sự dạy — `BR-CTM-04`. */
  readonly teaches?: readonly string[];
  /** Thứ tự tiết trong một chủ đề nhiều tiết — `BR-CIM-20`. */
  readonly sequence_no?: number;
  /** Biểu diễn lượng của bậc thang hiện tại — Task #268 / BR-NRL-01. */
  readonly representation?: QuantityRepKind | "numeral";
}

export interface ProjectionRequires {
  readonly min_items: number;
  readonly max_items: number;
  readonly needs?: readonly ItemFacet[];
}

export interface ProjectedPack<
  TPack extends object = Record<
    string,
    string | number | boolean | object | null
  >,
  TParams extends object = Record<
    string,
    string | number | boolean | object | null
  >,
> {
  readonly content_pack: TPack;
  readonly difficulty_params: TParams;
}

export interface Projection<
  TCode extends string = string,
  TPack extends object = Record<
    string,
    string | number | boolean | object | null
  >,
  TParams extends object = Record<
    string,
    string | number | boolean | object | null
  >,
> {
  readonly template: TCode;
  readonly requires: ProjectionRequires;
  project(
    dataset: SkillDataset,
    opts: ProjectOptions
  ): ProjectedPack<TPack, TParams>;
}

export interface SkillLevelPlan {
  readonly code?: string;
  readonly template: string;
  readonly band: AgeBandString;
  readonly difficulty: number;
  readonly theme: string;
  readonly rounds?: number;
  readonly montessori_ref?: string;
  readonly skill_codes?: readonly string[];
  /**
   * Giữ nguyên nấc truy cập khi `difficulty` bị hạ vì canvas thấp không chứa nổi
   * số vật của mức cũ (sàn chạm, `BR-PSZ-04`). Nấc mặc định suy từ `difficulty`;
   * hạ độ khó vì kích thước màn không làm bài rẻ đi.
   */
  readonly access_tier?: "free" | "login" | "standard" | "premium";
  /**
   * Dataset riêng của level này, thay cho dataset của kỹ năng sở hữu.
   *
   * Dùng cho level dạy (`kind = 'teach'`): một bài làm quen dạy trọn một **chủ đề**
   * — số 0–10, bảy hình phẳng, tám màu — chứ không dạy dataset của một kỹ năng lẻ.
   * Chủ đề không có hàng `skills` riêng (`BR-CTM-01`), nên nó sống ở đây.
   *
   * Cấm — NEVER dùng cho level chấm: level chấm phải đo đúng dataset của kỹ năng
   * nó gắn vào, nếu không báo cáo tiến bộ mất neo.
   */
  readonly dataset?: SkillDataset;
  /** Thứ tự tiết trong một chủ đề nhiều tiết — `BR-CIM-20`. Chỉ dùng cho level dạy. */
  readonly sequence_no?: number;
}

export interface SkillSeed {
  readonly identity?: SkillIdentity;
  readonly dataset: SkillDataset;
  readonly levels: readonly SkillLevelPlan[];
}
