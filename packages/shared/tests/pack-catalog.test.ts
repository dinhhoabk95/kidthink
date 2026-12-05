import { describe, expect, it } from "vitest";
import {
  evaluatePackReadiness,
  findPackCatalogViolations,
  isPackageSellable,
  listPackPackages,
  PACKAGE_CATALOG,
  type PackageDefinition,
  PENDING_PRICE_VND,
} from "#src/index";

function pack(overrides: Partial<PackageDefinition>): PackageDefinition {
  return {
    code: "PKG-addon_pack_demo",
    name: "Gói thử",
    audience: "Phụ huynh",
    description: "Gói nội dung thử",
    entitlements: ["program_access"],
    quotas: {},
    offers: [
      {
        offer_code: "annual",
        billing_period: "1 năm",
        price_vnd: PENDING_PRICE_VND,
        duration_days: 365,
      },
    ],
    is_public: false,
    is_featured: false,
    status: "active",
    lesson_keys: ["lesson-a", "lesson-b"],
    ...overrides,
  };
}

describe("pack-catalog: gói mở rộng độc lập tầng, cổng nội dung (BR-PKG-10)", () => {
  it("gói thiếu lesson published thì chưa sẵn sàng và không bán được", () => {
    const draft = pack({ is_public: true });
    const published = new Set(["lesson-a"]);
    expect(evaluatePackReadiness(draft, published)).toEqual({
      ready: false,
      missing_lessons: ["lesson-b"],
    });
    expect(isPackageSellable(draft, published)).toBe(false);
  });

  it("gói công khai khi thiếu lesson bị cổng báo public-not-ready", () => {
    const catalog = { "PKG-addon_pack_demo": pack({ is_public: true }) };
    const violations = findPackCatalogViolations(
      catalog,
      new Set(["lesson-a"])
    );
    expect(violations.map((v) => v.rule)).toEqual(["public-not-ready"]);
  });

  it("gói đủ lesson published và công khai thì bán được", () => {
    const ready = pack({ is_public: true });
    const published = new Set(["lesson-a", "lesson-b"]);
    expect(
      findPackCatalogViolations({ [ready.code]: ready }, published)
    ).toEqual([]);
    expect(isPackageSellable(ready, published)).toBe(true);
  });

  it("gói không khai lesson hoặc không mở program_access bị báo", () => {
    const bad = pack({ lesson_keys: [], entitlements: ["motion_play"] });
    const rules = findPackCatalogViolations(
      { [bad.code]: bad },
      new Set<string>()
    ).map((v) => v.rule);
    expect(rules).toContain("missing-lessons");
    expect(rules).toContain("wrong-entitlement");
  });

  it("gói pack đặt giá khi giá còn chờ chốt bị báo has-price (BR-PKG-04)", () => {
    const priced = pack({
      offers: [
        {
          offer_code: "annual",
          billing_period: "1 năm",
          price_vnd: 99_000,
          duration_days: 365,
        },
      ],
    });
    const rules = findPackCatalogViolations(
      { [priced.code]: priced },
      new Set<string>()
    ).map((v) => v.rule);
    expect(rules).toEqual(["has-price"]);
  });

  it("mã gói pack vượt quy ước PACKAGE_CODE_REGEX bị báo invalid-code", () => {
    const longCode = pack({ code: "PKG-addon_pack_mua_tet_nguyen_dan" });
    const rules = findPackCatalogViolations(
      { [longCode.code]: longCode },
      new Set<string>()
    ).map((v) => v.rule);
    expect(rules).toEqual(["invalid-code"]);
  });

  it("catalog thật: mọi gói pack chưa có nội dung published thì không công khai, không giá", () => {
    const published = new Set<string>();
    expect(findPackCatalogViolations(PACKAGE_CATALOG, published)).toEqual([]);
    for (const pkg of listPackPackages()) {
      expect(pkg.is_public).toBe(false);
      for (const offer of pkg.offers) {
        expect(offer.price_vnd).toBe(PENDING_PRICE_VND);
      }
    }
  });
});
