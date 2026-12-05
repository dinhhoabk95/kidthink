import {
  type EntitlementKey,
  PACKAGE_CATALOG,
  type PackageDefinition,
  PENDING_PRICE_VND,
} from "./entitlement-catalog.js";
import { PACKAGE_CODE_REGEX } from "./ids.js";

/**
 * Gói mở rộng `pack` (change `commerce-entitlements`, `BR-PKG-10`): add-on độc lập tầng,
 * khai báo tập lesson thuộc gói và khóa nó mở. Chỉ được công khai khi mọi lesson đã published.
 */

/**
 * Mã gói mở rộng: `PKG-addon_pack_<slug>`. Mã vẫn phải khớp `PACKAGE_CODE_REGEX`
 * (`^PKG-[a-z_]{3,24}$`, `id-conventions.md`), nên slug chỉ gồm `[a-z_]`, tối đa 13 ký tự.
 */
export const PACK_CODE_PREFIX = "PKG-addon_pack_";

/** Khóa mọi gói `pack` phải mở. */
export const PACK_ENTITLEMENT_KEY: EntitlementKey = "program_access";

export function isPackPackage(pkg: PackageDefinition): boolean {
  return pkg.code.startsWith(PACK_CODE_PREFIX);
}

export interface PackReadiness {
  readonly ready: boolean;
  /** Lesson gói khai báo nhưng chưa published (hoặc không tồn tại). */
  readonly missing_lessons: readonly string[];
}

/** Gói sẵn sàng khi khai ít nhất một lesson và mọi lesson đã published. */
export function evaluatePackReadiness(
  pkg: PackageDefinition,
  publishedLessonKeys: ReadonlySet<string>
): PackReadiness {
  const declared = pkg.lesson_keys ?? [];
  const missing = declared.filter((key) => !publishedLessonKeys.has(key));
  return {
    ready: declared.length > 0 && missing.length === 0,
    missing_lessons: missing,
  };
}

export interface PackCatalogViolation {
  readonly code: string;
  readonly rule:
    | "invalid-code"
    | "missing-lessons"
    | "wrong-entitlement"
    | "public-not-ready"
    | "has-price";
  readonly detail: string;
}

/**
 * Cổng nội dung của gói: mỗi gói `pack` phải có mã hợp lệ, mở đúng `program_access`, khai
 * lesson, không đặt giá (`BR-PKG-04`) và chỉ `is_public` khi mọi lesson published.
 */
export function findPackCatalogViolations(
  catalog: Readonly<Record<string, PackageDefinition>>,
  publishedLessonKeys: ReadonlySet<string>
): PackCatalogViolation[] {
  const violations: PackCatalogViolation[] = [];
  for (const pkg of Object.values(catalog)) {
    if (!isPackPackage(pkg)) {
      continue;
    }
    const readiness = evaluatePackReadiness(pkg, publishedLessonKeys);
    if (!PACKAGE_CODE_REGEX.test(pkg.code)) {
      violations.push({
        code: pkg.code,
        rule: "invalid-code",
        detail: `mã gói không khớp ${PACKAGE_CODE_REGEX.source}`,
      });
    }
    if (pkg.offers.some((offer) => offer.price_vnd !== PENDING_PRICE_VND)) {
      violations.push({
        code: pkg.code,
        rule: "has-price",
        detail: "gói pack chưa được đặt giá khi giá còn chờ chốt",
      });
    }
    if (!pkg.entitlements.includes(PACK_ENTITLEMENT_KEY)) {
      violations.push({
        code: pkg.code,
        rule: "wrong-entitlement",
        detail: `gói pack phải mở ${PACK_ENTITLEMENT_KEY}`,
      });
    }
    if ((pkg.lesson_keys ?? []).length === 0) {
      violations.push({
        code: pkg.code,
        rule: "missing-lessons",
        detail: "gói pack chưa khai lesson nào",
      });
    }
    if (pkg.is_public && !readiness.ready) {
      violations.push({
        code: pkg.code,
        rule: "public-not-ready",
        detail: `công khai khi thiếu lesson: ${readiness.missing_lessons.join(", ")}`,
      });
    }
  }
  return violations;
}

/** Gói bán được: công khai, active và (nếu là `pack`) đủ lesson published. */
export function isPackageSellable(
  pkg: PackageDefinition,
  publishedLessonKeys: ReadonlySet<string>
): boolean {
  if (!pkg.is_public || pkg.status !== "active") {
    return false;
  }
  return (
    !isPackPackage(pkg) || evaluatePackReadiness(pkg, publishedLessonKeys).ready
  );
}

/** Mọi gói `pack` trong catalog hiện hành. */
export function listPackPackages(
  catalog: Readonly<Record<string, PackageDefinition>> = PACKAGE_CATALOG
): PackageDefinition[] {
  return Object.values(catalog).filter(isPackPackage);
}
