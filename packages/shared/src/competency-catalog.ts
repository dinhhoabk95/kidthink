/**
 * Bảng nhãn sáu năng lực — **nguồn duy nhất** cho mọi bề mặt.
 *
 * `name` và `description` chép nguyên văn `docs/taxonomy/index.md` (tầng L1 của
 * cây taxonomy). `@mindkid/taxonomy` dẫn xuất `COMPETENCIES` từ đây và seeder
 * gieo xuống bảng `competencies`, nên mã, DB và giao diện không thể lệch nhau.
 *
 * Đặt ở `shared` chứ không ở `taxonomy` vì `taxonomy` đã phụ thuộc `shared`:
 * đi ngược chiều là chu trình, và `no-circular` của dependency-cruiser sẽ đỏ.
 * Module này Cấm — NEVER import gì ngoài type, để `@mindkid/shared/client`
 * mang được nó xuống trình duyệt.
 *
 * Trước task 165 có **bốn** bảng viết tay (public-seo, footer, danh mục game,
 * sảnh chơi) mang taxonomy toán v1 đã bỏ; hai trong bốn bảng còn lệch cả v1.
 */

import type { CompetencyCode } from "./ids.js";
import type { CompetencyTier } from "./taxonomy-types.js";

export interface CompetencyCatalogEntry {
  readonly code: CompetencyCode;
  /**
   * Khóa domain mới (hoặc `cognition.executive-function` cho C6) theo legacy-map.json;
   * C1 và C2 cùng về `mathematics`.
   */
  readonly taxonomy_key: string;
  /** Tên tiếng Việt — nguyên văn `docs/taxonomy/index.md`. */
  readonly name: string;
  /** Tên tiếng Anh — nguyên văn `docs/taxonomy/index.md`. */
  readonly description: string;
  /** Biểu tượng cho thẻ năng lực trên bề mặt công khai. */
  readonly emoji: string;
  /**
   * Một câu cho người lớn chưa biết gì.
   *
   * Tả **hoạt động** của trẻ, Cấm — NEVER hứa kết quả học tập (`BR-LND-06`).
   */
  readonly tagline: string;
  /**
   * Bốn tới sáu chữ cho bề mặt của trẻ (sảnh chơi).
   *
   * `tagline` viết cho người lớn và dài quá một thẻ mà trẻ 3 tuổi nhìn lướt.
   */
  readonly short: string;
}

export const COMPETENCY_CATALOG: readonly CompetencyCatalogEntry[] = [
  {
    code: "C1" as CompetencyCode,
    taxonomy_key: "mathematics",
    name: "Tư duy toán học",
    description: "Mathematical Thinking",
    emoji: "🔢",
    tagline:
      "Đếm, so sánh lượng, tách gộp và làm quen phép tính trong phạm vi 10.",
    short: "Đếm, so sánh và tách gộp",
  },
  {
    code: "C2" as CompetencyCode,
    taxonomy_key: "mathematics",
    name: "Tư duy không gian",
    description: "Spatial Thinking",
    emoji: "📐",
    tagline: "Nhận biết hình khối, phương hướng, lộ trình và phép xoay hình.",
    short: "Hình khối, phương hướng, vị trí",
  },
  {
    code: "C3" as CompetencyCode,
    taxonomy_key: "cognition",
    name: "Tư duy logic",
    description: "Logical Thinking",
    emoji: "🧩",
    tagline: "Phân loại, sắp thứ tự, tìm quy luật và suy luận loại trừ.",
    short: "Tìm quy luật và suy luận",
  },
  {
    code: "C4" as CompetencyCode,
    taxonomy_key: "discovery",
    name: "Tư duy khám phá",
    description: "Discovery Thinking",
    emoji: "🔍",
    tagline:
      "Bé quan sát, thử nghiệm, hỏi vì sao và tìm hiểu thế giới quanh mình.",
    short: "Quan sát và khám phá",
  },
  {
    code: "C5" as CompetencyCode,
    taxonomy_key: "language",
    name: "Tư duy ngôn ngữ",
    description: "Language Thinking",
    emoji: "💬",
    tagline: "Bé nghe hiểu, kể chuyện, nhận mặt chữ và làm quen với đọc, viết.",
    short: "Kể chuyện và làm quen chữ",
  },
  {
    code: "C6" as CompetencyCode,
    taxonomy_key: "cognition.executive-function",
    name: "Tư duy điều hành",
    description: "Executive Function",
    emoji: "🎯",
    tagline: "Bé nhớ luật chơi, làm hết việc, kìm phản xạ vội và tự sửa lỗi.",
    short: "Tập trung và kiên trì",
  },
] as const;

/** Dạng tầng L1 cho `@mindkid/taxonomy` và seeder — bỏ phần trình bày. */
export const COMPETENCY_TIERS: readonly CompetencyTier[] =
  COMPETENCY_CATALOG.map((entry) => ({
    code: entry.code,
    description: entry.description,
    name: entry.name,
  }));

/** Tra một mục theo mã. `undefined` nếu mã không thuộc C1–C6. */
export function findCompetency(
  code: string
): CompetencyCatalogEntry | undefined {
  return COMPETENCY_CATALOG.find((entry) => entry.code === code);
}
