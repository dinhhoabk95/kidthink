import { AGE_PROFILES, type AgeProfile } from "@mindkid/shared/age-bands";

/**
 * Dung sai chạm và kéo theo hồ sơ tuổi (`semantic-input`: Dung sai theo hồ sơ
 * tuổi) — không phải hằng số cố định trong mã.
 */
export interface TouchTolerance {
  /**
   * Ngón trôi tối đa (px CSS) mà vẫn là một lần chạm; vượt thì là bắt đầu
   * kéo. Tay bé nhỏ rung nhiều hơn nên hồ sơ nhỏ tuổi dung sai lớn hơn.
   */
  readonly slopCssPx: number;
}

/**
 * Ba hồ sơ có band legacy giữ đúng giá trị `dragSlopCssPx` cũ của bề mặt chơi
 * (28 / 20 / 14) để parity hành vi. `toddler` (2 tuổi) = 36 px là GIÁ TRỊ ĐỀ
 * XUẤT, CHƯA ĐO trên trẻ thật (ngoại suy tỉ lệ ~0,3 so với sàn chạm 120 px như
 * 28/96 của hồ sơ liền kề); cần người chốt sau khi có số đo.
 */
export const TOUCH_TOLERANCE_BY_AGE_PROFILE: Readonly<
  Record<AgeProfile, TouchTolerance>
> = {
  toddler: { slopCssPx: 36 },
  "young-preschool": { slopCssPx: 28 },
  "middle-preschool": { slopCssPx: 20 },
  "pre-k": { slopCssPx: 14 },
};

export function touchToleranceOfProfile(profile: AgeProfile): TouchTolerance {
  return TOUCH_TOLERANCE_BY_AGE_PROFILE[profile];
}

/**
 * Phiên nhiều người giữ dung sai của hồ sơ NHỎ TUỔI NHẤT (lớn nhất), cùng
 * nguyên tắc với sàn chạm.
 */
export function sessionTouchTolerance(
  profiles: readonly AgeProfile[]
): TouchTolerance {
  let best: TouchTolerance | undefined;
  let bestRank = Number.POSITIVE_INFINITY;
  for (const profile of profiles) {
    const rank = AGE_PROFILES.indexOf(profile);
    if (rank < bestRank) {
      best = TOUCH_TOLERANCE_BY_AGE_PROFILE[profile];
      bestRank = rank;
    }
  }
  if (!best) {
    throw new Error("Phiên cần ít nhất một hồ sơ tuổi.");
  }
  return best;
}
