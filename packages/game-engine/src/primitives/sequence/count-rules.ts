import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import type { SequenceRules } from "./sequence-rules.js";

/**
 * Biến thể `count` (GT-028): đếm nhảy cóc tích luỹ. Mỗi vật chạm thêm `step` vào tổng; chạm lại
 * vật đã chọn thì bỏ chọn (khi `allowUndo`); nộp đúng khi tổng bằng `targetTotal`.
 */
export const CountSchema = z
  .object({
    variant: z.literal("count"),
    step: z.union([z.literal(2), z.literal(5), z.literal(10)]),
    items: z.array(z.object({ id: z.string().min(1) })).min(1),
    targetTotal: z.number().int().min(2),
    /** `false`: vật đã chọn không bỏ chọn được (legacy `allow_undo`). */
    allowUndo: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const ids = params.items.map((item) => item.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: "id vật trùng nhau: số vật đếm được ít hơn khai báo.",
      });
    }
    if (params.targetTotal % params.step !== 0) {
      ctx.addIssue({
        code: "custom",
        path: ["targetTotal"],
        message: "targetTotal phải chia hết cho step (BR-E028-01).",
      });
    }
    if (params.items.length * params.step < params.targetTotal) {
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message:
          "items.length * step phải >= targetTotal (BR-E028-02): không thì không đếm đủ được.",
      });
    }
  });

export type CountParams = z.output<typeof CountSchema>;

const TAP_ACTIONS: ReadonlySet<string> = new Set(["tap_item", "select_item"]);
const SUBMIT_ACTIONS: ReadonlySet<string> = new Set(["submit_count", "submit"]);

/** `parseItemId` của GT-028: `item_id ?? id`, chỉ nhận chuỗi không rỗng. */
function readItemId(action: GameAction): string | null {
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const id = Reflect.get(data, "item_id") ?? Reflect.get(data, "id");
  return typeof id === "string" && id.length > 0 ? id : null;
}

export class CountRules implements SequenceRules {
  private readonly params: CountParams;
  private selected: string[] = [];
  private won = false;
  private wrongCount = 0;

  constructor(params: CountParams) {
    this.params = params;
  }

  get isWon(): boolean {
    return this.won;
  }

  /** Không có cách đóng màn: nộp sai luôn cho đếm lại. */
  get isClosed(): boolean {
    return false;
  }

  /** Chỉ có ở primitive: legacy không phơi bộ đếm lần nộp sai (chỉ ghi telemetry). */
  get wrongAttempts(): number {
    return this.wrongCount;
  }

  /** Id các vật đã chọn, theo thứ tự chạm. */
  getSelectedIds(): readonly string[] {
    return this.selected;
  }

  /** Tổng đang đếm (`số vật đã chọn * step`). */
  getCurrentCount(): number {
    return this.selected.length * this.params.step;
  }

  reset(): void {
    this.selected = [];
    this.won = false;
    this.wrongCount = 0;
  }

  isAcceptingInput(): boolean {
    return !this.won;
  }

  checkWin(): boolean {
    return this.won;
  }

  private hasItem(id: string): boolean {
    return this.params.items.some((item) => item.id === id);
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    if (TAP_ACTIONS.has(action.type)) {
      const id = readItemId(action);
      if (id === null || !this.hasItem(id)) {
        return ACTION_IGNORED;
      }
      return this.selected.includes(id) && !this.params.allowUndo
        ? ACTION_IGNORED
        : ACTION_QUIET_OK;
    }
    if (SUBMIT_ACTIONS.has(action.type)) {
      return this.getCurrentCount() === this.params.targetTotal
        ? ACTION_CORRECT
        : ACTION_RETRY;
    }
    return ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    if (TAP_ACTIONS.has(action.type)) {
      const id = readItemId(action);
      if (id !== null) {
        this.tapItem(id);
      }
    } else if (SUBMIT_ACTIONS.has(action.type)) {
      this.submit();
    }
  }

  private tapItem(id: string): void {
    if (!(this.isAcceptingInput() && this.hasItem(id))) {
      return;
    }
    const index = this.selected.indexOf(id);
    if (index === -1) {
      this.selected.push(id);
    } else if (this.params.allowUndo) {
      this.selected.splice(index, 1);
    }
  }

  private submit(): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    if (this.getCurrentCount() === this.params.targetTotal) {
      this.won = true;
      return;
    }
    this.wrongCount += 1;
  }

  /** Không có luật theo thời gian: legacy `update` chỉ chạy hiệu ứng và đồng hồ gợi ý. */
  tick(_deltaMs: number): ActionResult | null {
    return null;
  }
}
