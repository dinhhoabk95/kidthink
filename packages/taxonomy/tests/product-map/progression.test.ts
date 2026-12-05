import {
  AGE_PROFILES,
  type EntitlementKey,
  FEATURE_GATES,
  resolveFeatureAccess,
} from "@mindkid/shared";
import { describe, expect, it } from "vitest";
import {
  blockedApproach,
  buildThemeProgram,
  dailyTrioProgress,
  energyOf,
  pickDailyTrio,
  programCursor,
  resolveEntitlementKey,
  resolveLessonAccess,
  resolveProgramState,
  rewardForCompletion,
} from "#src/index";
import {
  ALL_ENTITLEMENTS,
  makeLesson,
  NO_ENTITLEMENT,
} from "./helpers/lessons";

const ACTIVE = makeLesson({
  key: "physical.gross-motor.balance.walk-line",
  kind: "activity",
  skill: "physical.gross-motor.balance",
  approaches: ["persistence"],
});
const ACTIVE_B = makeLesson({
  key: "physical.gross-motor.balance.stand-tall",
  kind: "activity",
  skill: "physical.gross-motor.balance",
  approaches: ["curiosity"],
});
const CALM = makeLesson({
  key: "cognition.reasoning.compare.which-bigger",
  kind: "activity",
  skill: "cognition.reasoning.compare",
  approaches: ["persistence"],
});
const CALM_B = makeLesson({
  key: "cognition.reasoning.compare.which-longer",
  kind: "activity",
  skill: "cognition.reasoning.compare",
  approaches: ["curiosity"],
});
const CREATIVE = makeLesson({
  key: "arts.drawing-painting.scribble.free-draw",
  kind: "studio",
  skill: "arts.drawing-painting.scribble",
  approaches: ["creativity"],
});
const POOL = [ACTIVE, ACTIVE_B, CALM, CALM_B, CREATIVE];

function has(...keys: EntitlementKey[]): (key: EntitlementKey) => boolean {
  return (key) => keys.includes(key);
}

describe("free-play: quyền chơi (task 2.1)", () => {
  const outsideProgram = makeLesson({
    key: "language.listening.hear-sounds.animal-sounds",
    kind: "activity",
    skill: "language.listening.hear-sounds",
  });

  it("hoạt động ngoài lộ trình mở được, kể cả khi chưa có entitlement lộ trình", () => {
    expect(resolveLessonAccess(outsideProgram, NO_ENTITLEMENT)).toEqual({
      state: "open",
    });
    expect(resolveLessonAccess(outsideProgram, ALL_ENTITLEMENTS)).toEqual({
      state: "open",
    });
  });

  it("kết quả không đổi theo việc có hay không có program_access", () => {
    const withProgram = resolveLessonAccess(
      outsideProgram,
      has("program_access")
    );
    const without = resolveLessonAccess(outsideProgram, has());
    expect(withProgram).toEqual(without);
  });

  it("khóa slug của lesson khớp khóa registry snake_case", () => {
    expect(resolveEntitlementKey("motion-play")).toBe("motion_play");
    expect(resolveEntitlementKey("program-access")).toBe("program_access");
    expect(resolveEntitlementKey("khong-ton-tai")).toBeNull();
  });

  it("thiếu motion_play: lesson camera chạy bằng offscreen thay vì khóa cứng bé", () => {
    const camera = makeLesson({
      key: "physical.gross-motor.balance.mirror-moves",
      kind: "activity",
      skill: "physical.gross-motor.balance",
      channels: ["camera"],
      alternative_channels: ["offscreen"],
      entitlement_key: "motion-play",
      sensory_friendly: true,
    });
    const access = resolveLessonAccess(camera, has());
    expect(access.state).toBe("fallback");
    if (access.state === "fallback") {
      expect(access.fallback).toBe("offscreen");
      expect(access.parent_badge).toBe(true);
    }
    expect(resolveLessonAccess(camera, has("motion_play"))).toEqual({
      state: "open",
    });
  });

  it("thiếu voice_reading: người lớn đọc cùng bé", () => {
    const voice = makeLesson({
      key: "language.pre-reading.letter-sounds.say-it",
      kind: "activity",
      skill: "language.pre-reading.letter-sounds",
      channels: ["voice"],
      entitlement_key: "voice-reading",
    });
    const access = resolveLessonAccess(voice, has());
    expect(access.state === "fallback" && access.fallback).toBe(
      "adult-read-along"
    );
  });

  it("đồng bộ với FEATURE_GATES và resolveFeatureAccess cho camera, voice-reading và program", () => {
    const cameraLesson = makeLesson({
      key: "physical.gross-motor.balance.gate-sync",
      kind: "activity",
      skill: "physical.gross-motor.balance",
      channels: ["camera"],
      alternative_channels: ["offscreen"],
      entitlement_key: "motion-play",
      sensory_friendly: true,
    });
    const voiceLesson = makeLesson({
      key: "language.pre-reading.letter-sounds.gate-sync",
      kind: "activity",
      skill: "language.pre-reading.letter-sounds",
      channels: ["voice"],
      entitlement_key: "voice-reading",
    });

    const cameraGate = resolveFeatureAccess("camera", NO_ENTITLEMENT);
    const cameraAccess = resolveLessonAccess(cameraLesson, NO_ENTITLEMENT);
    expect(cameraGate.state).toBe("fallback");
    expect(cameraAccess.state).toBe("fallback");
    if (cameraGate.state === "fallback" && cameraAccess.state === "fallback") {
      expect(cameraAccess.missing).toBe(FEATURE_GATES.camera.entitlement);
      expect(cameraAccess.missing).toBe(cameraGate.missing);
      expect(cameraAccess.fallback).toBe(cameraGate.fallback);
    }

    const voiceGate = resolveFeatureAccess("voice-reading", NO_ENTITLEMENT);
    const voiceAccess = resolveLessonAccess(voiceLesson, NO_ENTITLEMENT);
    expect(voiceGate.state).toBe("fallback");
    expect(voiceAccess.state).toBe("fallback");
    if (voiceGate.state === "fallback" && voiceAccess.state === "fallback") {
      expect(voiceAccess.missing).toBe(
        FEATURE_GATES["voice-reading"].entitlement
      );
      expect(voiceAccess.missing).toBe(voiceGate.missing);
      expect(voiceAccess.fallback).toBe(voiceGate.fallback);
    }

    const program = buildThemeProgram();
    expect(program.entitlement_key).toBe(FEATURE_GATES.program.entitlement);
    const progGateOff = resolveFeatureAccess("program", NO_ENTITLEMENT);
    const progStateOff = resolveProgramState(program, NO_ENTITLEMENT);
    expect(progGateOff.state).toBe("fallback");
    expect(progStateOff.state).toBe("preview");

    const progGateOn = resolveFeatureAccess("program", ALL_ENTITLEMENTS);
    const progStateOn = resolveProgramState(program, ALL_ENTITLEMENTS);
    expect(progGateOn.state).toBe("full");
    expect(progStateOn.state).toBe("active");
  });
});

describe("bộ ba mỗi ngày (task 2.2)", () => {
  const base = {
    lessons: POOL,
    profile: "pre-k",
    date_key: "2026-12-01",
    child_key: "child-1",
    has: ALL_ENTITLEMENTS,
    recent_approaches: [],
  } as const;

  it("chọn một động, một tĩnh, một sáng tạo; không bắt buộc", () => {
    const trio = pickDailyTrio(base);
    expect(trio.required).toBe(false);
    expect(trio.slots.active).not.toBeNull();
    expect(trio.slots.calm).not.toBeNull();
    expect(trio.slots.creative).not.toBeNull();
    expect(trio.slots.active && energyOf(trio.slots.active)).toBe("active");
    expect(trio.slots.calm && energyOf(trio.slots.calm)).toBe("calm");
    expect(trio.slots.creative && energyOf(trio.slots.creative)).toBe(
      "creative"
    );
  });

  it("cùng ngày cùng bé cho cùng bộ ba; khác ngày được phép khác", () => {
    expect(pickDailyTrio(base)).toEqual(pickDailyTrio(base));
  });

  it("đa dạng theo tag: ba hoạt động gần nhất cùng persistence thì tránh persistence", () => {
    const recent = ["persistence", "persistence", "persistence"] as const;
    expect(blockedApproach(recent)).toBe("persistence");
    for (const day of [
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
    ]) {
      const trio = pickDailyTrio({
        ...base,
        date_key: day,
        recent_approaches: recent,
      });
      for (const lesson of [trio.slots.active, trio.slots.calm]) {
        expect(lesson?.approaches[0]).not.toBe("persistence");
      }
    }
  });

  it("chưa đủ ba lần liên tiếp thì không chặn tag", () => {
    expect(blockedApproach(["persistence", "persistence"])).toBeNull();
    expect(
      blockedApproach(["persistence", "curiosity", "persistence"])
    ).toBeNull();
  });

  it("nhóm không có ứng viên thì để trống, không lấy lesson nhóm khác bù", () => {
    const trio = pickDailyTrio({ ...base, lessons: [ACTIVE, CALM] });
    expect(trio.slots.creative).toBeNull();
  });

  it("lọc theo hồ sơ tuổi", () => {
    const toddlerOnly = makeLesson({
      key: "physical.gross-motor.balance.toddler-walk",
      kind: "activity",
      skill: "physical.gross-motor.balance",
      age: { min: 2, max: 2 },
    });
    const preK = makeLesson({
      key: "physical.gross-motor.balance.big-kid-walk",
      kind: "activity",
      skill: "physical.gross-motor.balance",
      age: { min: 5, max: 6 },
    });
    const forToddler = pickDailyTrio({
      ...base,
      lessons: [toddlerOnly, preK],
      profile: "toddler",
    });
    expect(forToddler.slots.active?.key).toBe(toddlerOnly.key);
    for (const profile of AGE_PROFILES) {
      const trio = pickDailyTrio({ ...base, lessons: [toddlerOnly], profile });
      expect(trio.slots.active === null).toBe(profile !== "toddler");
    }
  });

  it("bé bỏ qua bộ ba: tiến độ chỉ có done/remaining, không cảnh báo hay phạt", () => {
    const trio = pickDailyTrio(base);
    const progress = dailyTrioProgress(trio, new Set(["some-other-lesson"]));
    expect(Object.keys(progress).sort()).toEqual(["done", "remaining"]);
    expect(progress.done).toEqual([]);
    expect(progress.remaining).toHaveLength(3);
    expect(Object.keys(trio).sort()).toEqual(["date_key", "required", "slots"]);
  });

  it("hoàn thành một hoạt động của bộ ba thì chuyển sang done", () => {
    const trio = pickDailyTrio(base);
    const key = trio.slots.calm?.key ?? "";
    expect(dailyTrioProgress(trio, new Set([key])).done).toEqual(["calm"]);
  });
});

describe("lộ trình có chương trình (task 2.3)", () => {
  const program = buildThemeProgram({ mam_non: [ACTIVE.key, CALM.key] });

  it("dựng từ bản đồ chủ đề tuần 36 tuần, kích hoạt bằng program_access", () => {
    expect(program.entitlement_key).toBe("program_access");
    expect(program.weeks.length).toBeGreaterThan(0);
    expect(program.weeks[0]?.week_start).toBe(1);
    expect(program.weeks[0]?.title_vi.length).toBeGreaterThan(0);
  });

  it("chưa kích hoạt: chỉ hiện bản xem trước, không lộ lesson, không ảnh hưởng chơi tự do", () => {
    const state = resolveProgramState(program, has());
    expect(state.state).toBe("preview");
    if (state.state === "preview") {
      expect(state.affects_free_play).toBe(false);
      expect(state.weeks[0]?.lesson_count).toBe(2);
      expect(JSON.stringify(state)).not.toContain(ACTIVE.key);
    }
  });

  it("có entitlement thì kích hoạt đủ lesson", () => {
    const state = resolveProgramState(program, has("program_access"));
    expect(state.state).toBe("active");
    if (state.state === "active") {
      expect(state.weeks[0]?.lesson_keys).toEqual([ACTIVE.key, CALM.key]);
    }
  });

  it("cho bỏ qua, quay lại và chơi ngoài lộ trình: mọi tuần đều vào được", () => {
    const cursor = programCursor(program, new Set());
    expect(cursor.reachable_indexes).toHaveLength(program.weeks.length);
    expect(
      cursor.can_skip && cursor.can_go_back && cursor.can_play_outside
    ).toBe(true);
    expect(cursor.current_index).toBe(0);
    const done = programCursor(program, new Set([ACTIVE.key, CALM.key]));
    expect(done.reachable_indexes).toHaveLength(program.weeks.length);
  });

  it("tuần chưa có lesson không bị coi là đã xong: con trỏ không nhảy tới tuần cuối", () => {
    expect(programCursor(buildThemeProgram(), new Set()).current_index).toBe(0);
    const done = programCursor(program, new Set([ACTIVE.key, CALM.key]));
    expect(done.current_index).toBe(0);
  });
});

describe("phần thưởng sưu tập (task 2.4)", () => {
  it("hoàn thành hoạt động nhận một sticker theo chủ đề, không có số dư hay giá", () => {
    const reward = rewardForCompletion(CALM, "farm");
    expect(reward).toEqual({ kind: "sticker", theme_code: "farm" });
    expect(Object.keys(reward).sort()).toEqual(["kind", "theme_code"]);
  });

  it("tag trùng mã chủ đề hợp lệ được ưu tiên hơn chủ đề dự phòng", () => {
    const themed = makeLesson({
      key: "discovery.nature.plants.seed-walk",
      kind: "activity",
      skill: "discovery.nature.plants",
      tags: ["farm"],
    });
    expect(rewardForCompletion(themed, "school")).toEqual({
      kind: "sticker",
      theme_code: "farm",
    });
  });
});
