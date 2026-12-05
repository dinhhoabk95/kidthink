import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { AGE_PROFILES } from "@mindkid/shared";
import { describe, expect, it } from "vitest";
import {
  type CoverageCell,
  type CoverageEntry,
  checkLessons,
  DOMAINS,
  evaluateCoverage,
  foundationCoverageEntries,
  lessonCoverageEntries,
} from "#src/index";
import {
  REAL_LESSONS_DIR,
  readJsonFiles,
  readLegacySkillCoverage,
} from "./helpers/source-scan";

/**
 * Cổng độ phủ domain × hồ sơ tuổi (task 2.3). Giai đoạn đầu là CẢNH BÁO: ô trống được
 * in ra nhưng không làm đỏ. Test ghim danh sách ô trống hiện có (bậc thang): đỏ khi một
 * ô trống mới xuất hiện, và cũng đỏ khi một ô đã được lấp mà danh sách chưa cập nhật.
 */

/** Ô trống hiện có sau khi gộp skill legacy + skill khung (task 6.1) + lesson mới. */
const KNOWN_EMPTY_CELLS: readonly CoverageCell[] = [
  { domain: "mathematics", profile: "toddler" },
  { domain: "language", profile: "toddler" },
  { domain: "discovery", profile: "toddler" },
];

function realEntries(): CoverageEntry[] {
  const lessons = checkLessons(readJsonFiles(REAL_LESSONS_DIR)).lessons;
  return [
    ...readLegacySkillCoverage(),
    ...foundationCoverageEntries(),
    ...lessonCoverageEntries(lessons),
  ];
}

describe("domain-coverage: quét nguồn thật", () => {
  const report = evaluateCoverage(realEntries());

  it("cảnh báo (không làm đỏ) và liệt kê đúng các ô trống hiện có", () => {
    for (const message of report.messages) {
      console.warn(`[domain-coverage] ${message}`);
    }
    expect(report.severity).toBe("warn");
    expect(report.failed).toBe(false);
    expect(report.emptyCells).toEqual(KNOWN_EMPTY_CELLS);
  });

  it("ma trận có đủ tám domain × bốn hồ sơ tuổi", () => {
    expect(DOMAINS).toHaveLength(8);
    expect(AGE_PROFILES).toHaveLength(4);
  });
});

describe("domain-coverage: ca âm", () => {
  const fixture = JSON.parse(
    readFileSync(
      repoPath(
        "packages",
        "taxonomy",
        "tests",
        "gates",
        "fixtures",
        "coverage",
        "only-cognition.json"
      ),
      "utf8"
    )
  ) as { entries: CoverageEntry[] };

  it("chỉ có cognition thì mọi ô của domain khác báo trống, nêu đúng cặp (physical, toddler)", () => {
    const report = evaluateCoverage(fixture.entries);
    expect(report.emptyCells).toContainEqual({
      domain: "physical",
      profile: "toddler",
    });
    expect(report.messages).toContain("ô trống độ phủ: (physical, toddler)");
    // cognition 3-6 tuổi không chạm toddler (tuổi 2)
    expect(report.emptyCells).toContainEqual({
      domain: "cognition",
      profile: "toddler",
    });
    expect(report.emptyCells).not.toContainEqual({
      domain: "cognition",
      profile: "pre-k",
    });
  });

  it("cảnh báo không làm đỏ, nhưng bật mức error thì làm đỏ", () => {
    expect(evaluateCoverage(fixture.entries, "warn").failed).toBe(false);
    expect(evaluateCoverage(fixture.entries, "error").failed).toBe(true);
  });
});
