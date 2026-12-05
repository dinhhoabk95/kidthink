import { SKILL_DATASETS } from "@mindkid/content";
import { describe, expect, it } from "vitest";
import {
  checkToneCoverage,
  TONE_STRAND_CODE,
  toneOfSyllable,
  toneStrandIsPhonological,
  VIETNAMESE_TONES,
} from "#src/gates/tone-coverage";
import {
  FULL_SIX_TONES_FIXTURE,
  MISSING_NANG_NGA_FIXTURE,
  TONE_OUTSIDE_STRAND_FIXTURE,
} from "./fixtures/tone-coverage-fixtures";

/** `input-voice-pronunciation` — sáu thanh điệu trong `language.phonological-awareness`. */
describe("Cổng tone-coverage", () => {
  it("nguồn thật: strand C5.TON phủ đủ sáu thanh", () => {
    const report = checkToneCoverage(SKILL_DATASETS);
    expect(report.issues).toEqual([]);
    expect(report.covered).toEqual([...VIETNAMESE_TONES]);
  });

  it("thật sự quét được: strand có kỹ năng và thuộc phonological-awareness", () => {
    const toneSkills = Object.keys(SKILL_DATASETS).filter((code) =>
      code.startsWith(`${TONE_STRAND_CODE}.`)
    );
    expect(toneSkills.length).toBeGreaterThanOrEqual(6);
    expect(toneStrandIsPhonological()).toBe(true);
  });

  it("nhận đúng thanh từ dấu Unicode", () => {
    expect(toneOfSyllable("ba")).toBe("ngang");
    expect(toneOfSyllable("bà")).toBe("huyen");
    expect(toneOfSyllable("bá")).toBe("sac");
    expect(toneOfSyllable("bả")).toBe("hoi");
    expect(toneOfSyllable("bã")).toBe("nga");
    expect(toneOfSyllable("bạ")).toBe("nang");
    // Dấu mũ/móc/trăng không phải dấu thanh; dấu thanh đi kèm vẫn được nhận.
    expect(toneOfSyllable("ê")).toBe("ngang");
    expect(toneOfSyllable("ế")).toBe("sac");
    expect(toneOfSyllable("ữ")).toBe("nga");
    expect(toneOfSyllable("ặ")).toBe("nang");
    expect(toneOfSyllable("2")).toBeNull();
  });

  it("ca âm: thiếu thanh nặng và ngã làm cổng đỏ, nêu tên thanh thiếu", () => {
    const report = checkToneCoverage(MISSING_NANG_NGA_FIXTURE);
    expect(report.missing).toEqual(["nga", "nang"]);
    expect(report.issues.map((issue) => issue.code)).toEqual([
      "TONE_NOT_COVERED",
      "TONE_NOT_COVERED",
    ]);
    expect(report.issues[0]?.message).toContain("nga");
  });

  it("ca âm: thanh ngoài strand C5.TON không được tính", () => {
    expect(checkToneCoverage(TONE_OUTSIDE_STRAND_FIXTURE).missing).toEqual([
      ...VIETNAMESE_TONES,
    ]);
  });

  it("ca dương: fixture đủ sáu thanh sạch", () => {
    expect(checkToneCoverage(FULL_SIX_TONES_FIXTURE).issues).toEqual([]);
  });
});
