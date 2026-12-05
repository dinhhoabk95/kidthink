import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import {
  checkLessons,
  checkZoneCatalog,
  checkZoneCoverage,
  ZONES,
  type ZoneViolation,
} from "#src/index";
import { makeLesson } from "../product-map/helpers/lessons";
import { REAL_LESSONS_DIR, readJsonFiles } from "./helpers/source-scan";

/**
 * Cổng zone (task 1.1, spec `zone-catalog`): mỗi zone có studio và hoạt động cho từng hồ sơ
 * tuổi nó phục vụ. Quét nguồn thật `packages/content/src/lessons/**`. Corpus lesson hiện RỖNG
 * (nội dung nằm ngoài phạm vi change), nên mọi ô đều thiếu: danh sách dưới đây là bậc thang,
 * đỏ khi một ô được lấp mà danh sách chưa cập nhật.
 */

const KNOWN_ZONES_MISSING_STUDIO: readonly string[] = ZONES.map((z) => z.key);

const KNOWN_MISSING_ACTIVITY: readonly string[] = ZONES.flatMap((zone) =>
  zone.profiles.map((profile) => `${zone.key}:${profile}`)
);

function label(v: ZoneViolation): string {
  return v.profile ? `${v.zone}:${v.profile}` : v.zone;
}

describe("zone-coverage: quét nguồn thật", () => {
  const sources = readJsonFiles(REAL_LESSONS_DIR);
  const { lessons } = checkLessons(sources);
  const violations = checkZoneCoverage(lessons);

  it("catalog zone tự nhất quán", () => {
    expect(checkZoneCatalog()).toEqual([]);
  });

  it("mọi lesson trong corpus thuộc ít nhất một zone", () => {
    expect(violations.filter((v) => v.rule === "lesson-no-zone")).toEqual([]);
  });

  it("zone chưa có studio: ghim danh sách hiện có (bậc thang)", () => {
    expect(
      violations
        .filter((v) => v.rule === "zone-missing-studio")
        .map((v) => v.zone)
    ).toEqual(KNOWN_ZONES_MISSING_STUDIO);
  });

  it("zone chưa có activity/offscreen theo hồ sơ tuổi: ghim danh sách hiện có (bậc thang)", () => {
    expect(
      violations.filter((v) => v.rule === "zone-missing-activity").map(label)
    ).toEqual(KNOWN_MISSING_ACTIVITY);
  });
});

describe("zone-coverage: ca âm (fixture)", () => {
  const raw = JSON.parse(
    readFileSync(
      repoPath(
        "packages",
        "taxonomy",
        "tests",
        "gates",
        "fixtures",
        "zone-coverage",
        "music-hall-no-studio.json"
      ),
      "utf8"
    )
  ) as { lessons: object[] };
  const sources = raw.lessons.map((lesson, index) => ({
    source: `fixture-${index}`,
    raw: lesson,
  }));
  const { lessons, violations: contractViolations } = checkLessons(sources);
  const report = checkZoneCoverage(lessons);

  it("fixture là lesson hợp lệ", () => {
    expect(contractViolations).toEqual([]);
    expect(lessons).toHaveLength(1);
  });

  it("music-hall không có studio thì báo lỗi, nêu đúng zone", () => {
    const missing = report.filter(
      (v) => v.rule === "zone-missing-studio" && v.zone === "music-hall"
    );
    expect(missing).toHaveLength(1);
    expect(missing[0]?.detail).toContain("music-hall");
  });

  it("music-hall có activity phủ mọi hồ sơ tuổi thì KHÔNG báo thiếu activity", () => {
    expect(
      report.filter(
        (v) => v.rule === "zone-missing-activity" && v.zone === "music-hall"
      )
    ).toEqual([]);
  });

  it("thêm một studio vào music-hall thì hết lỗi studio của zone đó", () => {
    const withStudio = checkZoneCoverage([
      ...lessons,
      makeLesson({
        key: "arts.music.sing-along.free-jam",
        kind: "studio",
        skill: "arts.music.sing-along",
      }),
    ]);
    expect(
      withStudio.filter(
        (v) => v.rule === "zone-missing-studio" && v.zone === "music-hall"
      )
    ).toEqual([]);
  });
});
