import { createRoster, createTapEvent, TurnManager } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { GameEngine } from "#src/index";
import { GT001_FIXTURES } from "#src/templates/GT-001/fixtures.js";
import { GT001Session } from "#src/templates/GT-001/session.js";

/** engine-kernel 4.1/4.3: `GameEngine.dispatchInput` cưỡng chế verb, lượt, cổng câu dẫn. */
describe("GameEngine.dispatchInput", () => {
  const fixture = GT001_FIXTURES[0];
  if (!fixture) {
    throw new Error("Fixture missing");
  }
  const { content, difficulty } = fixture;

  function build(): GameEngine {
    const engine = new GameEngine();
    engine.load(
      {
        level_code: "LVL-001",
        content_version: 1,
        template_code: "GT-001",
        content_pack: content,
        difficulty_params: difficulty,
        theme_id: "default",
        age_band: "3-4",
        reduced_motion: false,
        audio_enabled: false,
      },
      () => new GT001Session(content, difficulty)
    );
    return engine;
  }

  it("verb ngoài danh sách khai (drag) bị bỏ qua và ghi chẩn đoán", () => {
    const engine = build();
    (engine.activeSession as GT001Session).setDeclaredVerbs(["tap"]);
    const out = engine.dispatchInput({
      verb: "drag",
      playerId: "p1",
      source: "touch",
      confidence: 1,
      timeMs: 1,
      from: { x: 1, y: 1 },
      to: { x: 2, y: 2 },
    });
    expect(out.status).toBe("ignored");
    expect(engine.getInputDiagnostics()).toHaveLength(1);
    engine.destroy();
  });

  it("tap hợp lệ đi vào session", () => {
    const engine = build();
    const out = engine.dispatchInput(createTapEvent("p1", { x: 0, y: 0 }, 1));
    expect(out.status).toBe("dispatched");
    engine.destroy();
  });

  it("chạm ngoài lượt bị bỏ qua nhẹ, không đụng session", () => {
    const engine = build();
    const roster = createRoster([
      { playerId: "a", role: "child" },
      { playerId: "b", role: "child" },
    ]);
    engine.turnManager = new TurnManager(roster, "turn");
    const out = engine.dispatchInput(createTapEvent("b", { x: 0, y: 0 }, 1));
    expect(out).toEqual({ status: "ignored", reason: "out-of-turn" });
    engine.destroy();
  });

  it("kém tin cậy liên tiếp: engine trao gợi ý đổi kênh đúng một lần", () => {
    class StrictSession extends GT001Session {
      minInputConfidence(): number {
        return 0.6;
      }
    }
    const engine = new GameEngine();
    engine.load(
      {
        level_code: "LVL-001",
        content_version: 1,
        template_code: "GT-001",
        content_pack: content,
        difficulty_params: difficulty,
        theme_id: "default",
        age_band: "3-4",
        reduced_motion: false,
        audio_enabled: false,
      },
      () => new StrictSession(content, difficulty)
    );
    const weak = {
      ...createTapEvent("p1", { x: 0, y: 0 }, 1),
      source: "camera" as const,
      confidence: 0.2,
    };
    for (let i = 0; i < 3; i++) {
      expect(engine.dispatchInput(weak)).toEqual({
        status: "ignored",
        reason: "low-confidence",
      });
    }
    expect(engine.takeInputFallbackSuggestion()).toEqual({
      source: "camera",
      channels: ["touch", "offscreen"],
      afterRejections: 3,
    });
    expect(engine.takeInputFallbackSuggestion()).toBeNull();
    engine.destroy();
  });

  it("cổng câu dẫn đóng thì nuốt input", () => {
    const engine = build();
    engine.acceptingInput = false;
    expect(
      engine.dispatchInput(createTapEvent("p1", { x: 0, y: 0 }, 1))
    ).toEqual({ status: "ignored", reason: "input-closed" });
    engine.destroy();
  });
});
