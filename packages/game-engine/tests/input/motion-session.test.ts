import { describe, expect, it } from "vitest";
import {
  EMPTY_REJECTION_STREAK,
  LOW_CONFIDENCE_STREAK_LIMIT,
  recordGestureOutcome,
  resolveMotionMode,
} from "#src/input/motion-mode";
import {
  createMotionSession,
  EVENT_COOLDOWN_MS,
} from "#src/input/motion-session";
import { toleranceForProfile } from "#src/input/motion-tolerance";
import type { MotionEvent, PoseFrame } from "#src/input/motion-types";
import {
  armsUp,
  buildSkeleton,
  FRAME_INTERVAL_MS,
  steppingInPlace,
  waving,
} from "./fixtures/pose-fixtures";

const TOLERANCE = toleranceForProfile("young-preschool");

describe("input-motion: chọn kênh camera / offscreen", () => {
  it("mặc định tắt: chưa được phụ huynh bật thì offscreen và không xin quyền", () => {
    const decision = resolveMotionMode({
      parentEnabled: false,
      permission: "prompt",
    });
    expect(decision).toEqual({
      mode: "offscreen",
      reason: "parent-has-not-enabled",
      mayRequestPermission: false,
    });
  });

  it("phụ huynh bật + trình duyệt từ chối -> offscreen, không xin lại", () => {
    expect(
      resolveMotionMode({ parentEnabled: true, permission: "denied" })
    ).toEqual({
      mode: "offscreen",
      reason: "permission-denied",
      mayRequestPermission: false,
    });
  });

  it("thiết bị không có camera -> offscreen", () => {
    expect(
      resolveMotionMode({ parentEnabled: true, permission: "unavailable" }).mode
    ).toBe("offscreen");
  });

  it("chỉ sau khi phụ huynh bật mới được xin quyền trình duyệt", () => {
    expect(
      resolveMotionMode({ parentEnabled: true, permission: "prompt" })
    ).toEqual({ mode: "camera", reason: null, mayRequestPermission: true });
    expect(
      resolveMotionMode({ parentEnabled: true, permission: "granted" })
    ).toEqual({ mode: "camera", reason: null, mayRequestPermission: false });
  });

  it("forceOffscreen thắng cả khi đã có quyền", () => {
    expect(
      resolveMotionMode({
        parentEnabled: true,
        permission: "granted",
        forceOffscreen: true,
      }).mode
    ).toBe("offscreen");
  });
});

describe("input-motion: thích ứng khi tin cậy thấp", () => {
  it(`${LOW_CONFIDENCE_STREAK_LIMIT} lần loại liên tiếp -> đề nghị đổi kênh`, () => {
    let streak = EMPTY_REJECTION_STREAK;
    const advices: string[] = [];
    for (let i = 0; i < LOW_CONFIDENCE_STREAK_LIMIT; i += 1) {
      const outcome = recordGestureOutcome(streak, false);
      streak = outcome.streak;
      advices.push(outcome.advice);
    }
    expect(advices).toEqual(["none", "none", "offer-offscreen-or-relax"]);
    expect(streak).toEqual(EMPTY_REJECTION_STREAK);
  });

  it("một lần nhận được cử chỉ thì chuỗi bắt đầu lại", () => {
    let streak = recordGestureOutcome(EMPTY_REJECTION_STREAK, false).streak;
    streak = recordGestureOutcome(streak, false).streak;
    expect(recordGestureOutcome(streak, true).streak).toEqual(
      EMPTY_REJECTION_STREAK
    );
  });
});

function frameAt(index: number, landmarks = armsUp()): PoseFrame {
  return { timestampMs: index * FRAME_INTERVAL_MS, landmarks };
}

describe("input-motion: phiên nhận dạng", () => {
  it("giơ hai tay phát sự kiện pose arms-up có confidence và không kèm landmark", () => {
    const events: MotionEvent[] = [];
    const session = createMotionSession(TOLERANCE, {
      onEvent: (event) => events.push(event),
    });
    session.feed(frameAt(0));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ verb: "pose", name: "arms-up" });
    expect(Object.keys(events[0] ?? {}).sort()).toEqual([
      "confidence",
      "name",
      "verb",
    ]);
  });

  it("không phát lặp một cử chỉ trong thời gian chờ", () => {
    const events: MotionEvent[] = [];
    const session = createMotionSession(TOLERANCE, {
      onEvent: (event) => events.push(event),
    });
    const frameCount = Math.floor(EVENT_COOLDOWN_MS / FRAME_INTERVAL_MS);
    for (let i = 0; i < frameCount; i += 1) {
      session.feed(frameAt(i));
    }
    expect(events).toHaveLength(1);
  });

  it("bước tại chỗ và vẫy tay đi qua cùng phiên", () => {
    const names: string[] = [];
    const session = createMotionSession(TOLERANCE, {
      onEvent: (event) => names.push(`${event.verb}:${event.name}`),
    });
    for (const frame of steppingInPlace()) {
      session.feed(frame);
    }
    const offset = 20;
    for (const frame of waving()) {
      session.feed({
        ...frame,
        timestampMs: frame.timestampMs + offset * FRAME_INTERVAL_MS,
      });
    }
    expect(names).toContain("step:in-place");
    expect(names).toContain("gesture:wave");
  });

  it("bộ đệm landmark bị cắt theo cửa sổ và xoá sạch khi dừng", () => {
    const session = createMotionSession(TOLERANCE, {
      onEvent: () => undefined,
    });
    for (let i = 0; i < 60; i += 1) {
      session.feed(frameAt(i, buildSkeleton()));
    }
    const maxFrames = Math.ceil(TOLERANCE.windowMs / FRAME_INTERVAL_MS) + 1;
    expect(session.bufferedFrameCount()).toBeLessThanOrEqual(maxFrames);
    session.stop();
    expect(session.bufferedFrameCount()).toBe(0);
  });

  it("sau stop() không phát thêm sự kiện nào (tắt camera dừng ngay)", () => {
    const events: MotionEvent[] = [];
    const session = createMotionSession(TOLERANCE, {
      onEvent: (event) => events.push(event),
    });
    session.stop();
    session.feed(frameAt(0));
    expect(events).toEqual([]);
    expect(session.bufferedFrameCount()).toBe(0);
  });

  it("tin cậy thấp liên tục -> đề nghị chuyển offscreen, không phát sự kiện", () => {
    const events: MotionEvent[] = [];
    const advices: string[] = [];
    // Tin cậy thân ~0.55 vừa qua ngưỡng nhìn thấy nhưng confidence kết quả < 0.5.
    const dim = armsUp().map((point) => ({ ...point, visibility: 0.46 }));
    const session = createMotionSession(TOLERANCE, {
      onEvent: (event) => events.push(event),
      onAdvice: (advice) => advices.push(advice),
    });
    for (let i = 0; i < 12; i += 1) {
      session.feed({
        timestampMs: i * (EVENT_COOLDOWN_MS + 50),
        landmarks: dim,
      });
    }
    expect(events).toEqual([]);
    expect(advices).toContain("offer-offscreen-or-relax");
  });
});
