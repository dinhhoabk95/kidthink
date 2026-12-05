import { clampConfidence, type InputEvent } from "@mindkid/kernel";
import type { MotionEvent, StepName } from "./motion-types.js";

/**
 * Cầu nối `MotionEvent` (bộ phân loại camera trên thiết bị) sang `InputEvent`
 * chuẩn của `@mindkid/kernel` (`child-safety-privacy` 4.3 + `engine-kernel` 4.1).
 * Mốc thời gian `timestampMs` được truyền vào từ bên ngoài (không gọi `Date.now()`).
 */

export interface MotionToInputOptions {
  readonly playerId: string;
  readonly timestampMs: number;
  /** Chân dùng cho `step` khi tên bước là `"in-place"`; mặc định `"left"`. */
  readonly stepFoot?: "left" | "right";
}

export function resolveStepFoot(
  name: StepName,
  preferredFoot?: "left" | "right"
): "left" | "right" {
  if (preferredFoot) {
    return preferredFoot;
  }
  switch (name) {
    case "in-place":
      return "left";
    default: {
      const exhaustive: never = name;
      return exhaustive;
    }
  }
}

export function motionEventToInputEvent(
  event: MotionEvent,
  options: MotionToInputOptions
): InputEvent {
  const confidence = clampConfidence(event.confidence);
  switch (event.verb) {
    case "pose":
      return {
        verb: "pose",
        pose: event.name,
        playerId: options.playerId,
        source: "camera",
        confidence,
        timeMs: options.timestampMs,
      };
    case "gesture":
      return {
        verb: "gesture",
        name: event.name,
        playerId: options.playerId,
        source: "camera",
        confidence,
        timeMs: options.timestampMs,
      };
    case "step":
      return {
        verb: "step",
        foot: resolveStepFoot(event.name, options.stepFoot),
        playerId: options.playerId,
        source: "camera",
        confidence,
        timeMs: options.timestampMs,
      };
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}
