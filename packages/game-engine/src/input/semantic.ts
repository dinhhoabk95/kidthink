import {
  type ActionResult,
  type InputEvent,
  type InputEventOf,
  InputGate,
  type InputGateOptions,
  type InputRejectionReason,
  type InputVerb,
} from "@mindkid/kernel";
import type { Gesture, PlayVerb } from "../interaction.js";

/**
 * Adapter giữa `Gesture` (6 verb legacy của 38 template) và `InputEvent`
 * ngữ nghĩa của kernel (engine-kernel 4.1). Đường cũ vẫn chạy `Gesture`; đường
 * mới đi `InputEvent` rồi hạ về `Gesture` cho session legacy.
 *
 *   tap -> tap · drop -> drag · stroke -> draw
 *   adjust / commit / revert -> gesture (name = tên verb cũ)
 */

export function gestureToInputEvent(
  gesture: Gesture,
  playerId: string
): InputEvent {
  const base = {
    playerId,
    source: "touch",
    confidence: 1,
    timeMs: gesture.timeMs,
  } as const;
  switch (gesture.type) {
    case "tap":
      return { ...base, verb: "tap", x: gesture.x, y: gesture.y };
    case "drop":
      return {
        ...base,
        verb: "drag",
        from: { x: gesture.fromX, y: gesture.fromY },
        to: { x: gesture.toX, y: gesture.toY },
      };
    case "stroke":
      return { ...base, verb: "draw", points: gesture.points };
    case "adjust":
      return { ...base, verb: "gesture", name: "adjust", value: gesture.delta };
    case "commit":
      return gesture.intent === undefined
        ? { ...base, verb: "gesture", name: "commit" }
        : { ...base, verb: "gesture", name: "commit", detail: gesture.intent };
    case "revert":
      return { ...base, verb: "gesture", name: "revert" };
    default:
      return assertNever(gesture);
  }
}

function assertNever(value: never): never {
  throw new Error(`Gesture không hỗ trợ: ${JSON.stringify(value)}`);
}

function gestureFromNamed(event: InputEventOf<"gesture">): Gesture | null {
  switch (event.name) {
    case "adjust":
      return event.value === undefined
        ? null
        : { type: "adjust", delta: event.value, timeMs: event.timeMs };
    case "commit":
      return event.detail === undefined
        ? { type: "commit", timeMs: event.timeMs }
        : { type: "commit", timeMs: event.timeMs, intent: event.detail };
    case "revert":
      return { type: "revert", timeMs: event.timeMs };
    default:
      return null;
  }
}

/** Hạ `InputEvent` về `Gesture` cho session legacy; `null` = session legacy không hiểu. */
export function inputEventToGesture(event: InputEvent): Gesture | null {
  switch (event.verb) {
    case "tap":
      return { type: "tap", x: event.x, y: event.y, timeMs: event.timeMs };
    case "drag":
      return {
        type: "drop",
        fromX: event.from.x,
        fromY: event.from.y,
        toX: event.to.x,
        toY: event.to.y,
        timeMs: event.timeMs,
      };
    case "draw":
      return { type: "stroke", points: event.points, timeMs: event.timeMs };
    case "gesture":
      return gestureFromNamed(event);
    default:
      return null;
  }
}

const INPUT_VERBS_OF_PLAY_VERB: Readonly<Record<PlayVerb, InputVerb>> = {
  tap: "tap",
  drop: "drag",
  stroke: "draw",
  adjust: "gesture",
  commit: "gesture",
  revert: "gesture",
};

/** Verb ngữ nghĩa tương ứng danh sách `input.verbs` legacy (khử trùng, giữ thứ tự). */
export function inputVerbsOfPlayVerbs(
  verbs: readonly PlayVerb[]
): readonly InputVerb[] {
  const out: InputVerb[] = [];
  for (const verb of verbs) {
    const mapped = INPUT_VERBS_OF_PLAY_VERB[verb];
    if (!out.includes(mapped)) {
      out.push(mapped);
    }
  }
  return out;
}

/** Phần của session mà đường input ngữ nghĩa cần. */
export interface InputTargetSession {
  dispatch?(gesture: Gesture): ActionResult | undefined;
}

export type InputDispatchOutcome =
  | {
      readonly status: "dispatched";
      readonly verdict: ActionResult | undefined;
    }
  | {
      readonly status: "ignored";
      readonly reason: InputRejectionReason | "unmappable" | "input-closed";
    };

export type SessionInputGateOptions = Pick<
  InputGateOptions,
  "declaredVerbs" | "minConfidence" | "isPlayerActive" | "fallbackAfter"
>;

export function createInputGate(options: SessionInputGateOptions): InputGate {
  return new InputGate(options);
}

/**
 * Đưa một `InputEvent` qua cổng (verb khai báo, tin cậy, lượt) rồi vào session
 * legacy. Bị bỏ qua thì không đụng session: không phản hồi, không phạt.
 */
export function dispatchInputEvent(
  session: InputTargetSession,
  gate: InputGate,
  event: InputEvent
): InputDispatchOutcome {
  const decision = gate.check(event);
  if (!decision.accepted) {
    return { status: "ignored", reason: decision.reason };
  }
  const gesture = inputEventToGesture(decision.event);
  if (!(gesture && session.dispatch)) {
    return { status: "ignored", reason: "unmappable" };
  }
  return { status: "dispatched", verdict: session.dispatch(gesture) };
}
