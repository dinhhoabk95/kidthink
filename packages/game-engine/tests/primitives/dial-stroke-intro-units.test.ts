import { ACTION_IGNORED, ACTION_RETRY } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { DialParamsSchema } from "#src/primitives/dial/dial-primitive";
import { IntroPrimitive } from "#src/primitives/intro/intro-primitive";
import { StrokePrimitive } from "#src/primitives/stroke/stroke-primitive";
import { act } from "./parity-harness";

/**
 * Ca bổ sung sau vòng đột biến 6.2 lát 3: những thứ legacy không phơi ra nên test tương đương
 * không so được (bộ đếm nội bộ của primitive, ca biên của hợp đồng).
 */

describe("bổ sung sau đột biến (lát 3)", () => {
  it("scale balance: khay không thể làm hai đĩa trống nặng hơn 0 thì bị từ chối", () => {
    const params = {
      variant: "scale",
      goal: "balance",
      left: [],
      right: [],
      tray: [{ id: "t", weight: 1 }],
    };
    expect(DialParamsSchema.safeParse(params).success).toBe(false);
  });

  it("intro echo: số lần nghe lại không vượt repeatCount dù replay thừa", () => {
    const intro = new IntroPrimitive({
      variant: "concept",
      steps: [
        { action: "present", targetId: "a" },
        { action: "echo", targetId: "a", repeatCount: 2 },
        { action: "present", targetId: "b" },
      ],
    });
    intro.dispatch(act("commit", { intent: "advance" }));
    expect(intro.steps.stepIndex).toBe(1);
    const verdicts = [1, 2, 3, 4].map(() =>
      intro.dispatch(act("commit", { intent: "replay" }))
    );
    expect(verdicts[2]).toBe(ACTION_IGNORED);
    expect(verdicts[3]).toBe(ACTION_IGNORED);
    expect(intro.steps.replayCount(1)).toBe(2);
  });

  it("trace: chạm nhầm điểm (tap_waypoint) được tính là một lần sai", () => {
    const trace = new StrokePrimitive({
      variant: "trace",
      waypoints: [
        { id: "a", x: 10, y: 10, order: 0 },
        { id: "b", x: 200, y: 10, order: 1 },
      ],
      tolerancePx: 20,
      allowRetry: true,
    });
    expect(trace.wrongAttempts).toBe(0);
    expect(trace.dispatch(act("tap_waypoint", { index: 1 }))).toBe(
      ACTION_RETRY
    );
    expect(trace.wrongAttempts).toBe(1);
  });
});
