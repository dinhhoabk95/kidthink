import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  detectRule,
  type RuleDetectionResult,
} from "@mindkid/play-rules/systems/rule-detection-system";
import { z } from "zod";
import type { GridRules } from "./grid-rule-rules.js";

/**
 * Biến thể `pattern`, luật `motif`: trẻ xâu các hạt thành một dãy trên đường ray rồi nộp; thắng
 * khi dãy (liên tục từ đầu) là một mô-típ >= 2 loại lặp lại tối thiểu `minRepetitions` lần,
 * do `detectRule` của `play-rules` chấm (GT-036). Không có đáp án mẫu: mọi quy luật tự nhất
 * quán đều đạt (`BR-E036-02`). Nộp chưa đạt không phải lỗi (không đóng màn).
 */
export const MotifSchema = z
  .object({
    variant: z.literal("pattern"),
    rule: z.literal("motif"),
    /** Id các hạt có thể đặt. */
    palette: z.array(z.string().min(1)).min(2).max(6),
    trackLength: z.number().int().min(4).max(16).default(8),
    minRepetitions: z.number().int().min(2).max(4).default(2),
    strictness: z.enum(["relaxed", "strict"]).default("relaxed"),
  })
  .superRefine((params, ctx) => {
    if (new Set(params.palette).size !== params.palette.length) {
      ctx.addIssue({
        code: "custom",
        path: ["palette"],
        message: "id hạt trùng nhau.",
      });
    }
    // Cần một mô-típ >= 2 loại lặp `minRepetitions` lần: ít nhất 2 * minRepetitions ô.
    if (params.trackLength < 2 * params.minRepetitions) {
      ctx.addIssue({
        code: "custom",
        path: ["trackLength"],
        message:
          "trackLength < 2 * minRepetitions: không dựng nổi mô-típ lặp, màn không thắng được.",
      });
    }
  });

export type MotifParams = z.output<typeof MotifSchema>;

const SELECT_ACTIONS: ReadonlySet<string> = new Set([
  "select_palette",
  "palette",
]);
const PLACE_ACTIONS: ReadonlySet<string> = new Set(["place_element", "place"]);
const REMOVE_ACTIONS: ReadonlySet<string> = new Set([
  "remove_element",
  "remove",
]);
const CLEAR_ACTIONS: ReadonlySet<string> = new Set(["clear_track", "clear"]);
const SUBMIT_ACTIONS: ReadonlySet<string> = new Set([
  "submit_creation",
  "submit",
]);

interface Payload {
  readonly paletteId?: string;
  readonly slotIndex?: number;
  readonly elementId?: string;
}

function readPayload(data: GameAction["data"]): Payload {
  if (typeof data !== "object" || data === null) {
    return {};
  }
  const paletteId = Reflect.get(data, "paletteId");
  const slotIndex = Reflect.get(data, "slotIndex");
  const elementId = Reflect.get(data, "elementId");
  return {
    paletteId: typeof paletteId === "string" ? paletteId : undefined,
    slotIndex:
      typeof slotIndex === "number" && Number.isInteger(slotIndex)
        ? slotIndex
        : undefined,
    elementId: typeof elementId === "string" ? elementId : undefined,
  };
}

export class MotifRules implements GridRules {
  private placed: (string | null)[] = [];
  private selectedPaletteId: string | null = null;
  private won = false;
  private lastResult: RuleDetectionResult | null = null;

  private readonly params: MotifParams;

  constructor(params: MotifParams) {
    this.params = params;
    this.reset();
  }

  get isWon(): boolean {
    return this.won;
  }

  /** Không có lỗi nào đóng màn. */
  get isClosed(): boolean {
    return false;
  }

  /** Nộp chưa đạt không phải lỗi sư phạm: luôn 0. */
  get wrongAttempts(): number {
    return 0;
  }

  get track(): readonly (string | null)[] {
    return this.placed;
  }

  get selected(): string | null {
    return this.selectedPaletteId;
  }

  /** Kết quả chấm của lần nộp gần nhất (`null` khi chưa nộp hoặc đã sửa dãy). */
  get detected(): RuleDetectionResult | null {
    return this.lastResult;
  }

  reset(): void {
    this.placed = new Array<string | null>(this.params.trackLength).fill(null);
    this.selectedPaletteId = this.params.palette[0] ?? null;
    this.won = false;
    this.lastResult = null;
  }

  isAcceptingInput(): boolean {
    return !this.won;
  }

  tick(_deltaMs: number): void {
    // Luật không dùng thời gian.
  }

  private detect(): RuleDetectionResult {
    return detectRule(this.placed, {
      minRepetitions: this.params.minRepetitions,
      strictness: this.params.strictness,
      paletteSize: this.params.palette.length,
    });
  }

  private inTrack(slotIndex: number | undefined): slotIndex is number {
    return (
      slotIndex !== undefined &&
      slotIndex >= 0 &&
      slotIndex < this.params.trackLength
    );
  }

  /** Id hạt định đặt: `elementId` trong payload, vắng thì hạt đang chọn; ngoài bảng hạt -> `null`. */
  private elementToPlace(payload: Payload): string | null {
    const id =
      payload.elementId !== undefined && payload.elementId !== ""
        ? payload.elementId
        : this.selectedPaletteId;
    return id !== null && this.params.palette.includes(id) ? id : null;
  }

  validate(action: GameAction): ActionResult {
    if (this.won) {
      return ACTION_IGNORED;
    }
    const payload = readPayload(action.data);
    if (SELECT_ACTIONS.has(action.type)) {
      return this.params.palette.includes(payload.paletteId ?? "")
        ? ACTION_CORRECT
        : ACTION_IGNORED;
    }
    if (PLACE_ACTIONS.has(action.type)) {
      return this.inTrack(payload.slotIndex) &&
        this.elementToPlace(payload) !== null
        ? ACTION_CORRECT
        : ACTION_IGNORED;
    }
    if (REMOVE_ACTIONS.has(action.type)) {
      return this.inTrack(payload.slotIndex) ? ACTION_CORRECT : ACTION_IGNORED;
    }
    if (CLEAR_ACTIONS.has(action.type)) {
      return this.placed.some((p) => p !== null)
        ? ACTION_CORRECT
        : ACTION_IGNORED;
    }
    if (SUBMIT_ACTIONS.has(action.type)) {
      return this.detect().isWin ? ACTION_CORRECT : ACTION_QUIET_OK;
    }
    return ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    if (this.won) {
      return;
    }
    const payload = readPayload(action.data);
    if (SELECT_ACTIONS.has(action.type)) {
      if (this.params.palette.includes(payload.paletteId ?? "")) {
        this.selectedPaletteId = payload.paletteId ?? null;
      }
    } else if (PLACE_ACTIONS.has(action.type)) {
      this.place(payload);
    } else if (REMOVE_ACTIONS.has(action.type)) {
      this.remove(payload);
    } else if (CLEAR_ACTIONS.has(action.type)) {
      this.placed = new Array<string | null>(this.params.trackLength).fill(
        null
      );
      this.lastResult = null;
    } else if (SUBMIT_ACTIONS.has(action.type)) {
      this.lastResult = this.detect();
      this.won = this.lastResult.isWin;
    }
  }

  private place(payload: Payload): void {
    const element = this.elementToPlace(payload);
    if (this.inTrack(payload.slotIndex) && element !== null) {
      this.placed[payload.slotIndex] = element;
      this.lastResult = null;
    }
  }

  private remove(payload: Payload): void {
    if (this.inTrack(payload.slotIndex)) {
      this.placed[payload.slotIndex] = null;
      this.lastResult = null;
    }
  }
}
