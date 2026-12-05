import {
  type EntitlementKey,
  PACKAGE_CATALOG,
  type PackageDefinition,
} from "./entitlement-catalog.js";

/** Khóa mở bề mặt giáo viên; nâng quota hồ sơ bé theo gói `educator` (`BR-PKG-11`). */
export const EDUCATOR_QUOTA_ENTITLEMENT: EntitlementKey = "classroom_tools";

export const EDUCATOR_PACKAGE_CODE = "PKG-addon_educator";

const NO_PACKAGE_CHILD_PROFILES = 1;

type ChildProfileCatalog = Readonly<Record<string, PackageDefinition>>;

function baseQuota(
  activeKeys: readonly string[],
  catalog: ChildProfileCatalog
): number {
  if (activeKeys.includes("play_premium_games")) {
    return catalog["PKG-premium"]?.quotas.child_profiles ?? 5;
  }
  if (activeKeys.includes("play_standard_games")) {
    return catalog["PKG-standard"]?.quotas.child_profiles ?? 3;
  }
  return NO_PACKAGE_CHILD_PROFILES;
}

/**
 * Hạn mức hồ sơ bé: nền theo bậc gói, rồi nâng theo gói `educator` khi có `classroom_tools`.
 * Gate theo KHÓA, không theo vai trò (`BR-ENT-13`). Số của `educator` chờ chốt
 * (`entitlement-model.md` §11 Q4): chưa khai thì chưa nâng, không tự bịa số.
 */
export function resolveChildProfileQuota(
  /** Khóa đang hiệu lực, đúng như đọc từ `entitlements` (chuỗi; khóa lạ không nâng gì). */
  activeKeys: readonly string[],
  catalog: ChildProfileCatalog = PACKAGE_CATALOG
): number {
  const base = baseQuota(activeKeys, catalog);
  if (!activeKeys.includes(EDUCATOR_QUOTA_ENTITLEMENT)) {
    return base;
  }
  const uplift = catalog[EDUCATOR_PACKAGE_CODE]?.quotas.child_profiles;
  return uplift === undefined ? base : Math.max(base, uplift);
}
