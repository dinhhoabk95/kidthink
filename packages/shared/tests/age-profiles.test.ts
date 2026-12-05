import { describe, expect, it } from "vitest";
import {
  AGE_PROFILE_DEFAULTS,
  AGE_PROFILE_TO_LEGACY_BAND,
  AGE_PROFILES,
  ageProfileFromAge,
  deriveAgeBand,
  deriveAgeProfile,
  isValidChildAge,
  LEGACY_BAND_TO_AGE_PROFILE,
  TOUCH_FLOOR_BY_AGE_PROFILE,
  TOUCH_FLOORS,
} from "#src/index";

describe("age-profiles: suy hồ sơ từ birth_year (BR-CPC-08)", () => {
  const currentYear = 2026;

  it.each([
    [2, "toddler"],
    [3, "young-preschool"],
    [4, "middle-preschool"],
    [5, "pre-k"],
    [6, "pre-k"],
  ] as const)("tuổi %i -> %s", (age, profile) => {
    expect(deriveAgeProfile(currentYear - age, currentYear)).toBe(profile);
    expect(ageProfileFromAge(age)).toBe(profile);
    expect(isValidChildAge(age)).toBe(true);
  });

  it.each([1, 7, 0, 10])("từ chối tuổi %i (ngoài 2-6)", (age) => {
    expect(deriveAgeProfile(currentYear - age, currentYear)).toBeNull();
    expect(isValidChildAge(age)).toBe(false);
  });

  it("từ chối tuổi không nguyên", () => {
    expect(ageProfileFromAge(2.5)).toBeNull();
  });

  it("bảng ánh xạ legacy nhất quán với deriveAgeBand cho tuổi 3-6", () => {
    for (const age of [3, 4, 5, 6]) {
      const profile = ageProfileFromAge(age);
      expect(profile).not.toBeNull();
      if (profile) {
        expect(AGE_PROFILE_TO_LEGACY_BAND[profile]).toBe(
          deriveAgeBand(currentYear - age, currentYear)
        );
      }
    }
  });

  it("band legacy ánh xạ ngược về đúng một hồ sơ", () => {
    expect(LEGACY_BAND_TO_AGE_PROFILE["3-4"]).toBe("young-preschool");
    expect(LEGACY_BAND_TO_AGE_PROFILE["5-6"]).toBe("pre-k");
  });
});

describe("age-profiles: mặc định theo hồ sơ", () => {
  it("vùng chạm toddler lớn hơn band 3-4 (96px)", () => {
    expect(TOUCH_FLOORS.kidToddler).toBeGreaterThan(TOUCH_FLOORS.kidBand3_4);
    expect(TOUCH_FLOOR_BY_AGE_PROFILE.toddler).toBeGreaterThan(
      TOUCH_FLOOR_BY_AGE_PROFILE["young-preschool"]
    );
  });

  it("toddler tối đa ba lựa chọn mỗi màn, đọc đề bằng giọng", () => {
    expect(
      AGE_PROFILE_DEFAULTS.toddler.maxChoicesPerScreen
    ).toBeLessThanOrEqual(3);
    expect(AGE_PROFILE_DEFAULTS.toddler.voiceReading).toBe("full");
  });

  it("mọi hồ sơ có đủ mặc định", () => {
    for (const profile of AGE_PROFILES) {
      const d = AGE_PROFILE_DEFAULTS[profile];
      expect(d.touchFloorPx).toBeGreaterThan(0);
      expect(d.sessionMinutes).toBeGreaterThan(0);
      expect(d.maxChoicesPerScreen).toBeGreaterThan(0);
    }
  });
});
