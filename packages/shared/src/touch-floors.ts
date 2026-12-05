import type { AgeProfile } from "./age-bands.js";

/**
 * BR-A11-04 & BR-CFO-07: Single source of truth for touch floors across all 4 surfaces.
 * Sàn chạm tối thiểu (pixel) theo đối tượng và band tuổi.
 */
export const TOUCH_FLOORS = {
  kidToddler: 120,
  kidBand3_4: 96,
  kidPrimary: 76,
  kidMin: 64,
  adult: 44,
  studio: 40,
  absoluteMin: 24,
} as const;

export type TouchFloorRole = keyof typeof TOUCH_FLOORS;

/**
 * Sàn chạm mặc định theo hồ sơ tuổi (spec `age-profiles`): `toddler` lớn hơn
 * `young-preschool` (96px của band 3-4 cũ).
 */
export const TOUCH_FLOOR_BY_AGE_PROFILE: Readonly<Record<AgeProfile, number>> =
  {
    toddler: TOUCH_FLOORS.kidToddler,
    "young-preschool": TOUCH_FLOORS.kidBand3_4,
    "middle-preschool": TOUCH_FLOORS.kidPrimary,
    "pre-k": TOUCH_FLOORS.kidMin,
  };
