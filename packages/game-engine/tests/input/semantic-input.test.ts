import { createManualClock, createTapEvent, InputGate } from "@mindkid/kernel";
import { describe, expect, it, vi } from "vitest";
import { ACTION_CORRECT } from "#src/game-session";
import {
  dispatchInputEvent,
  gestureToInputEvent,
  inputEventToGesture,
  inputVerbsOfPlayVerbs,
} from "#src/input/semantic";
import {
  sessionTouchTolerance,
  TOUCH_TOLERANCE_BY_AGE_PROFILE,
  touchToleranceOfProfile,
} from "#src/input/touch-tolerance";
import type { Gesture } from "#src/interaction";

const GESTURES: readonly Gesture[] = [
  { type: "tap", x: 1, y: 2, timeMs: 3 },
  { type: "drop", fromX: 1, fromY: 2, toX: 3, toY: 4, timeMs: 5 },
  {
    type: "stroke",
    points: [
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    ],
    timeMs: 6,
  },
  { type: "adjust", delta: -2, timeMs: 7 },
  { type: "commit", timeMs: 8 },
  { type: "commit", timeMs: 9, intent: "submit" },
  { type: "revert", timeMs: 10 },
];

describe("adapter Gesture <-> InputEvent (engine-kernel 4.1)", () => {
  it("6 verb legacy đi vòng khứ hồi không mất thông tin", () => {
    for (const gesture of GESTURES) {
      const event = gestureToInputEvent(gesture, "p1");
      expect(event.playerId).toBe("p1");
      expect(event.source).toBe("touch");
      expect(event.confidence).toBe(1);
      expect(event.timeMs).toBe(gesture.timeMs);
      expect(inputEventToGesture(event)).toEqual(gesture);
    }
  });

  it("verb ngữ nghĩa legacy không hiểu (say/sing/pose/step) hạ về null", () => {
    expect(
      inputEventToGesture({
        verb: "pose",
        playerId: "p1",
        source: "camera",
        confidence: 0.9,
        timeMs: 1,
        pose: "arms-up",
      })
    ).toBeNull();
  });

  it("ánh xạ verb khai báo legacy sang verb ngữ nghĩa, khử trùng", () => {
    expect(inputVerbsOfPlayVerbs(["tap", "drop"])).toEqual(["tap", "drag"]);
    expect(inputVerbsOfPlayVerbs(["adjust", "commit", "revert"])).toEqual([
      "gesture",
    ]);
    expect(inputVerbsOfPlayVerbs(["stroke"])).toEqual(["draw"]);
  });
});

describe("dispatchInputEvent: cưỡng chế verb khai báo", () => {
  function fakeSession() {
    const dispatch = vi.fn((_g: Gesture) => ACTION_CORRECT);
    return { dispatch };
  }

  it("activity chỉ khai tap, nhận drag: bỏ qua, không đụng session, ghi chẩn đoán", () => {
    const session = fakeSession();
    const gate = new InputGate({
      declaredVerbs: () => inputVerbsOfPlayVerbs(["tap"]),
    });
    const outcome = dispatchInputEvent(
      session,
      gate,
      gestureToInputEvent(GESTURES[1] as Gesture, "p1")
    );
    expect(outcome).toEqual({ status: "ignored", reason: "verb-not-declared" });
    expect(session.dispatch).not.toHaveBeenCalled();
    expect(gate.getDiagnostics()).toHaveLength(1);
  });

  it("verb khai báo đi vào session dưới dạng Gesture", () => {
    const session = fakeSession();
    const gate = new InputGate({
      declaredVerbs: () => inputVerbsOfPlayVerbs(["tap"]),
    });
    const outcome = dispatchInputEvent(
      session,
      gate,
      createTapEvent("p1", { x: 4, y: 5 }, 6)
    );
    expect(outcome).toEqual({ status: "dispatched", verdict: ACTION_CORRECT });
    expect(session.dispatch).toHaveBeenCalledWith({
      type: "tap",
      x: 4,
      y: 5,
      timeMs: 6,
    });
  });

  it("nguồn không ảnh hưởng: tap touch và tap nguồn khác cùng verb xử lý như nhau", () => {
    const clock = createManualClock(0);
    const session = fakeSession();
    const gate = new InputGate({ declaredVerbs: () => ["tap"] });
    const base = createTapEvent("p1", { x: 1, y: 1 }, clock.nowMs());
    dispatchInputEvent(session, gate, base);
    dispatchInputEvent(session, gate, { ...base, source: "voice" });
    expect(session.dispatch).toHaveBeenCalledTimes(2);
    expect(session.dispatch.mock.calls[0]).toEqual(
      session.dispatch.mock.calls[1]
    );
  });
});

describe("dung sai theo hồ sơ tuổi", () => {
  it("toddler lớn hơn young-preschool, đơn điệu giảm theo tuổi", () => {
    const t = (p: Parameters<typeof touchToleranceOfProfile>[0]) =>
      touchToleranceOfProfile(p).slopCssPx;
    expect(t("toddler")).toBeGreaterThan(t("young-preschool"));
    expect(t("young-preschool")).toBeGreaterThan(t("middle-preschool"));
    expect(t("middle-preschool")).toBeGreaterThan(t("pre-k"));
  });

  it("ba hồ sơ có band legacy giữ đúng ngưỡng kéo cũ 28/20/14", () => {
    expect(TOUCH_TOLERANCE_BY_AGE_PROFILE["young-preschool"].slopCssPx).toBe(
      28
    );
    expect(TOUCH_TOLERANCE_BY_AGE_PROFILE["middle-preschool"].slopCssPx).toBe(
      20
    );
    expect(TOUCH_TOLERANCE_BY_AGE_PROFILE["pre-k"].slopCssPx).toBe(14);
  });

  it("phiên nhiều người lấy dung sai của hồ sơ nhỏ tuổi nhất", () => {
    expect(sessionTouchTolerance(["pre-k", "toddler"]).slopCssPx).toBe(
      TOUCH_TOLERANCE_BY_AGE_PROFILE.toddler.slopCssPx
    );
    expect(() => sessionTouchTolerance([])).toThrow();
  });
});
