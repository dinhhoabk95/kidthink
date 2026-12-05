/**
 * Canonical Age Bands across the entire workspace (Hạng B - BR-CFO-06).
 * Single Source of Truth for 3-6 preschool age bands.
 *
 * LEGACY: `AgeBand` ('3-4' | '4-5' | '5-6') được giữ nguyên vì engine, nội dung và
 * gate hiện hành còn dùng. Khung mới là `AgeProfile` (change `pedagogy-taxonomy`,
 * spec `age-profiles`) ở cuối file; hai bên nối nhau qua bảng ánh xạ.
 */
export const AGE_BANDS = ["3-4", "4-5", "5-6"] as const;

export type AgeBand = (typeof AGE_BANDS)[number];

export function isAgeBand(value: string): value is AgeBand {
  return (AGE_BANDS as readonly string[]).includes(value);
}

// ─── Hồ sơ tuổi 2-6 (spec `age-profiles`) ────────────────────────────

/** Bốn hồ sơ tuổi: chỉ là đề xuất, không khóa nội dung. */
export const AGE_PROFILES = [
  "toddler",
  "young-preschool",
  "middle-preschool",
  "pre-k",
] as const;

export type AgeProfile = (typeof AGE_PROFILES)[number];

export function isAgeProfile(value: string): value is AgeProfile {
  return (AGE_PROFILES as readonly string[]).includes(value);
}

/** Tuổi tính theo năm hợp lệ của hồ sơ bé (BR-CPC-10): 2 đến 6. */
export const CHILD_AGE_MIN = 2;
export const CHILD_AGE_MAX = 6;

export function isValidChildAge(age: number): boolean {
  return Number.isInteger(age) && age >= CHILD_AGE_MIN && age <= CHILD_AGE_MAX;
}

/** Tuổi (số nguyên theo năm) bao phủ bởi mỗi hồ sơ. */
export const AGE_PROFILE_YEARS: Readonly<
  Record<AgeProfile, readonly number[]>
> = {
  toddler: [2],
  "young-preschool": [3],
  "middle-preschool": [4],
  "pre-k": [5, 6],
};

/**
 * Suy hồ sơ tuổi từ tuổi tính theo năm. Trả `null` khi ngoài 2-6 để lớp gọi
 * tự chọn lỗi xác thực (422); KHÔNG im lặng cắt về hồ sơ gần nhất.
 */
export function ageProfileFromAge(age: number): AgeProfile | null {
  if (!isValidChildAge(age)) {
    return null;
  }
  if (age === 2) {
    return "toddler";
  }
  if (age === 3) {
    return "young-preschool";
  }
  if (age === 4) {
    return "middle-preschool";
  }
  return "pre-k";
}

/** BR-CPC-08: hồ sơ tuổi suy tự động từ `birth_year`; `null` nếu tuổi ngoài 2-6. */
export function deriveAgeProfile(
  birthYear: number,
  currentYear: number = new Date().getFullYear()
): AgeProfile | null {
  return ageProfileFromAge(currentYear - birthYear);
}

/** Bảng ánh xạ hồ sơ mới sang band legacy (toddler dùng chung band thấp nhất). */
export const AGE_PROFILE_TO_LEGACY_BAND: Readonly<Record<AgeProfile, AgeBand>> =
  {
    toddler: "3-4",
    "young-preschool": "3-4",
    "middle-preschool": "4-5",
    "pre-k": "5-6",
  };

/** Ngược lại: band legacy sang hồ sơ mới tương ứng. */
export const LEGACY_BAND_TO_AGE_PROFILE: Readonly<Record<AgeBand, AgeProfile>> =
  {
    "3-4": "young-preschool",
    "4-5": "middle-preschool",
    "5-6": "pre-k",
  };
