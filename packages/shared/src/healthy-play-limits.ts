import type { AgeProfile } from "./age-bands.js";
import { AGE_PROFILE_DEFAULTS } from "./age-profile-defaults.js";

/**
 * Healthy Play Limits — Package caps and play budget calculations.
 * Implements BR-HPL-01..08 & spec HEALTHY-PLAY-LIMITS.
 */

export interface PackagePlayCapConfig {
  maxCapMinutes: number;
  defaultCapMinutes: number;
}

export const PACKAGE_PLAY_CAPS: Record<
  "guest" | "login" | "standard" | "premium",
  PackagePlayCapConfig
> = {
  guest: {
    maxCapMinutes: 99_999, // Uncounted for guest (spec §7.1)
    defaultCapMinutes: 99_999,
  },
  login: {
    maxCapMinutes: 30,
    defaultCapMinutes: 30,
  },
  standard: {
    maxCapMinutes: 60,
    defaultCapMinutes: 45,
  },
  premium: {
    maxCapMinutes: 90,
    defaultCapMinutes: 60,
  },
};

export function getPackagePlayCap(
  tier: "guest" | "login" | "standard" | "premium"
): number {
  return PACKAGE_PLAY_CAPS[tier].maxCapMinutes;
}

export function getDefaultPlayCap(
  tier: "guest" | "login" | "standard" | "premium"
): number {
  return PACKAGE_PLAY_CAPS[tier].defaultCapMinutes;
}

export function validateCustomPlayCap(
  requestedCapMinutes: number,
  tier: "guest" | "login" | "standard" | "premium"
): boolean {
  if (requestedCapMinutes <= 0) {
    return false;
  }
  const maxCap = getPackagePlayCap(tier);
  return requestedCapMinutes <= maxCap;
}

export interface PlayBudgetStatsInput {
  readonly totalPlayTimeSeconds?: number | null;
  readonly total_play_time_seconds?: number | null;
  readonly extraTimeGrantedMinutes?: number | null;
  readonly extra_time_granted_minutes?: number | null;
  readonly inProgressSeconds?: number | null;
  readonly in_progress_seconds?: number | null;
}

/**
 * Ngân sách chơi còn lại trong ngày (tính bằng giây):
 * remaining = max(0, (cap_minutes + extra_time_granted_minutes) * 60 - used_seconds).
 */
export function computeRemainingPlaySeconds(
  stats: PlayBudgetStatsInput | null | undefined,
  capMinutes: number,
  inProgressSeconds = 0
): number {
  const safeCapMinutes = Number.isFinite(capMinutes)
    ? Math.max(0, capMinutes)
    : 0;
  const rawExtraMinutes =
    stats?.extraTimeGrantedMinutes ?? stats?.extra_time_granted_minutes ?? 0;
  const safeExtraMinutes = Number.isFinite(rawExtraMinutes)
    ? Math.max(0, rawExtraMinutes)
    : 0;
  const rawRecordedSeconds =
    stats?.totalPlayTimeSeconds ?? stats?.total_play_time_seconds ?? 0;
  const safeRecordedSeconds = Number.isFinite(rawRecordedSeconds)
    ? Math.max(0, rawRecordedSeconds)
    : 0;
  const rawStatsInProgress =
    stats?.inProgressSeconds ?? stats?.in_progress_seconds ?? 0;
  const safeStatsInProgress = Number.isFinite(rawStatsInProgress)
    ? Math.max(0, rawStatsInProgress)
    : 0;
  const safeArgInProgress = Number.isFinite(inProgressSeconds)
    ? Math.max(0, inProgressSeconds)
    : 0;

  const totalBudgetSeconds = (safeCapMinutes + safeExtraMinutes) * 60;
  const totalUsedSeconds =
    safeRecordedSeconds + safeStatsInProgress + safeArgInProgress;

  return Math.max(0, totalBudgetSeconds - totalUsedSeconds);
}

// ─── Giới hạn do phụ huynh đặt, độc lập gói (change `commerce-entitlements`) ───

export interface EffectiveDailyCapInput {
  /** Giới hạn phụ huynh đặt cho bé (phút/ngày). */
  readonly parentCapMinutes: number;
  /** Trần kỹ thuật theo gói (`BR-ENT-14`): chỉ chặn đặt cao hơn, không phải quyền lợi bán. */
  readonly packageCeilingMinutes: number;
}

/**
 * Giới hạn có hiệu lực (`BR-HPL-09`): giới hạn phụ huynh thắng quota gói. Quota gói không
 * bao giờ nâng giới hạn lên; chỉ khi phụ huynh đặt cao hơn trần kỹ thuật thì cắt về trần.
 */
export function resolveEffectiveDailyCap(
  input: EffectiveDailyCapInput
): number {
  return Math.max(
    0,
    Math.min(input.parentCapMinutes, input.packageCeilingMinutes)
  );
}

export type DailyLimitStatus = "ok" | "near-limit" | "reached";

/** Còn từng này giây thì nhắc nhẹ. Là cấu hình, không phải quy định y tế. */
export const NEAR_LIMIT_SECONDS = 300;

export interface DailyLimitState {
  readonly status: DailyLimitStatus;
  /** Luôn `true`: hoạt động đang chạy được kết thúc (`BR-HPL-02`). */
  readonly finish_current_activity: true;
  /** Luôn `false`: không cưỡng chế giữa hoạt động (`BR-HPL-10`). */
  readonly hard_cut: false;
  /** Màn nghỉ gợi ý hoạt động ngoài màn hình, chỉ khi đã hết giới hạn. */
  readonly rest_screen: { readonly suggest: "offscreen" } | null;
}

/** Trạng thái giới hạn ngày từ số giây còn lại: nhắc nhẹ khi gần chạm, màn nghỉ khi hết. */
export function evaluateDailyLimit(
  remainingSeconds: number,
  nearLimitSeconds: number = NEAR_LIMIT_SECONDS
): DailyLimitState {
  let status: DailyLimitStatus = "ok";
  if (remainingSeconds <= 0) {
    status = "reached";
  } else if (remainingSeconds <= nearLimitSeconds) {
    status = "near-limit";
  }
  return {
    status,
    finish_current_activity: true,
    hard_cut: false,
    rest_screen: status === "reached" ? { suggest: "offscreen" } : null,
  };
}

/** Chu kỳ nhắc nghỉ mắt và vận động (phút): dùng thời lượng phiên của hồ sơ tuổi (`BR-HPL-11`). */
export function breakCycleMinutes(profile: AgeProfile): number {
  return AGE_PROFILE_DEFAULTS[profile].sessionMinutes;
}

export interface BreakReminderInput {
  readonly profile: AgeProfile;
  readonly continuousPlayMinutes: number;
  /** Phụ huynh tắt được nhắc nghỉ. */
  readonly remindersEnabled: boolean;
}

export interface BreakReminder {
  readonly due: boolean;
  readonly suggestion: "short-movement" | null;
  /** Luôn `false`: nhắc nghỉ là gợi ý, không chặn phiên. */
  readonly blocks_session: false;
}

export function evaluateBreakReminder(
  input: BreakReminderInput
): BreakReminder {
  const due =
    input.remindersEnabled &&
    input.continuousPlayMinutes >= breakCycleMinutes(input.profile);
  return {
    due,
    suggestion: due ? "short-movement" : null,
    blocks_session: false,
  };
}
