import {
  ACTION_QUIET_OK,
  createManualClock,
  createTapEvent,
  type ManualClock,
  type TelemetryEvent,
} from "@mindkid/kernel";
import { afterEach, describe, expect, it } from "vitest";
import { getGameTemplate } from "#src/generated/template-registry";
import {
  type EngineConfig,
  GameEngine,
  RoundRunner,
  type RoundRunnerOptions,
} from "#src/index";
import type { Gesture } from "#src/interaction";
import {
  isSandboxTemplate,
  SandboxGameSession,
  toolKindOfGesture,
} from "#src/sandbox-game-session";
import { GT001_FIXTURES } from "#src/templates/GT-001/fixtures.js";
import { GT001Session } from "#src/templates/GT-001/session.js";
import { FIXTURES_BY_CODE } from "./fixtures-map";

const COORD_LEAK = /999|888|"x"|"y"|points/;
const IDENTITY_LEAK = /kid-1|S-DINH-DANH/;

/**
 * engine-kernel 5.1 (phần engine/kernel): `GameEngine` đọc cờ `sandbox` của
 * template và chạy qua `SandboxSession`; cờ tắt (mặc định) giữ nguyên đường legacy.
 *
 * Cờ được bật trực tiếp trên đối tượng template trong registry rồi hoàn lại ở
 * `afterEach` (chưa template legacy nào khai cờ, nên không có template thật để dùng).
 */

const flagged: string[] = [];

function setSandboxFlag(code: string, on: boolean): void {
  const template = getGameTemplate(code);
  if (!template) {
    throw new Error(`Thiếu template ${code}`);
  }
  template.sandbox = on;
  flagged.push(code);
}

afterEach(() => {
  for (const code of flagged.splice(0)) {
    const template = getGameTemplate(code);
    if (template) {
      template.sandbox = undefined;
    }
  }
});

function configFor(
  code: string,
  extra: Partial<EngineConfig> = {}
): EngineConfig {
  const fixture = FIXTURES_BY_CODE[code]?.[0];
  if (!fixture) {
    throw new Error(`Thiếu fixture ${code}`);
  }
  return {
    level_code: `LVL-${code}`,
    content_version: 1,
    template_code: code,
    content_pack: fixture.content,
    difficulty_params: fixture.difficulty,
    theme_id: "default",
    age_band: "4-5",
    reduced_motion: false,
    audio_enabled: false,
    ...extra,
  };
}

const GT001_FIXTURE = GT001_FIXTURES[0];
if (!GT001_FIXTURE) {
  throw new Error("Thiếu fixture GT-001");
}

function newLegacySession(): GT001Session {
  const fixture = GT001_FIXTURE;
  if (!fixture) {
    throw new Error("Thiếu fixture GT-001");
  }
  return new GT001Session(fixture.content, fixture.difficulty);
}

function legacyFactory(): {
  readonly factory: () => GT001Session;
  readonly calls: () => number;
} {
  let calls = 0;
  return {
    factory: () => {
      calls += 1;
      return newLegacySession();
    },
    calls: () => calls,
  };
}

function sandboxSessionOf(runner: RoundRunner): SandboxGameSession {
  const session = runner.getCurrentSession();
  if (!(session instanceof SandboxGameSession)) {
    throw new Error("Phiên hiện tại không phải SandboxGameSession");
  }
  return session;
}

function buildSandboxEngine(
  extra: Partial<EngineConfig> = {},
  clock: ManualClock = createManualClock(1000)
): {
  readonly engine: GameEngine;
  readonly clock: ManualClock;
  readonly legacyCalls: () => number;
  readonly emitted: TelemetryEvent[];
} {
  setSandboxFlag("GT-001", true);
  const engine = new GameEngine();
  engine.clock = clock;
  const emitted: TelemetryEvent[] = [];
  engine.on("*", (event) => {
    emitted.push(event);
  });
  const legacy = legacyFactory();
  engine.load(configFor("GT-001", extra), legacy.factory);
  return { engine, clock, legacyCalls: legacy.calls, emitted };
}

const TAP: Gesture = { type: "tap", x: 10, y: 10, timeMs: 1 };

describe("cờ sandbox tắt (mặc định): hành vi legacy giữ nguyên", () => {
  it("không template legacy nào khai cờ; isSandboxTemplate = false", () => {
    for (const code of Object.keys(FIXTURES_BY_CODE)) {
      expect(getGameTemplate(code)?.sandbox).toBeUndefined();
      expect(isSandboxTemplate(code)).toBe(false);
    }
    expect(isSandboxTemplate("GT-KHONG-CO")).toBe(false);
  });

  it("factory legacy được gọi, session là GT001Session, không có phiên sandbox", () => {
    const engine = new GameEngine();
    const legacy = legacyFactory();
    engine.load(configFor("GT-001"), legacy.factory);
    expect(legacy.calls()).toBe(1);
    expect(engine.activeSession).toBeInstanceOf(GT001Session);
    expect(engine.getSandboxSession()).toBeNull();
    expect(engine.exitSandbox()).toBeNull();
    engine.destroy();
  });

  it("cờ tường minh false cũng là legacy", () => {
    const engine = new GameEngine();
    setSandboxFlag("GT-001", false);
    const legacy = legacyFactory();
    engine.load(configFor("GT-001"), legacy.factory);
    expect(legacy.calls()).toBe(1);
    expect(engine.getSandboxSession()).toBeNull();
    engine.destroy();
  });

  it("legacy vẫn phát mọi event của engine và vẫn leo thang trợ giúp", () => {
    const engine = new GameEngine();
    const emitted: TelemetryEvent[] = [];
    engine.on("*", (e) => emitted.push(e));
    const legacy = legacyFactory();
    engine.load(configFor("GT-001"), legacy.factory);
    engine.start();
    for (let i = 0; i < 400; i++) {
      engine.advanceFrame(100);
    }
    const names = emitted.map((e) => e.event_name);
    expect(names).toContain("game_started");
    expect(names).toContain("hint_requested");
    engine.destroy();
  });

  it("RoundRunner không bật sandbox vẫn đóng dấu session_id/seq/player_id", () => {
    const runner = new RoundRunner({
      rounds: [
        {
          round_index: 0,
          content_pack: {},
          difficulty_params: { item_count: 1 },
        },
      ],
      sessionId: "S1",
      clock: createManualClock(0),
      sessionFactory: newLegacySession,
    });
    runner.startFirstRound();
    const events = runner.getAllTelemetry();
    expect(events.length).toBeGreaterThan(0);
    for (const event of events) {
      expect(event.session_id).toBe("S1");
      expect(typeof event.seq).toBe("number");
      expect(event.player_id).toBe("p1");
    }
    runner.destroy();
  });
});

describe("cờ sandbox bật: engine chạy qua SandboxSession", () => {
  it("không dựng session legacy; session là SandboxGameSession", () => {
    const { engine, legacyCalls } = buildSandboxEngine();
    expect(legacyCalls()).toBe(0);
    expect(engine.activeSession).toBeInstanceOf(SandboxGameSession);
    expect(engine.getSandboxSession()).toBe(engine.activeSession);
    engine.destroy();
  });

  it("không bao giờ thắng: mọi loại cử chỉ, nhiều lần, kể cả khung hình dài", () => {
    const { engine } = buildSandboxEngine();
    let won = 0;
    engine.onSessionWon = () => {
      won += 1;
    };
    const session = engine.getSandboxSession();
    const gestures: Gesture[] = [
      TAP,
      { type: "drop", fromX: 1, fromY: 1, toX: 50, toY: 50, timeMs: 2 },
      {
        type: "stroke",
        points: [
          { x: 1, y: 1 },
          { x: 5, y: 5 },
        ],
        timeMs: 3,
      },
      { type: "adjust", delta: 1, timeMs: 4 },
      { type: "commit", timeMs: 5 },
      { type: "commit", timeMs: 6, intent: "submit" },
      { type: "revert", timeMs: 7 },
    ];
    for (let round = 0; round < 20; round++) {
      for (const gesture of gestures) {
        const verdict = session?.dispatch(gesture);
        expect(verdict).toEqual({ valid: true, feedback: "none" });
        expect(engine.checkWinCondition()).toBe(false);
      }
      engine.advanceFrame(100);
    }
    expect(won).toBe(0);
    engine.destroy();
  });

  it("validateAction yên lặng với mọi hành động, kể cả hành động 'sai'", () => {
    const { engine } = buildSandboxEngine();
    const session = engine.getSandboxSession();
    for (const type of ["tap_option", "drop_item", "submit", "wrong", ""]) {
      expect(session?.validateAction({ type, data: null })).toBe(
        ACTION_QUIET_OK
      );
      expect(session?.validateAction({ type, data: { id: "x" } })).toBe(
        ACTION_QUIET_OK
      );
    }
    engine.destroy();
  });

  it("không thang trợ giúp: không hint, không đề nghị bỏ qua, không bàn tay ma", () => {
    const { engine, emitted } = buildSandboxEngine();
    let skipAvailable = 0;
    engine.onSkipAvailable = () => {
      skipAvailable += 1;
    };
    engine.start();
    for (let i = 0; i < 1200; i++) {
      engine.advanceFrame(100);
    }
    expect(skipAvailable).toBe(0);
    expect(engine.skipSuggested).toBe(false);
    expect(engine.demoGhostHand).toBeNull();
    expect(engine.actionHinted).toBe(false);
    expect(emitted.filter((e) => !e.event_name.startsWith("sandbox_"))).toEqual(
      []
    );
    engine.destroy();
  });

  it("engine chỉ phát sự kiện sử dụng: game_started, pause, resume, fps, lỗi asset đều bị chặn", () => {
    const { engine, emitted } = buildSandboxEngine();
    engine.start();
    engine.pause();
    engine.resume();
    engine.handleAssetLoadError("a.png");
    for (let i = 0; i < 400; i++) {
      engine.advanceFrame(100);
    }
    engine.emitEvent({ event_name: "game_completed", timestamp_ms: 1 });
    engine.emitEvent({ event_name: "answer_correct", timestamp_ms: 1 });
    expect(emitted).toEqual([]);
    engine.emitEvent({ event_name: "sandbox_action", timestamp_ms: 1 });
    expect(emitted.map((e) => e.event_name)).toEqual(["sandbox_action"]);
    engine.destroy();
  });

  it("telemetry của session: chỉ sandbox_action/sandbox_end, không định danh, không toạ độ", () => {
    const { engine, clock } = buildSandboxEngine();
    const session = engine.getSandboxSession();
    session?.dispatch(TAP);
    clock.advance(400);
    session?.dispatch({
      type: "stroke",
      points: [{ x: 3, y: 4 }],
      timeMs: 2,
    });
    session?.dispatch({ type: "tap", x: 999, y: 888, timeMs: 3 });
    clock.advance(600);
    const report = engine.exitSandbox();
    expect(report).toEqual({
      durationMs: 1000,
      actionCount: 3,
      toolCounts: { tap: 2, draw: 1 },
    });
    const events = engine.getSandboxSession()?.getTelemetry().events ?? [];
    expect(events.map((e) => e.event_name)).toEqual([
      "sandbox_action",
      "sandbox_action",
      "sandbox_action",
      "sandbox_end",
    ]);
    for (const event of events) {
      expect(event.session_id).toBeUndefined();
      expect(event.player_id).toBeUndefined();
      expect(event.seq).toBeUndefined();
    }
    expect(JSON.stringify(events)).not.toMatch(COORD_LEAK);
    expect(events[0]?.data).toEqual({ tool_kind: "tap" });
    expect(events[1]?.data).toEqual({ tool_kind: "draw" });
    expect(events[3]?.data).toEqual({
      duration_ms: 1000,
      action_count: 3,
      tool_kinds: "draw,tap",
    });
    engine.destroy();
  });

  it("exitSandbox chốt một lần: gọi lặp không phát thêm sandbox_end, thao tác muộn bị bỏ", () => {
    const { engine, clock } = buildSandboxEngine();
    const session = engine.getSandboxSession();
    session?.dispatch(TAP);
    clock.advance(100);
    const first = engine.exitSandbox();
    clock.advance(5000);
    session?.dispatch(TAP);
    const second = engine.exitSandbox();
    expect(second).toEqual(first);
    const names = session?.getTelemetry().events.map((e) => e.event_name);
    expect(names).toEqual(["sandbox_action", "sandbox_end"]);
    engine.destroy();
  });

  it("giới hạn thời gian phụ huynh: báo đúng một lần ở đúng ngưỡng, chốt phiên", () => {
    const { engine, clock } = buildSandboxEngine({
      sandbox_max_duration_ms: 60_000,
    });
    let limitCalls = 0;
    engine.onSandboxTimeLimit = () => {
      limitCalls += 1;
    };
    clock.advance(59_999);
    engine.advanceFrame(16);
    expect(limitCalls).toBe(0);
    expect(engine.getSandboxSession()?.getTelemetry().end_time_ms).toBe(
      undefined
    );
    clock.advance(1);
    engine.advanceFrame(16);
    expect(limitCalls).toBe(1);
    clock.advance(10_000);
    engine.advanceFrame(16);
    engine.advanceFrame(16);
    expect(limitCalls).toBe(1);
    const names = engine
      .getSandboxSession()
      ?.getTelemetry()
      .events.map((e) => e.event_name);
    expect(names).toEqual(["sandbox_end"]);
    expect(engine.exitSandbox()?.durationMs).toBe(60_000);
    engine.destroy();
  });

  it("hết giờ trước khung hình kế: cử chỉ trong khe đó không được đếm", () => {
    const { engine, clock } = buildSandboxEngine({
      sandbox_max_duration_ms: 1000,
    });
    const session = engine.getSandboxSession();
    session?.dispatch(TAP);
    clock.advance(1000);
    session?.dispatch(TAP);
    session?.dispatch({ type: "stroke", points: [], timeMs: 2 });
    expect(session?.getUsageReport().actionCount).toBe(1);
    engine.advanceFrame(16);
    expect(session?.isEnded()).toBe(true);
    engine.destroy();
  });

  it("thoát sau ngưỡng nhưng trước khung hình kế: không báo hết giờ muộn", () => {
    const { engine, clock } = buildSandboxEngine({
      sandbox_max_duration_ms: 1000,
    });
    let limitCalls = 0;
    engine.onSandboxTimeLimit = () => {
      limitCalls += 1;
    };
    clock.advance(1500);
    engine.exitSandbox();
    engine.advanceFrame(16);
    engine.advanceFrame(16);
    expect(limitCalls).toBe(0);
    engine.destroy();
  });

  it("không đặt giới hạn thì không bao giờ hết giờ", () => {
    const { engine, clock } = buildSandboxEngine();
    let limitCalls = 0;
    engine.onSandboxTimeLimit = () => {
      limitCalls += 1;
    };
    clock.advance(1e9);
    engine.advanceFrame(16);
    expect(limitCalls).toBe(0);
    expect(engine.getSandboxSession()?.getTelemetry().end_time_ms).toBe(
      undefined
    );
    engine.destroy();
  });

  it("giới hạn hỏng (0, âm, NaN, vô hạn) bị từ chối thay vì thành 'không giới hạn'", () => {
    for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      setSandboxFlag("GT-001", true);
      const engine = new GameEngine();
      expect(() =>
        engine.load(
          configFor("GT-001", { sandbox_max_duration_ms: bad }),
          legacyFactory().factory
        )
      ).toThrow(RangeError);
      engine.destroy();
    }
  });

  it("gợi ý ý tưởng: bỏ qua thì không hiện lại trong phiên", () => {
    const { engine } = buildSandboxEngine({ sandbox_ideas: ["a", "b"] });
    const ideas = engine.getSandboxSession()?.ideas;
    expect(ideas?.next()).toBe("a");
    ideas?.dismiss("a");
    expect(ideas?.next()).toBe("b");
    ideas?.dismiss("b");
    expect(ideas?.next()).toBeNull();
    engine.destroy();
  });

  it("nạp lại level (load) dựng phiên mới, đặt lại cờ hết giờ", () => {
    const { engine, clock } = buildSandboxEngine({
      sandbox_max_duration_ms: 1000,
    });
    let limitCalls = 0;
    engine.onSandboxTimeLimit = () => {
      limitCalls += 1;
    };
    clock.advance(1000);
    engine.advanceFrame(16);
    expect(limitCalls).toBe(1);
    engine.load(
      configFor("GT-001", { sandbox_max_duration_ms: 1000 }),
      legacyFactory().factory
    );
    clock.advance(1000);
    engine.advanceFrame(16);
    expect(limitCalls).toBe(2);
    engine.destroy();
  });

  it("đường input ngữ nghĩa: dispatchInput đếm công cụ ẩn danh theo verb", () => {
    const { engine } = buildSandboxEngine();
    const tap = engine.dispatchInput(createTapEvent("p1", { x: 3, y: 4 }, 1));
    expect(tap).toEqual({ status: "dispatched", verdict: ACTION_QUIET_OK });
    engine.dispatchInput({
      verb: "draw",
      playerId: "p1",
      source: "touch",
      confidence: 1,
      timeMs: 2,
      points: [{ x: 1, y: 1 }],
    });
    expect(engine.exitSandbox()?.toolCounts).toEqual({ tap: 1, draw: 1 });
    engine.destroy();
  });

  it("toolKindOfGesture phủ đủ sáu verb legacy", () => {
    const kinds = [
      TAP,
      { type: "drop", fromX: 0, fromY: 0, toX: 1, toY: 1, timeMs: 0 },
      { type: "stroke", points: [], timeMs: 0 },
      { type: "adjust", delta: 1, timeMs: 0 },
      { type: "commit", timeMs: 0 },
      { type: "revert", timeMs: 0 },
    ] satisfies Gesture[];
    expect(kinds.map(toolKindOfGesture)).toEqual([
      "tap",
      "drag",
      "draw",
      "adjust",
      "commit",
      "revert",
    ]);
  });
});

describe("ca âm: template sandbox KHÔNG thể thắng/thua trên cả 38 template", () => {
  const codes = Object.keys(FIXTURES_BY_CODE);

  it("có 38 template để thử", () => {
    expect(codes).toHaveLength(38);
  });

  it("bật cờ cho từng template: không thắng, không đúng/sai, không hint, không sự kiện lạ", () => {
    for (const code of codes) {
      setSandboxFlag(code, true);
      const engine = new GameEngine();
      engine.clock = createManualClock(0);
      const emitted: TelemetryEvent[] = [];
      engine.on("*", (e) => emitted.push(e));
      let legacyCalls = 0;
      let won = 0;
      engine.onSessionWon = () => {
        won += 1;
      };
      engine.load(configFor(code), () => {
        legacyCalls += 1;
        throw new Error(`session legacy ${code} không được dựng`);
      });
      expect(legacyCalls).toBe(0);
      const session = engine.getSandboxSession();
      expect(session, code).not.toBeNull();
      engine.start();
      for (let i = 0; i < 300; i++) {
        engine.advanceFrame(100);
        const verdict = session?.dispatch(TAP);
        expect(verdict?.feedback, code).toBe("none");
        expect(verdict?.valid, code).toBe(true);
      }
      expect(engine.checkWinCondition(), code).toBe(false);
      expect(won, code).toBe(0);
      expect(emitted, code).toEqual([]);
      expect(engine.skipSuggested, code).toBe(false);
      engine.destroy();
    }
  });
});

describe("RoundRunner chế độ sandbox", () => {
  function sandboxRunner(
    extra: Partial<RoundRunnerOptions> = {},
    clock: ManualClock = createManualClock(0)
  ): { readonly runner: RoundRunner; readonly factoryCalls: () => number } {
    let calls = 0;
    const runner = new RoundRunner({
      rounds: [
        {
          round_index: 0,
          content_pack: {},
          difficulty_params: { item_count: 1, allow_retry: false },
        },
      ],
      sessionId: "S-DINH-DANH",
      clock,
      sandbox: {},
      sessionFactory: () => {
        calls += 1;
        throw new Error("sessionFactory legacy không được gọi");
      },
      ...extra,
    });
    return { runner, factoryCalls: () => calls };
  }

  it("bỏ qua sessionFactory, mỗi vòng là SandboxGameSession", () => {
    const { runner, factoryCalls } = sandboxRunner();
    runner.startFirstRound();
    expect(factoryCalls()).toBe(0);
    expect(runner.getCurrentSession()).toBeInstanceOf(SandboxGameSession);
    expect(runner.isCurrentRoundWon()).toBe(false);
    runner.destroy();
  });

  it("allow_retry=false không biến thao tác thành vòng bị bỏ qua; không có answer_*", () => {
    const { runner } = sandboxRunner();
    runner.startFirstRound();
    const verdict = runner.handleAction({ type: "anything", data: null });
    expect(verdict).toEqual({ valid: true, feedback: "none" });
    expect(runner.isRetryDisallowed()).toBe(false);
    runner.recordAnswerVerdict(false);
    runner.recordAnswerVerdict(true);
    expect(runner.getState().roundsSkipped).toBe(0);
    expect(
      runner.getAllTelemetry().filter((e) => e.event_name.startsWith("answer_"))
    ).toEqual([]);
    runner.destroy();
  });

  it("telemetry chỉ còn sandbox_*, không session_id/seq/player_id dù có sessionId", () => {
    const clock = createManualClock(0);
    const { runner } = sandboxRunner({ playerId: "kid-1" }, clock);
    runner.startFirstRound();
    const session = sandboxSessionOf(runner);
    session.dispatch(TAP);
    clock.advance(250);
    runner.recordExternalEvent({ event_name: "fps_sample", timestamp_ms: 1 });
    runner.recordExternalEvent({
      event_name: "hint_requested",
      timestamp_ms: 1,
    });
    runner.recordExternalEvent({
      event_name: "sandbox_action",
      timestamp_ms: 1,
      data: { tool_kind: "ngoai" },
    });
    runner.skipCurrentRound("user");
    const events = runner.getAllTelemetry();
    expect(events.map((e) => e.event_name)).toEqual([
      "sandbox_action",
      "sandbox_action",
      "sandbox_end",
    ]);
    for (const event of events) {
      expect(event.session_id).toBeUndefined();
      expect(event.seq).toBeUndefined();
      expect(event.player_id).toBeUndefined();
    }
    expect(JSON.stringify(events)).not.toMatch(IDENTITY_LEAK);
    runner.destroy();
  });

  it("giới hạn thời gian phụ huynh truyền xuống phiên", () => {
    const clock = createManualClock(0);
    const { runner } = sandboxRunner(
      { sandbox: { maxDurationMs: 5000 } },
      clock
    );
    runner.startFirstRound();
    const session = sandboxSessionOf(runner);
    clock.advance(4999);
    expect(session.isTimeLimitReached()).toBe(false);
    clock.advance(1);
    expect(session.isTimeLimitReached()).toBe(true);
    runner.destroy();
  });

  it("GameEngine.load({ sandbox_session }) dùng chung đúng 1 phiên và 1 đồng hồ với RoundRunner", () => {
    const clock = createManualClock(1000);
    setSandboxFlag("GT-001", true);
    const { runner } = sandboxRunner(
      {
        sandbox: { maxDurationMs: 5000, ideas: ["vẽ cây"] },
        rounds: [
          {
            round_index: 0,
            content_pack: {},
            difficulty_params: { item_count: 1 },
          },
          {
            round_index: 1,
            content_pack: {},
            difficulty_params: { item_count: 1 },
          },
        ],
      },
      clock
    );
    expect(runner.getState().roundsTotal).toBe(1);
    runner.startFirstRound();
    const runnerSession = sandboxSessionOf(runner);

    const engine = new GameEngine();
    engine.clock = clock;
    let limitCalls = 0;
    engine.onSandboxTimeLimit = () => {
      limitCalls += 1;
    };
    engine.load(configFor("GT-001", { sandbox_session: runnerSession }), () => {
      throw new Error("sessionFactory legacy không được gọi");
    });
    expect(engine.getSandboxSession()).toBe(runnerSession);

    engine.dispatchInput(createTapEvent("p1", { x: 12, y: 34 }, 1));
    const midEvents = runner.getAllTelemetry();
    expect(midEvents.map((e) => e.event_name)).toEqual(["sandbox_action"]);

    clock.advance(5000);
    engine.advanceFrame(16);
    expect(limitCalls).toBe(1);
    expect(runnerSession.isEnded()).toBe(true);
    expect(runner.getAllTelemetry().map((e) => e.event_name)).toEqual([
      "sandbox_action",
      "sandbox_end",
    ]);

    expect(runner.skipCurrentRound("user")).toBe(false);
    expect(runner.getState().isFinished).toBe(true);
    engine.destroy();
    runner.destroy();
  });
});
