import { describe, expect, it } from "vitest";
import {
  createTapEvent,
  type InputEvent,
  InputGate,
  type InputVerb,
} from "#src/index";

function drag(playerId: string): InputEvent {
  return {
    verb: "drag",
    playerId,
    source: "touch",
    confidence: 1,
    timeMs: 10,
    from: { x: 0, y: 0 },
    to: { x: 5, y: 5 },
  };
}

function pose(confidence: number, source: "camera" | "touch"): InputEvent {
  return {
    verb: "pose",
    playerId: "p1",
    source,
    confidence,
    timeMs: 20,
    pose: "arms-up",
  };
}

describe("InputEvent (engine-kernel 4.1)", () => {
  it("chạm phát tap với source touch và confidence 1", () => {
    const event = createTapEvent("p1", { x: 3, y: 4 }, 99);
    expect(event).toMatchObject({
      verb: "tap",
      playerId: "p1",
      source: "touch",
      confidence: 1,
      timeMs: 99,
      x: 3,
      y: 4,
    });
  });
});

describe("InputGate: cưỡng chế verb khai báo", () => {
  it("verb ngoài danh sách bị bỏ qua và ghi đúng một chẩn đoán", () => {
    const gate = new InputGate({ declaredVerbs: () => ["tap"] });
    const decision = gate.check(drag("p1"));
    expect(decision).toEqual({ accepted: false, reason: "verb-not-declared" });
    expect(gate.getDiagnostics()).toHaveLength(1);
    expect(gate.getDiagnostics()[0]).toMatchObject({
      event_name: "input_rejected",
      data: { verb: "drag", reason: "verb-not-declared", player_id: "p1" },
    });
  });

  it("verb khai báo được nhận, không ghi chẩn đoán", () => {
    const gate = new InputGate({ declaredVerbs: () => ["tap"] });
    const event = createTapEvent("p1", { x: 1, y: 1 }, 1);
    expect(gate.check(event)).toEqual({ accepted: true, event });
    expect(gate.getDiagnostics()).toHaveLength(0);
  });

  it("chưa khai (null) thì nhận mọi verb", () => {
    const gate = new InputGate({ declaredVerbs: () => null });
    expect(gate.check(drag("p1")).accepted).toBe(true);
  });

  it("cùng một verb từ camera hay xác nhận thủ công đều qua cổng như nhau", () => {
    const declared: readonly InputVerb[] = ["pose"];
    const gate = new InputGate({ declaredVerbs: () => declared });
    const fromCamera = gate.check(pose(0.9, "camera"));
    const fromParent = gate.check(pose(1, "touch"));
    expect(fromCamera.accepted).toBe(true);
    expect(fromParent.accepted).toBe(true);
  });
});

describe("InputGate: ngưỡng tin cậy và kênh thay thế", () => {
  it("confidence dưới ngưỡng không thành hành động", () => {
    const gate = new InputGate({
      declaredVerbs: () => ["pose"],
      minConfidence: 0.6,
    });
    expect(gate.check(pose(0.3, "camera"))).toEqual({
      accepted: false,
      reason: "low-confidence",
    });
    expect(gate.check(pose(0.6, "camera")).accepted).toBe(true);
  });

  it("kém tin cậy liên tiếp thì gợi ý touch/offscreen đúng một lần", () => {
    const gate = new InputGate({
      declaredVerbs: () => ["pose"],
      minConfidence: 0.6,
      fallbackAfter: 3,
    });
    gate.check(pose(0.1, "camera"));
    gate.check(pose(0.1, "camera"));
    expect(gate.takeFallbackSuggestion()).toBeNull();
    gate.check(pose(0.1, "camera"));
    expect(gate.takeFallbackSuggestion()).toEqual({
      source: "camera",
      channels: ["touch", "offscreen"],
      afterRejections: 3,
    });
    expect(gate.takeFallbackSuggestion()).toBeNull();
    gate.check(pose(0.1, "camera"));
    gate.check(pose(0.1, "camera"));
    expect(gate.takeFallbackSuggestion()).toBeNull();
  });

  it("confidence NaN coi là 0, không lọt qua ngưỡng", () => {
    const gate = new InputGate({
      declaredVerbs: () => ["pose"],
      minConfidence: 0.6,
    });
    expect(gate.check(pose(Number.NaN, "camera"))).toEqual({
      accepted: false,
      reason: "low-confidence",
    });
  });

  it("một sự kiện tốt chen giữa thì chuỗi bắt đầu lại", () => {
    const gate = new InputGate({
      declaredVerbs: () => ["pose"],
      minConfidence: 0.6,
      fallbackAfter: 3,
    });
    gate.check(pose(0.1, "camera"));
    gate.check(pose(0.1, "camera"));
    gate.check(pose(0.9, "camera"));
    gate.check(pose(0.1, "camera"));
    expect(gate.takeFallbackSuggestion()).toBeNull();
  });
});

describe("InputGate: lượt chơi", () => {
  it("người không đến lượt bị bỏ qua nhẹ nhàng", () => {
    const gate = new InputGate({
      declaredVerbs: () => ["tap"],
      isPlayerActive: (id) => id === "p1",
    });
    expect(gate.check(createTapEvent("p2", { x: 0, y: 0 }, 1))).toEqual({
      accepted: false,
      reason: "out-of-turn",
    });
    expect(gate.check(createTapEvent("p1", { x: 0, y: 0 }, 2)).accepted).toBe(
      true
    );
  });
});
