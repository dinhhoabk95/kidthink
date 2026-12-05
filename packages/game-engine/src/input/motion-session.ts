import { classifyMotionWindow } from "./motion-gestures.js";
import {
  type AdaptationAdvice,
  EMPTY_REJECTION_STREAK,
  type RejectionStreak,
  recordGestureOutcome,
} from "./motion-mode.js";
import type {
  GestureTolerance,
  MotionEvent,
  PoseFrame,
} from "./motion-types.js";

/**
 * Phiên nhận dạng vận động: nhận landmark từ bộ ước lượng chạy trên thiết bị (worker),
 * phát **chỉ** `MotionEvent` (verb, tên, confidence). Landmark nằm trong bộ đệm bộ nhớ
 * tối đa `windowMs` rồi bị bỏ; `stop()` xoá sạch. Không có đường nào ra mạng hay đĩa
 * (`BR-CDC-16`).
 */

export const MIN_ACCEPTED_CONFIDENCE = 0.5;
/** Một cử chỉ không được phát lại liên tục: chờ hết khoảng này mới phát lần nữa. */
export const EVENT_COOLDOWN_MS = 800;

export interface MotionSessionListener {
  readonly onEvent: (event: MotionEvent) => void;
  readonly onAdvice?: (advice: AdaptationAdvice) => void;
}

export interface MotionSession {
  readonly feed: (frame: PoseFrame) => void;
  readonly setTolerance: (tolerance: GestureTolerance) => void;
  readonly stop: () => void;
  /** Số khung đang giữ trong bộ nhớ (dùng để kiểm thử "không giữ lâu"). */
  readonly bufferedFrameCount: () => number;
}

export function createMotionSession(
  initialTolerance: GestureTolerance,
  listener: MotionSessionListener
): MotionSession {
  let tolerance = initialTolerance;
  let frames: PoseFrame[] = [];
  let streak: RejectionStreak = EMPTY_REJECTION_STREAK;
  let stopped = false;
  const lastEmittedAt = new Map<string, number>();

  function trim(now: number): void {
    frames = frames.filter(
      (frame) => now - frame.timestampMs <= tolerance.windowMs
    );
  }

  function handle(event: MotionEvent, now: number): void {
    const key = `${event.verb}:${event.name}`;
    const previous = lastEmittedAt.get(key);
    if (previous !== undefined && now - previous < EVENT_COOLDOWN_MS) {
      return;
    }
    const accepted = event.confidence >= MIN_ACCEPTED_CONFIDENCE;
    const outcome = recordGestureOutcome(streak, accepted);
    streak = outcome.streak;
    lastEmittedAt.set(key, now);
    if (accepted) {
      listener.onEvent(event);
    }
    if (outcome.advice !== "none") {
      listener.onAdvice?.(outcome.advice);
    }
  }

  return {
    feed(frame) {
      if (stopped) {
        return;
      }
      frames.push(frame);
      trim(frame.timestampMs);
      for (const event of classifyMotionWindow(frames, tolerance)) {
        handle(event, frame.timestampMs);
      }
    },
    setTolerance(next) {
      tolerance = next;
    },
    stop() {
      stopped = true;
      frames = [];
      lastEmittedAt.clear();
    },
    bufferedFrameCount() {
      return frames.length;
    },
  };
}
