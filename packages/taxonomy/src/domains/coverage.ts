import {
  AGE_PROFILE_YEARS,
  AGE_PROFILES,
  type AgeProfile,
} from "@mindkid/shared/client";
import { DOMAINS, type Domain, parseTaxonomyKey } from "./keys.js";

/**
 * Độ phủ domain × hồ sơ tuổi (spec `taxonomy-domains`, requirement "Độ phủ domain theo
 * hồ sơ tuổi"). Giai đoạn đầu cổng ở dạng CẢNH BÁO: ô trống được báo nhưng không làm đỏ;
 * chuyển `COVERAGE_SEVERITY` sang `"error"` trước khi phát hành.
 */

export type CoverageSeverity = "warn" | "error";

/** Đổi sang "error" khi phát hành (design.md, mục Risks). */
export const COVERAGE_SEVERITY: CoverageSeverity = "warn";

/** Một đơn vị nội dung đóng góp độ phủ: skill hoặc lesson, với khoảng tuổi đề xuất (năm). */
export interface CoverageEntry {
  /** Khóa skill (`domain.strand.skill`) hoặc khóa lesson (4 cấp). */
  readonly key: string;
  readonly ageMin: number;
  readonly ageMax: number;
}

export interface CoverageCell {
  readonly domain: Domain;
  readonly profile: AgeProfile;
}

export type CoverageMatrix = Record<Domain, Record<AgeProfile, number>>;

/** Hồ sơ tuổi mà khoảng [ageMin, ageMax] chạm tới. */
export function profilesTouched(ageMin: number, ageMax: number): AgeProfile[] {
  return AGE_PROFILES.filter((profile) =>
    AGE_PROFILE_YEARS[profile].some((year) => year >= ageMin && year <= ageMax)
  );
}

function emptyRow(): Record<AgeProfile, number> {
  return {
    toddler: 0,
    "young-preschool": 0,
    "middle-preschool": 0,
    "pre-k": 0,
  };
}

function emptyMatrix(): CoverageMatrix {
  return {
    physical: emptyRow(),
    cognition: emptyRow(),
    mathematics: emptyRow(),
    language: emptyRow(),
    arts: emptyRow(),
    discovery: emptyRow(),
    "social-emotional": emptyRow(),
    "life-skills": emptyRow(),
  };
}

/** Đếm số đơn vị nội dung ở mỗi ô; khóa không hợp lệ bị bỏ qua (cổng khóa đã bắt riêng). */
export function buildCoverageMatrix(
  entries: readonly CoverageEntry[]
): CoverageMatrix {
  const matrix = emptyMatrix();
  for (const entry of entries) {
    const first = entry.key.split(".")[0] ?? "";
    const parsed = parseTaxonomyKey(first);
    if (!parsed.ok) {
      continue;
    }
    for (const profile of profilesTouched(entry.ageMin, entry.ageMax)) {
      matrix[parsed.domain][profile] += 1;
    }
  }
  return matrix;
}

export function findEmptyCells(matrix: CoverageMatrix): CoverageCell[] {
  const cells: CoverageCell[] = [];
  for (const domain of DOMAINS) {
    for (const profile of AGE_PROFILES) {
      if (matrix[domain][profile] === 0) {
        cells.push({ domain, profile });
      }
    }
  }
  return cells;
}

export interface CoverageReport {
  readonly emptyCells: readonly CoverageCell[];
  readonly severity: CoverageSeverity;
  /** Chỉ `true` khi `severity === "error"` và còn ô trống; ở "warn" luôn `false`. */
  readonly failed: boolean;
  /** Dòng cảnh báo tiếng Việt cho từng ô trống, ví dụ "(physical, toddler)". */
  readonly messages: readonly string[];
}

export function evaluateCoverage(
  entries: readonly CoverageEntry[],
  severity: CoverageSeverity = COVERAGE_SEVERITY
): CoverageReport {
  const emptyCells = findEmptyCells(buildCoverageMatrix(entries));
  return {
    emptyCells,
    severity,
    failed: severity === "error" && emptyCells.length > 0,
    messages: emptyCells.map(
      (c) => `ô trống độ phủ: (${c.domain}, ${c.profile})`
    ),
  };
}
