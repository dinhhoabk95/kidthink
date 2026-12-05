import { DEFAULT_FALLBACK_AFTER, InputGate } from "@mindkid/kernel";
import { describe, expect, it, vi } from "vitest";
import { ACTION_CORRECT } from "#src/game-session";
import {
  type MotionEvent,
  motionEventToInputEvent,
  resolveStepFoot,
} from "#src/input/index";
import { dispatchInputEvent } from "#src/input/semantic";

describe("motionEventToInputEvent (child-safety-privacy 4.3 + engine-kernel 4.1)", () => {
  it("chuyển pose sang InputEvent với source camera và timestampMs inject", () => {
    const motion: MotionEvent = {
      verb: "pose",
      name: "arms-up",
      confidence: 0.87,
    };
    expect(
      motionEventToInputEvent(motion, {
        playerId: "child-1",
        timestampMs: 1234,
      })
    ).toEqual({
      verb: "pose",
      pose: "arms-up",
      playerId: "child-1",
      source: "camera",
      confidence: 0.87,
      timeMs: 1234,
    });
  });

  it("chuyển gesture sang InputEvent với source camera", () => {
    const motion: MotionEvent = {
      verb: "gesture",
      name: "wave",
      confidence: 0.92,
    };
    expect(
      motionEventToInputEvent(motion, {
        playerId: "child-1",
        timestampMs: 2500,
      })
    ).toEqual({
      verb: "gesture",
      name: "wave",
      playerId: "child-1",
      source: "camera",
      confidence: 0.92,
      timeMs: 2500,
    });
  });

  it("ánh xạ step (in-place) sang foot mặc định left hoặc theo stepFoot", () => {
    const motion: MotionEvent = {
      verb: "step",
      name: "in-place",
      confidence: 0.75,
    };
    expect(resolveStepFoot("in-place")).toBe("left");
    expect(
      motionEventToInputEvent(motion, {
        playerId: "child-1",
        timestampMs: 3000,
      })
    ).toEqual({
      verb: "step",
      foot: "left",
      playerId: "child-1",
      source: "camera",
      confidence: 0.75,
      timeMs: 3000,
    });
    expect(
      motionEventToInputEvent(motion, {
        playerId: "child-1",
        timestampMs: 3100,
        stepFoot: "right",
      })
    ).toEqual({
      verb: "step",
      foot: "right",
      playerId: "child-1",
      source: "camera",
      confidence: 0.75,
      timeMs: 3100,
    });
  });

  it("kẹp confidence về [0, 1] và coi NaN là 0", () => {
    const over = motionEventToInputEvent(
      { verb: "pose", name: "sit-down", confidence: 1.5 },
      { playerId: "p1", timestampMs: 10 }
    );
    const nan = motionEventToInputEvent(
      { verb: "pose", name: "sit-down", confidence: Number.NaN },
      { playerId: "p1", timestampMs: 20 }
    );
    expect(over.confidence).toBe(1);
    expect(nan.confidence).toBe(0);
  });
});

describe("MotionEvent -> InputGate / dispatchInputEvent", () => {
  it("đi qua InputGate khi verb được khai báo và confidence đạt ngưỡng", () => {
    const gate = new InputGate({
      declaredVerbs: () => ["pose", "gesture", "step"],
      minConfidence: 0.5,
    });
    const poseEvent = motionEventToInputEvent(
      { verb: "pose", name: "arms-up", confidence: 0.85 },
      { playerId: "child-1", timestampMs: 100 }
    );
    const stepEvent = motionEventToInputEvent(
      { verb: "step", name: "in-place", confidence: 0.7 },
      { playerId: "child-1", timestampMs: 200 }
    );
    expect(gate.check(poseEvent)).toEqual({ accepted: true, event: poseEvent });
    expect(gate.check(stepEvent)).toEqual({ accepted: true, event: stepEvent });
  });

  it("rơi ngưỡng confidence liên tiếp qua dispatchInputEvent -> gợi ý chuyển offscreen", () => {
    const session = { dispatch: vi.fn(() => ACTION_CORRECT) };
    const gate = new InputGate({
      declaredVerbs: () => ["pose", "gesture", "step"],
      minConfidence: 0.6,
    });

    for (let i = 0; i < DEFAULT_FALLBACK_AFTER; i += 1) {
      const event = motionEventToInputEvent(
        { verb: "gesture", name: "hand-raise", confidence: 0.35 },
        { playerId: "child-1", timestampMs: (i + 1) * 100 }
      );
      const outcome = dispatchInputEvent(session, gate, event);
      expect(outcome).toEqual({ status: "ignored", reason: "low-confidence" });
    }

    expect(session.dispatch).not.toHaveBeenCalled();
    expect(gate.takeFallbackSuggestion()).toEqual({
      source: "camera",
      channels: ["touch", "offscreen"],
      afterRejections: DEFAULT_FALLBACK_AFTER,
    });
  });
});
