import { describe, expect, it } from "vitest";
import {
  ENTITLEMENT_KEYS,
  type EntitlementKey,
  FEATURE_GATES,
  FEATURE_KEYS,
  resolveFeatureAccess,
} from "#src/index";

const FEATURES = FEATURE_KEYS;
const none = (_key: EntitlementKey): boolean => false;
const all = (_key: EntitlementKey): boolean => true;

describe("feature-gates: gate theo khóa, thiếu khóa thì phương án thay thế (BR-ENT-11/12, BR-LAD-12)", () => {
  it("mỗi tính năng gắn một khóa đã đăng ký trong registry", () => {
    const registered = new Set<string>(ENTITLEMENT_KEYS.map((k) => k.key));
    for (const feature of FEATURES) {
      expect(registered.has(FEATURE_GATES[feature].entitlement)).toBe(true);
    }
  });

  it("thiếu khóa: chạy phương án thay thế, không khóa cứng", () => {
    for (const feature of FEATURES) {
      const access = resolveFeatureAccess(feature, none);
      expect(access.state).toBe("fallback");
      if (access.state === "fallback") {
        expect(access.hard_lock).toBe(false);
        expect(access.missing).toBe(FEATURE_GATES[feature].entitlement);
      }
    }
  });

  it("camera thiếu motion_play chạy offscreen; luyện đọc thiếu voice_reading thì người lớn đọc cùng", () => {
    expect(resolveFeatureAccess("camera", none)).toMatchObject({
      fallback: "offscreen",
    });
    expect(resolveFeatureAccess("voice-reading", none)).toMatchObject({
      fallback: "adult-read-along",
    });
    expect(resolveFeatureAccess("multiplayer", none)).toMatchObject({
      fallback: "single-player",
    });
    expect(resolveFeatureAccess("report", none)).toMatchObject({
      fallback: "basic-report",
    });
    expect(resolveFeatureAccess("program", none)).toMatchObject({
      fallback: "core-only",
    });
  });

  it("có khóa thì mở đầy đủ", () => {
    for (const feature of FEATURES) {
      expect(resolveFeatureAccess(feature, all)).toEqual({ state: "full" });
    }
  });

  it("add-on độc lập (BR-ENT-08): chỉ có một khóa thì chỉ mở đúng tính năng đó", () => {
    const only = (key: EntitlementKey): boolean => key === "motion_play";
    expect(resolveFeatureAccess("camera", only).state).toBe("full");
    expect(resolveFeatureAccess("voice-reading", only).state).toBe("fallback");
    expect(resolveFeatureAccess("program", only).state).toBe("fallback");
  });
});
