import { describe, expect, it } from "vitest";
import {
  ageYearsToPreschoolBand,
  getMoetThemeById,
  getMoetThemeForWeek,
  getPublicMoetThemesForDuration,
  isPreschoolAgeBand,
  MOET_PRESCHOOL_THEMES,
  normalizeCurriculumRoadmapCode,
} from "#src/index";

describe("Preschool Themes & Curriculum Code Helpers", () => {
  it("exports 10 MOET preschool themes spanning weeks 1..36 continuously", () => {
    expect(MOET_PRESCHOOL_THEMES).toHaveLength(10);
    expect(MOET_PRESCHOOL_THEMES[0]?.week_start).toBe(1);
    expect(MOET_PRESCHOOL_THEMES[9]?.week_end).toBe(36);

    for (const theme of MOET_PRESCHOOL_THEMES) {
      expect(getMoetThemeById(theme.id)?.title_vi).toBe(theme.title_vi);
    }

    expect(getMoetThemeForWeek(1, 36).id).toBe("mam_non");
    expect(getMoetThemeForWeek(36, 36).id).toBe("tieu_hoc");
    expect(getMoetThemeForWeek(1, 12).id).toBe("mam_non");
    expect(getMoetThemeForWeek(12, 12).id).toBe("tieu_hoc");
  });

  it("maps public themes by duration and normalizes roadmap/curriculum codes", () => {
    expect(getPublicMoetThemesForDuration(36)).toHaveLength(10);
    const shortThemes = getPublicMoetThemesForDuration(12);
    expect(shortThemes).toHaveLength(6);
    expect(shortThemes[0]?.week_start).toBe(1);
    expect(shortThemes[5]?.week_end).toBe(12);

    expect(normalizeCurriculumRoadmapCode("RM-3-4-mam-01")).toEqual({
      roadmap_code: "RM-3-4-mam-01",
      curriculum_code: "CUR-RM-3-4-mam-01",
    });
    expect(normalizeCurriculumRoadmapCode("CUR-RM-5-6-la-year-01")).toEqual({
      roadmap_code: "RM-5-6-la-year-01",
      curriculum_code: "CUR-RM-5-6-la-year-01",
    });
  });

  it("validates preschool age bands and converts age years", () => {
    expect(isPreschoolAgeBand("3-4")).toBe(true);
    expect(isPreschoolAgeBand("4-5")).toBe(true);
    expect(isPreschoolAgeBand("5-6")).toBe(true);
    expect(isPreschoolAgeBand("2-3")).toBe(false);
    expect(ageYearsToPreschoolBand(3)).toBe("3-4");
    expect(ageYearsToPreschoolBand(4)).toBe("4-5");
    expect(ageYearsToPreschoolBand(5)).toBe("5-6");
    expect(ageYearsToPreschoolBand(null)).toBe("4-5");
  });
});
