/**
 * Sự kiện input ngữ nghĩa (spec `semantic-input`). Activity chỉ biết `verb`;
 * thiết bị nguồn (`source`) chỉ để chẩn đoán và gợi ý kênh thay thế.
 *
 * Xác nhận thủ công của phụ huynh (chế độ offscreen) đi với `source: "touch"`,
 * `confidence: 1` và cùng `verb` như camera — activity xử lý giống nhau.
 */

export const INPUT_VERBS = [
  "tap",
  "drag",
  "draw",
  "say",
  "sing",
  "pose",
  "gesture",
  "step",
] as const;

export type InputVerb = (typeof INPUT_VERBS)[number];

export const INPUT_SOURCES = ["touch", "voice", "camera", "sound"] as const;

export type InputSource = (typeof INPUT_SOURCES)[number];

export interface InputPoint {
  readonly x: number;
  readonly y: number;
}

/** Phần riêng của từng verb, phân biệt theo `verb`. */
export type InputPayload =
  | ({ readonly verb: "tap" } & InputPoint)
  | {
      readonly verb: "drag";
      readonly from: InputPoint;
      readonly to: InputPoint;
    }
  | { readonly verb: "draw"; readonly points: readonly InputPoint[] }
  | { readonly verb: "say"; readonly text: string }
  | { readonly verb: "sing"; readonly pitchHz: number | null }
  | { readonly verb: "pose"; readonly pose: string }
  | {
      readonly verb: "gesture";
      readonly name: string;
      readonly value?: number;
      readonly detail?: string;
    }
  | { readonly verb: "step"; readonly foot: "left" | "right" };

/** Trường chung mọi sự kiện: người chơi, nguồn, độ tin cậy 0..1 và mốc thời gian. */
export interface InputEnvelope {
  readonly playerId: string;
  readonly source: InputSource;
  /** 0..1; chạm luôn 1. */
  readonly confidence: number;
  readonly timeMs: number;
}

export type InputEvent = InputEnvelope & InputPayload;

export type InputEventOf<V extends InputVerb> = Extract<
  InputEvent,
  { readonly verb: V }
>;

export function isInputVerb(value: string): value is InputVerb {
  return (INPUT_VERBS as readonly string[]).includes(value);
}

/** Kẹp `confidence` về 0..1; NaN coi là 0 (không tin). */
export function clampConfidence(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

/** Chạm của trẻ: `source: "touch"`, `confidence: 1`. */
export function createTapEvent(
  playerId: string,
  point: InputPoint,
  timeMs: number
): InputEventOf<"tap"> {
  return {
    verb: "tap",
    playerId,
    source: "touch",
    confidence: 1,
    timeMs,
    x: point.x,
    y: point.y,
  };
}
