import { describe, expect, it } from "vitest";
import {
  createManualClock,
  isSandboxEvent,
  RoundRunner,
  SANDBOX_EVENT_PREFIX,
  SandboxIdeas,
  SandboxSession,
} from "#src/index";

const SCORING_KEYS = /correct|wrong|score|win|valid/;

describe("sandbox / free-play (engine-kernel 5.1)", () => {
  it("không có điều kiện thắng, không điểm, không phản hồi sai", () => {
    const clock = createManualClock(1000);
    const session = new SandboxSession({ clock });
    session.recordAction("brush");
    expect(session.checkWinCondition()).toBe(false);
    expect(session.validateAction({ type: "anything", data: null })).toEqual({
      valid: true,
      feedback: "none",
    });
    const names = session.getTelemetry().events.map((e) => e.event_name);
    expect(names).toEqual(["sandbox_action"]);
  });

  it("chỉ phát sự kiện sử dụng ẩn danh, không đúng/sai, không định danh", () => {
    const clock = createManualClock(0);
    const session = new SandboxSession({ clock });
    session.recordAction("brush");
    clock.advance(500);
    session.recordAction("stamp");
    session.recordAction("brush");
    clock.advance(1500);
    session.completeSession();
    const events = session.getTelemetry().events;
    expect(events.map((e) => e.event_name)).toEqual([
      "sandbox_action",
      "sandbox_action",
      "sandbox_action",
      "sandbox_end",
    ]);
    for (const event of events) {
      expect(event.player_id).toBeUndefined();
      expect(event.session_id).toBeUndefined();
      const keys = Object.keys(event.data ?? {}).join(",");
      expect(keys).not.toMatch(SCORING_KEYS);
    }
    expect(events.at(-1)?.data).toEqual({
      duration_ms: 2000,
      action_count: 3,
      tool_kinds: "brush,stamp",
    });
    expect(session.getUsageReport()).toEqual({
      durationMs: 2000,
      actionCount: 3,
      toolCounts: { brush: 2, stamp: 1 },
    });
  });

  it("không kết thúc cưỡng bức; chỉ hết giờ phụ huynh đặt mới báo", () => {
    const clock = createManualClock(0);
    const session = new SandboxSession({ clock, maxDurationMs: 60_000 });
    clock.advance(59_999);
    expect(session.isTimeLimitReached()).toBe(false);
    clock.advance(1);
    expect(session.isTimeLimitReached()).toBe(true);
    const free = new SandboxSession({ clock });
    clock.advance(10_000_000);
    expect(free.isTimeLimitReached()).toBe(false);
  });

  it("gợi ý bị bỏ qua không xuất hiện lại trong phiên", () => {
    const ideas = new SandboxIdeas(["a", "b"]);
    expect(ideas.next()).toBe("a");
    ideas.dismiss("a");
    expect(ideas.next()).toBe("b");
    ideas.dismiss("b");
    expect(ideas.next()).toBeNull();
  });
});

describe("sandbox: phiên đã chốt và giới hạn phụ huynh (engine-kernel 5.1)", () => {
  it("thao tác sau completeSession bị bỏ, sandbox_end là sự kiện cuối và chỉ một lần", () => {
    const clock = createManualClock(0);
    const session = new SandboxSession({ clock });
    session.recordAction("brush");
    clock.advance(100);
    session.completeSession();
    clock.advance(900);
    session.recordAction("brush");
    session.completeSession();
    expect(session.getTelemetry().events.map((e) => e.event_name)).toEqual([
      "sandbox_action",
      "sandbox_end",
    ]);
    expect(session.getUsageReport()).toEqual({
      durationMs: 100,
      actionCount: 1,
      toolCounts: { brush: 1 },
    });
  });

  it("hết giới hạn phụ huynh mà lớp nhúng chưa chốt: thao tác muộn vẫn bị bỏ, không đếm", () => {
    const clock = createManualClock(0);
    const session = new SandboxSession({ clock, maxDurationMs: 1000 });
    clock.advance(999);
    session.recordAction("brush");
    expect(session.isEnded()).toBe(false);
    clock.advance(1);
    session.recordAction("stamp");
    clock.advance(5000);
    session.recordAction("brush");
    expect(session.getUsageReport()).toEqual({
      durationMs: 6000,
      actionCount: 1,
      toolCounts: { brush: 1 },
    });
    expect(session.getTelemetry().events.map((e) => e.event_name)).toEqual([
      "sandbox_action",
    ]);
    session.completeSession();
    expect(session.isEnded()).toBe(true);
  });

  it("giới hạn hỏng bị từ chối (fail closed), giới hạn hợp lệ nhỏ nhất là 1", () => {
    const clock = createManualClock(0);
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => new SandboxSession({ clock, maxDurationMs: bad })).toThrow(
        RangeError
      );
    }
    const one = new SandboxSession({ clock, maxDurationMs: 1 });
    expect(one.isTimeLimitReached()).toBe(false);
    clock.advance(1);
    expect(one.isTimeLimitReached()).toBe(true);
  });

  it("isSandboxEvent chỉ nhận tiền tố sandbox_", () => {
    expect(SANDBOX_EVENT_PREFIX).toBe("sandbox_");
    expect(isSandboxEvent("sandbox_action")).toBe(true);
    expect(isSandboxEvent("sandbox_end")).toBe(true);
    expect(isSandboxEvent("sandbox")).toBe(false);
    expect(isSandboxEvent("game_sandbox_action")).toBe(false);
    expect(isSandboxEvent("answer_correct")).toBe(false);
  });
});

describe("RoundRunner sandbox (engine-kernel 5.1)", () => {
  function build(sandbox: boolean | undefined, sessionId: string | null) {
    const clock = createManualClock(0);
    let session: SandboxSession | null = null;
    const runner = new RoundRunner<SandboxSession>({
      rounds: [
        {
          round_index: 0,
          content_pack: {},
          difficulty_params: { item_count: 1, allow_retry: false },
        },
      ],
      clock,
      sessionId,
      sandbox,
      sessionFactory: () => {
        session = new SandboxSession({ clock });
        return session;
      },
    });
    runner.startFirstRound();
    return { runner, clock, getSession: () => session };
  }

  it("bật cờ: dòng telemetry chỉ còn sandbox_*, không đóng dấu định danh", () => {
    const { runner, getSession } = build(true, "S1");
    getSession()?.recordAction("brush");
    runner.recordAnswerVerdict(false);
    runner.recordExternalEvent({
      event_name: "hint_requested",
      timestamp_ms: 0,
    });
    // Sự kiện ngoài sandbox_ bị bỏ ngay ở cửa vào: không đếm gợi ý.
    expect(runner.getState().hintCountTotal).toBe(0);
    runner.skipCurrentRound("user");
    const events = runner.getAllTelemetry();
    expect(events.map((e) => e.event_name)).toEqual([
      "sandbox_action",
      "sandbox_end",
    ]);
    for (const event of events) {
      expect(event.session_id).toBeUndefined();
      expect(event.seq).toBeUndefined();
      expect(event.player_id).toBeUndefined();
    }
  });

  it("bật cờ: allow_retry=false không bỏ qua vòng khi hành động không hợp lệ", () => {
    const { runner } = build(true, null);
    expect(runner.isRetryDisallowed()).toBe(false);
  });

  it("cờ tắt/thiếu: hành vi cũ (đóng dấu, luật thử lại, answer_*)", () => {
    for (const flag of [false, undefined]) {
      const { runner } = build(flag, "S2");
      expect(runner.isRetryDisallowed()).toBe(true);
      runner.recordAnswerVerdict(false);
      const names = runner.getAllTelemetry().map((e) => e.event_name);
      expect(names).toContain("round_started");
      expect(names).toContain("answer_incorrect");
      for (const event of runner.getAllTelemetry()) {
        expect(event.session_id).toBe("S2");
        expect(event.player_id).toBe("p1");
      }
    }
  });
});
