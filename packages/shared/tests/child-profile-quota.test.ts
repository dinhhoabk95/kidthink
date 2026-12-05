import { describe, expect, it } from "vitest";
import {
  EDUCATOR_PACKAGE_CODE,
  type EntitlementKey,
  PACKAGE_CATALOG,
  type PackageDefinition,
  resolveChildProfileQuota,
} from "#src/index";

const educator = PACKAGE_CATALOG[EDUCATOR_PACKAGE_CODE];

function withEducatorQuota(quota: number): Record<string, PackageDefinition> {
  if (!educator) {
    throw new Error("PKG-addon_educator chưa có trong catalog");
  }
  return {
    ...PACKAGE_CATALOG,
    [EDUCATOR_PACKAGE_CODE]: {
      ...educator,
      quotas: { ...educator.quotas, child_profiles: quota },
    },
  };
}

describe("PKG-addon_educator: add-on, không role (BR-PKG-11, BR-ENT-13)", () => {
  it("mở classroom_tools và create_custom_activity, không công khai, không giá", () => {
    expect(educator).toBeDefined();
    expect(educator?.entitlements).toEqual([
      "classroom_tools",
      "create_custom_activity",
    ]);
    expect(educator?.is_public).toBe(false);
    for (const offer of educator?.offers ?? []) {
      expect(offer.price_vnd).toBe(0);
    }
  });

  it("không khai quota child_profiles khi số chưa chốt (§11 Q4)", () => {
    expect(educator?.quotas.child_profiles).toBeUndefined();
  });
});

describe("resolveChildProfileQuota", () => {
  const std: EntitlementKey[] = ["play_standard_games"];
  const prem: EntitlementKey[] = ["play_premium_games", "play_standard_games"];

  it("nền theo bậc gói: 1 / 3 / 5", () => {
    expect(resolveChildProfileQuota([])).toBe(1);
    expect(resolveChildProfileQuota(std)).toBe(3);
    expect(resolveChildProfileQuota(prem)).toBe(5);
  });

  it("educator chưa khai số thì chưa nâng quota", () => {
    expect(resolveChildProfileQuota([...std, "classroom_tools"])).toBe(3);
  });

  it("educator có khai số: nâng theo khóa classroom_tools, vượt quota thì phải từ chối bằng số này", () => {
    const catalog = withEducatorQuota(12);
    expect(resolveChildProfileQuota([...std, "classroom_tools"], catalog)).toBe(
      12
    );
    expect(
      resolveChildProfileQuota([...prem, "classroom_tools"], catalog)
    ).toBe(12);
    expect(resolveChildProfileQuota(std, catalog)).toBe(3);
  });

  it("không bao giờ hạ thấp quota nền", () => {
    const catalog = withEducatorQuota(2);
    expect(
      resolveChildProfileQuota([...prem, "classroom_tools"], catalog)
    ).toBe(5);
  });
});
