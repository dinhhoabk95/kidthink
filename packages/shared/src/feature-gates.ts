import type { EntitlementKey } from "./entitlement-catalog.js";

/**
 * Gate tính năng nâng cao theo KHÓA entitlement (change `commerce-entitlements`,
 * `BR-ENT-01/02/11/12`, `BR-LAD-12`). Gate nhận hàm `has(khóa)` (cầu nối tới
 * `hasEntitlement(userId, key)`), không bao giờ nhận tên gói hay vai trò.
 * Thiếu khóa thì trả phương án thay thế dùng được, KHÔNG có trạng thái chặn cứng.
 */

export const FEATURE_KEYS = [
  "camera",
  "voice-reading",
  "multiplayer",
  "report",
  "program",
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];

/** Phương án thay thế khi thiếu khóa (bảng ở `entitlement-model.md` §7.1). */
export type FeatureFallback =
  | "offscreen"
  | "adult-read-along"
  | "single-player"
  | "basic-report"
  | "core-only";

export interface FeatureGateDefinition {
  readonly entitlement: EntitlementKey;
  readonly fallback: FeatureFallback;
}

export const FEATURE_GATES: Readonly<
  Record<FeatureKey, FeatureGateDefinition>
> = {
  camera: { entitlement: "motion_play", fallback: "offscreen" },
  "voice-reading": {
    entitlement: "voice_reading",
    fallback: "adult-read-along",
  },
  multiplayer: {
    entitlement: "family_multiplayer",
    fallback: "single-player",
  },
  report: { entitlement: "progress_report", fallback: "basic-report" },
  program: { entitlement: "program_access", fallback: "core-only" },
};

export type FeatureEntitlementCheck = (key: EntitlementKey) => boolean;

export type FeatureAccess =
  | { readonly state: "full" }
  | {
      readonly state: "fallback";
      readonly fallback: FeatureFallback;
      readonly missing: EntitlementKey;
      /** Luôn `false`: thiếu khóa không bao giờ chặn cứng bé (`BR-ENT-12`). */
      readonly hard_lock: false;
    };

/** Quyền dùng một tính năng nâng cao: có khóa thì `full`, thiếu thì phương án thay thế. */
export function resolveFeatureAccess(
  feature: FeatureKey,
  has: FeatureEntitlementCheck
): FeatureAccess {
  const gate = FEATURE_GATES[feature];
  if (has(gate.entitlement)) {
    return { state: "full" };
  }
  return {
    state: "fallback",
    fallback: gate.fallback,
    missing: gate.entitlement,
    hard_lock: false,
  };
}
