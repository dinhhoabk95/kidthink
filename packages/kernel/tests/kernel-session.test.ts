import { describe, expect, it, vi } from "vitest";
import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  createManualClock,
  createManualLifecycle,
  createRng,
  type GameAction,
  KernelBaseSession,
  type KernelBaseSessionOptions,
  type Lifecycle,
  type RoundConfig,
  RoundRunner,
  type TelemetryEvent,
} from "#src/index";

/** Input thô của phiên thử: chạm vào một ô theo chỉ số. */
interface PickInput {
  readonly index: number;
}

/** Phiên đoán ô: ô đúng chọn bằng RNG tất định, thắng khi chọn trúng. */
class PickSession extends KernelBaseSession<PickInput> {
  private answer = 0;
  private readonly seed: number;

  constructor(options: KernelBaseSessionOptions, seed: number) {
    super(options);
    this.seed = seed;
  }

  setupEntities(): void {
    this.answer = createRng(this.seed).nextInt(4);
  }

  override toAction(input: PickInput): GameAction | null {
    return { type: "pick", data: input.index };
  }

  validateAction(a: GameAction): ActionResult {
    return a.data === this.answer ? ACTION_CORRECT : ACTION_RETRY;
  }

  override commit(action: GameAction): void {
    const correct = action.data === this.answer;
    this.recordEvent(correct ? "answer_correct" : "answer_incorrect", {
      index: action.data,
    });
    if (correct) {
      this.winSession();
    }
  }

  correctIndex(): number {
    return this.answer;
  }
}

function makeRounds(count: number): RoundConfig[] {
  return Array.from({ length: count }, (_, i) => ({
    round_index: i,
    content_pack: {},
    difficulty_params: { item_count: 4 },
  }));
}

interface Playthrough {
  readonly events: TelemetryEvent[];
  readonly sessions: PickSession[];
}

/** Chạy trọn level: mỗi vòng chạm sai một lần rồi chạm đúng, đồng hồ giả tiến 100ms/lượt. */
function playThrough(seed: number): Playthrough {
  const clock = createManualClock(1000);
  const sessions: PickSession[] = [];
  const runner = new RoundRunner<PickSession>({
    rounds: makeRounds(3),
    clock,
    sessionId: "s-1",
    playerId: "p1",
    layoutSeed: seed,
    sessionFactory: (_content, _difficulty, layoutSeed) => {
      const session = new PickSession(
        { sessionId: "inner", playerId: "p1", clock },
        layoutSeed
      );
      sessions.push(session);
      return session;
    },
  });
  runner.startFirstRound();
  for (let round = 0; round < 3; round++) {
    const session = runner.getCurrentSession();
    if (!session) {
      throw new Error("thiếu session");
    }
    const right = session.correctIndex();
    const wrong = (right + 1) % 4;
    clock.advance(100);
    runner.recordAnswerVerdict(
      session.dispatch({ index: wrong })?.valid === true
    );
    clock.advance(100);
    runner.recordAnswerVerdict(
      session.dispatch({ index: right })?.valid === true
    );
    runner.completeCurrentRound();
  }
  return { events: runner.getAllTelemetry(), sessions };
}

describe("kernel — chạy headless", () => {
  it("chạy hết vòng đời trong Node mà không cần đối tượng trình duyệt", () => {
    expect(typeof globalThis.window).toBe("undefined");
    expect(typeof globalThis.document).toBe("undefined");
    const { events } = playThrough(7);
    const names = events.map((e) => e.event_name);
    expect(names.filter((n) => n === "round_started")).toHaveLength(3);
    expect(names.filter((n) => n === "round_completed")).toHaveLength(3);
    // Mỗi vòng: một lần sai rồi một lần đúng. Recorder của session đánh `seq`
    // riêng từ 1 ở mỗi vòng; dedupe của runner KHÔNG được nhầm `seq` đó với
    // `data.seq` mà nuốt sự kiện của vòng 2, 3.
    expect(names.filter((n) => n === "answer_correct")).toHaveLength(3);
    expect(names.filter((n) => n === "answer_incorrect")).toHaveLength(3);
  });

  it("KHÔNG gọi Date.now / performance.now", () => {
    const dateSpy = vi.spyOn(Date, "now");
    const perfSpy = vi.spyOn(performance, "now");
    try {
      playThrough(11);
      expect(dateSpy).not.toHaveBeenCalled();
      expect(perfSpy).not.toHaveBeenCalled();
    } finally {
      dateSpy.mockRestore();
      perfSpy.mockRestore();
    }
  });
});

describe("kernel — phát lại tất định", () => {
  it("cùng seed + cùng input + cùng đồng hồ giả → telemetry giống hệt", () => {
    const a = playThrough(42).events;
    const b = playThrough(42).events;
    expect(a.length).toBeGreaterThan(0);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("khác seed cho đáp án khác (chứng tỏ seed có tác dụng)", () => {
    const a = playThrough(1).sessions.map((s) => s.correctIndex());
    const b = playThrough(2).sessions.map((s) => s.correctIndex());
    expect(a).not.toEqual(b);
  });
});

describe("kernel — telemetry có định danh", () => {
  it("mỗi sự kiện có session_id, seq tăng liên tục từ 1, player_id và ts từ đồng hồ inject", () => {
    const { events } = playThrough(5);
    events.forEach((event, i) => {
      expect(event.session_id).toBe("s-1");
      expect(event.player_id).toBe("p1");
      expect(event.seq).toBe(i + 1);
      expect(event.timestamp_ms).toBeGreaterThanOrEqual(1000);
      expect(event.timestamp_ms).toBeLessThan(1000 + 10_000);
    });
    const seqs = events.map((e) => e.seq);
    expect(new Set(seqs).size).toBe(seqs.length);
  });

  it("recorder của session tự có seq riêng tăng từ 1 và dùng đồng hồ inject", () => {
    const clock = createManualClock(500);
    const session = new PickSession(
      { sessionId: "x", playerId: "p2", clock },
      3
    );
    session.setupEntities();
    clock.advance(10);
    session.recordEvent("a");
    clock.advance(10);
    session.recordEvent("b");
    const { events, start_time_ms } = session.getTelemetry();
    expect(start_time_ms).toBe(500);
    expect(events.map((e) => [e.seq, e.timestamp_ms, e.player_id])).toEqual([
      [1, 510, "p2"],
      [2, 520, "p2"],
    ]);
  });
});

describe("kernel — pipeline ba bước", () => {
  it("input sau khi thắng bị bỏ qua và không phát telemetry hành động mới", () => {
    const clock = createManualClock(0);
    const session = new PickSession(
      { sessionId: "x", playerId: "p1", clock },
      9
    );
    session.setupEntities();
    expect(session.dispatch({ index: session.correctIndex() })).toBe(
      ACTION_CORRECT
    );
    expect(session.checkWinCondition()).toBe(true);
    const before = session.getTelemetry().events.length;
    expect(session.dispatch({ index: 0 })).toBe(ACTION_IGNORED);
    expect(session.getTelemetry().events).toHaveLength(before);
  });

  it("toAction trả null thì bỏ qua, commit chạy cả khi hành động sai", () => {
    const clock = createManualClock(0);
    const session = new PickSession(
      { sessionId: "x", playerId: "p1", clock },
      9
    );
    session.setupEntities();
    const wrong = (session.correctIndex() + 1) % 4;
    expect(session.dispatch({ index: wrong })).toBe(ACTION_RETRY);
    expect(session.getTelemetry().events.map((e) => e.event_name)).toEqual([
      "answer_incorrect",
    ]);
  });
});

describe("kernel — vòng đời inject", () => {
  it("trang ẩn tự pause, hiện lại tự resume; duration_ms trừ thời gian ẩn", () => {
    const clock = createManualClock(0);
    const lifecycle = createManualLifecycle();
    const runner = new RoundRunner<PickSession>({
      rounds: makeRounds(1),
      clock,
      lifecycle,
      sessionId: "s",
      sessionFactory: (_c, _d, seed) =>
        new PickSession({ sessionId: "i", playerId: "p1", clock }, seed),
    });
    runner.startFirstRound();
    clock.advance(300);
    lifecycle.setVisible(false);
    clock.advance(5000);
    lifecycle.setVisible(true);
    clock.advance(200);
    runner.completeCurrentRound();
    const completed = runner
      .getAllTelemetry()
      .find((e) => e.event_name === "round_completed");
    expect(completed?.data?.duration_ms).toBe(500);
  });

  it("destroy huỷ đăng ký vòng đời", () => {
    const clock = createManualClock(0);
    const lifecycle = createManualLifecycle();
    let subscribed = 0;
    const counting: Lifecycle = {
      state: () => lifecycle.state(),
      subscribe(listener) {
        subscribed++;
        const off = lifecycle.subscribe(listener);
        return () => {
          subscribed--;
          off();
        };
      },
    };
    const runner = new RoundRunner<PickSession>({
      rounds: makeRounds(1),
      clock,
      lifecycle: counting,
      sessionId: "s",
      sessionFactory: (_c, _d, seed) =>
        new PickSession({ sessionId: "i", playerId: "p1", clock }, seed),
    });
    expect(subscribed).toBe(1);
    runner.startFirstRound();
    runner.destroy();
    expect(subscribed).toBe(0);
  });
});

describe("kernel — telemetry legacy (sessionId null)", () => {
  it("sessionId null giữ hình dạng sự kiện cũ, không đóng dấu", () => {
    const clock = createManualClock(0);
    const runner = new RoundRunner<PickSession>({
      rounds: makeRounds(1),
      clock,
      sessionId: null,
      sessionFactory: (_c, _d, seed) =>
        new PickSession({ sessionId: "i", playerId: "p1", clock }, seed),
    });
    runner.startFirstRound();
    const started = runner
      .getAllTelemetry()
      .find((e) => e.event_name === "round_started");
    expect(started).toBeDefined();
    expect(started?.session_id).toBeUndefined();
    expect(started?.seq).toBeUndefined();
    expect(started?.player_id).toBeUndefined();
    runner.destroy();
  });
});
