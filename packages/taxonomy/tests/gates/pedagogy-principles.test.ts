import { describe, expect, it } from "vitest";
import {
  checkLessons,
  folkCultureCoverage,
  type PedagogyRule,
  type PedagogyViolation,
} from "#src/index";
import {
  LESSON_FIXTURES_DIR,
  REAL_LESSONS_DIR,
  readJsonFiles,
} from "./helpers/source-scan";

/**
 * Cổng `pedagogy-principles` (task 5.2): playfulness đủ năm đặc tính, camera có kênh
 * thay thế, hợp đồng lesson hợp lệ; độ phủ `folk-culture` ở dạng cảnh báo.
 * Quét nguồn thật: `packages/content/src/lessons/**\/*.json`. Ca âm: fixture trong
 * `packages/shared/tests/fixtures/lessons/` (không viết mẫu vi phạm trong file test).
 */

/** Domain còn thiếu lesson `folk-culture` (bậc thang): đổi khi corpus lesson có nội dung. */
const KNOWN_FOLK_CULTURE_MISSING = [
  "language",
  "arts",
  "physical",
  "discovery",
] as const;

function violationsFor(name: string, rule: PedagogyRule): PedagogyViolation[] {
  const sources = readJsonFiles(LESSON_FIXTURES_DIR).filter((s) =>
    s.source.endsWith(name)
  );
  expect(sources).toHaveLength(1);
  return checkLessons(sources).violations.filter((v) => v.rule === rule);
}

describe("pedagogy-principles: quét nguồn thật", () => {
  const sources = readJsonFiles(REAL_LESSONS_DIR);
  const { lessons, violations } = checkLessons(sources);

  it("mọi lesson trong corpus đạt hợp đồng và nguyên tắc sư phạm", () => {
    expect(violations).toEqual([]);
  });

  it("độ phủ folk-culture: cảnh báo, không làm đỏ, ghim ô thiếu hiện có", () => {
    const report = folkCultureCoverage(lessons);
    for (const message of report.messages) {
      console.warn(`[pedagogy-principles] ${message}`);
    }
    expect(report.missingDomains).toEqual([...KNOWN_FOLK_CULTURE_MISSING]);
  });
});

describe("pedagogy-principles: ca dương", () => {
  it("ba lesson mẫu hợp lệ không có vi phạm", () => {
    const good = readJsonFiles(LESSON_FIXTURES_DIR).filter((s) =>
      s.source.includes("good-")
    );
    expect(good).toHaveLength(3);
    expect(checkLessons(good).violations).toEqual([]);
  });
});

describe("pedagogy-principles: ca âm (fixture)", () => {
  it("lesson thiếu đặc tính `iterative` bị báo, nêu tên lesson và đặc tính thiếu", () => {
    const found = violationsFor("bad-missing-iterative.json", "playfulness");
    expect(found).toHaveLength(1);
    expect(found[0]?.lesson).toBe(
      "life-skills.practical-life.tidy-up-toys.basket-race"
    );
    expect(found[0]?.detail).toContain("iterative");
  });

  it("lesson dùng camera không có kênh thay thế bị báo", () => {
    expect(
      violationsFor("bad-camera-no-alternative.json", "camera-alternative")
    ).toHaveLength(1);
  });

  it("tag learning-approaches ngoài danh sách (`speed`) bị báo", () => {
    expect(
      violationsFor("bad-approach-speed.json", "learning-approach").length
    ).toBeGreaterThan(0);
  });

  it("kiểu lesson `quiz`, thiếu số người chơi, studio có điểm số đều bị báo", () => {
    expect(
      violationsFor("bad-kind-quiz.json", "contract").length
    ).toBeGreaterThan(0);
    expect(
      violationsFor("bad-missing-players.json", "contract").length
    ).toBeGreaterThan(0);
    expect(
      violationsFor("bad-studio-score.json", "contract").length
    ).toBeGreaterThan(0);
  });

  it("khóa lesson không nằm dưới skill nào trong skill_keys bị báo", () => {
    const found = violationsFor("bad-key-not-under-skill.json", "taxonomy-key");
    expect(found).toHaveLength(1);
    expect(found[0]?.detail).toContain("arts.music.sing-along");
  });

  it("primitive chưa đăng ký bị báo khi có sổ đăng ký", () => {
    const sources = readJsonFiles(LESSON_FIXTURES_DIR).filter((s) =>
      s.source.endsWith("good-activity.json")
    );
    const result = checkLessons(sources, {
      registeredPrimitives: new Set(["tap-select"]),
    });
    expect(result.violations.map((v) => v.rule)).toEqual(["primitive"]);
  });

  it("thiếu lesson folk-culture ở domain bị báo; có lesson gắn thẻ thì domain đó hết thiếu", () => {
    const base = readJsonFiles(LESSON_FIXTURES_DIR).filter((s) =>
      s.source.endsWith("good-studio.json")
    );
    const lessons = checkLessons(base).lessons;
    expect(folkCultureCoverage(lessons).missingDomains).toContain("arts");
    const tagged = lessons.map((l) => ({ ...l, tags: ["folk-culture"] }));
    expect(folkCultureCoverage(tagged).missingDomains).not.toContain("arts");
  });
});
