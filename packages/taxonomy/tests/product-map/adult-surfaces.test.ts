import { AGE_PROFILES, type EntitlementKey } from "@mindkid/shared";
import { describe, expect, it } from "vitest";
import {
  ADULT_FUNCTIONS,
  ADULT_SURFACE_KEYS,
  ageProfileSettings,
  assignedLessonKeysForChild,
  canAddChildToGroup,
  evaluateParentGatePress,
  filterLibrary,
  guardAdultFunction,
  PARENT_GATE_HOLD_MS,
  PARENT_GATE_TRUST_MS,
  resolveLessonAccess,
  visibleAdultSurfaces,
} from "#src/index";
import { makeLesson } from "./helpers/lessons";

function has(...keys: EntitlementKey[]): (key: EntitlementKey) => boolean {
  return (key) => keys.includes(key);
}

describe("bề mặt người lớn theo khóa tính năng (BR-ACT-05, BR-ENT-13)", () => {
  it("bốn bề mặt có tên cố định", () => {
    expect([...ADULT_SURFACE_KEYS]).toEqual([
      "parent-hub",
      "teacher-hub",
      "library",
      "creator",
    ]);
  });

  it("tài khoản thường: không có teacher-hub và creator", () => {
    const surfaces = visibleAdultSurfaces(has());
    expect(surfaces).toContain("parent-hub");
    expect(surfaces).not.toContain("teacher-hub");
    expect(surfaces).not.toContain("creator");
  });

  it("có classroom_tools thì teacher-hub xuất hiện bên cạnh parent-hub", () => {
    const surfaces = visibleAdultSurfaces(has("classroom_tools"));
    expect(surfaces).toContain("teacher-hub");
    expect(surfaces).toContain("parent-hub");
  });

  it("creator chỉ hiện khi có create_custom_activity", () => {
    expect(visibleAdultSurfaces(has("create_custom_activity"))).toContain(
      "creator"
    );
    expect(visibleAdultSurfaces(has("classroom_tools"))).not.toContain(
      "creator"
    );
  });

  it("hai tài khoản cùng khóa thấy cùng bề mặt: kết quả chỉ phụ thuộc has(khóa)", () => {
    const seen: EntitlementKey[] = [];
    visibleAdultSurfaces((key) => {
      seen.push(key);
      return false;
    });
    expect(seen.sort()).toEqual(["classroom_tools", "create_custom_activity"]);
  });
});

describe("parent-hub: hồ sơ tuổi áp dụng (task 3.1)", () => {
  const lesson = makeLesson({
    key: "mathematics.counting.count-ten.count-apples",
    kind: "activity",
    skill: "mathematics.counting.count-ten",
    age: { min: 5, max: 6 },
  });

  it("đổi hồ sơ tuổi đổi mặc định theo bảng, nội dung không bị khóa", () => {
    for (const profile of AGE_PROFILES) {
      const settings = ageProfileSettings(profile);
      expect(settings.content_locked).toBe(false);
      expect(settings.age_profile).toBe(profile);
      expect(resolveLessonAccess(lesson, has())).toEqual({ state: "open" });
    }
    expect(ageProfileSettings("toddler").max_choices_per_screen).toBe(3);
    expect(ageProfileSettings("pre-k").max_choices_per_screen).toBe(8);
  });
});

describe("cổng phụ huynh (task 3.2)", () => {
  it("chạm nhầm của trẻ bị chặn im lặng, không báo lỗi", () => {
    for (const heldMs of [0, 30, 120, 400, PARENT_GATE_HOLD_MS - 1]) {
      const result = evaluateParentGatePress(heldMs);
      expect(result.unlocked).toBe(false);
      expect(result.feedback).toBe("none");
    }
  });

  it("giữ đủ lâu thì mở", () => {
    expect(evaluateParentGatePress(PARENT_GATE_HOLD_MS).unlocked).toBe(true);
  });

  it("mọi chức năng người lớn đều bị chặn khi chưa qua cổng", () => {
    for (const fn of ADULT_FUNCTIONS) {
      const decision = guardAdultFunction(fn, { passed_at_ms: null }, 1000);
      expect(decision).toEqual({
        allowed: false,
        reason: "gate-required",
        feedback: "none",
      });
    }
    expect([...ADULT_FUNCTIONS]).toEqual([
      "settings",
      "payment",
      "camera",
      "data-deletion",
    ]);
  });

  it("qua cổng thì mở trong cửa sổ tin cậy, hết cửa sổ thì chặn lại", () => {
    expect(
      guardAdultFunction("payment", { passed_at_ms: 1000 }, 1000).allowed
    ).toBe(true);
    expect(
      guardAdultFunction(
        "payment",
        { passed_at_ms: 1000 },
        1000 + PARENT_GATE_TRUST_MS
      ).allowed
    ).toBe(true);
    expect(
      guardAdultFunction(
        "payment",
        { passed_at_ms: 1000 },
        1001 + PARENT_GATE_TRUST_MS
      ).allowed
    ).toBe(false);
  });
});

describe("library: bộ lọc (task 3.3)", () => {
  const touch = makeLesson({
    key: "arts.music.sing-along.clap-song",
    kind: "activity",
    skill: "arts.music.sing-along",
    channels: ["touch"],
  });
  const camera = makeLesson({
    key: "physical.gross-motor.balance.mirror-moves",
    kind: "activity",
    skill: "physical.gross-motor.balance",
    channels: ["camera"],
    alternative_channels: ["offscreen"],
    sensory_friendly: true,
    entitlement_key: "motion-play",
    age: { min: 4, max: 6 },
  });
  const studio = makeLesson({
    key: "arts.drawing-painting.scribble.free-draw",
    kind: "studio",
    skill: "arts.drawing-painting.scribble",
    channels: ["draw"],
  });
  const all = [touch, camera, studio];

  it("lọc không camera: danh sách chỉ gồm hoạt động không dùng camera", () => {
    const entries = filterLibrary(all, { exclude_channels: ["camera"] }, has());
    expect(entries.map((e) => e.lesson.key)).toEqual([touch.key, studio.key]);
  });

  it("lọc theo domain, hồ sơ tuổi và loại trải nghiệm", () => {
    expect(
      filterLibrary(all, { domains: ["arts"] }, has()).map((e) => e.lesson.key)
    ).toEqual([touch.key, studio.key]);
    expect(
      filterLibrary(all, { profile: "toddler" }, has()).map((e) => e.lesson.key)
    ).toEqual([touch.key, studio.key]);
    expect(
      filterLibrary(all, { experiences: ["studio"] }, has()).map(
        (e) => e.lesson.key
      )
    ).toEqual([studio.key]);
  });

  it("hiện trạng thái có/không có tính năng cần thiết", () => {
    const without = filterLibrary([camera], {}, has())[0];
    expect(without?.access.state).toBe("fallback");
    const withFeature = filterLibrary([camera], {}, has("motion_play"))[0];
    expect(withFeature?.access.state).toBe("open");
    expect(withFeature?.zone).toBe("playground");
  });
});

describe("teacher-hub mức đầu (task 3.4)", () => {
  it("thêm bé vào nhóm trong hạn mức hồ sơ bé", () => {
    expect(canAddChildToGroup(29, 30)).toBe(true);
    expect(canAddChildToGroup(30, 30)).toBe(false);
  });

  it("hoạt động giao cho nhóm xuất hiện trong gợi ý của bé thuộc nhóm, đúng tuần", () => {
    const groups = [
      { group_id: "g1", child_ids: ["a", "b"] },
      { group_id: "g2", child_ids: ["c"] },
    ];
    const assignments = [
      { group_id: "g1", lesson_key: "x.y.z.one", week_start: "2026-12-01" },
      { group_id: "g2", lesson_key: "x.y.z.two", week_start: "2026-12-01" },
      { group_id: "g1", lesson_key: "x.y.z.old", week_start: "2026-11-24" },
    ];
    expect(
      assignedLessonKeysForChild("a", groups, assignments, "2026-12-01")
    ).toEqual(["x.y.z.one"]);
    expect(
      assignedLessonKeysForChild("c", groups, assignments, "2026-12-01")
    ).toEqual(["x.y.z.two"]);
    expect(
      assignedLessonKeysForChild("zzz", groups, assignments, "2026-12-01")
    ).toEqual([]);
  });
});
