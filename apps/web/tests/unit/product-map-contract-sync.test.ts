import { CO_PLAY_ENTITLEMENT } from "@mindkid/game-engine";
import { assertEntitlementKey, ENTITLEMENT_KEYS } from "@mindkid/shared";
import { ADULT_SURFACES, PROGRAM_ENTITLEMENT_KEY } from "@mindkid/taxonomy";
import { describe, expect, it } from "vitest";

describe("khóa tính năng của product-map nằm trong registry entitlement", () => {
  it("co-play, program và bề mặt người lớn chỉ dùng khóa đã đăng ký", () => {
    const registry = new Set<string>(ENTITLEMENT_KEYS.map((k) => k.key));
    expect(registry.has(CO_PLAY_ENTITLEMENT)).toBe(true);
    expect(registry.has(PROGRAM_ENTITLEMENT_KEY)).toBe(true);
    for (const surface of ADULT_SURFACES) {
      if (surface.requires !== null) {
        expect(assertEntitlementKey(surface.requires)).toBe(surface.requires);
      }
    }
  });
});
