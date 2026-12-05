import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { OrderingMechanic } from "@mindkid/play-rules/mechanics/ordering-mechanic";
import { z } from "zod";
import { readRawNumber } from "../shared.js";
import type { SequenceRules } from "./sequence-rules.js";

/** Hành động nộp thứ tự mà `OrderingMechanic` của play-rules nhận. */
export const SUBMIT_ACTIONS = [
  "check_sequence",
  "submit_order",
  "sequence_submitted",
] as const;

const itemSchema = z.object({
  id: z.string().min(1),
  /**
   * Hai bước cùng `equivalenceKey` nhìn giống hệt nhau nên đổi chỗ cho nhau được
   * (GT-006 `isSequenceEquivalentMatch`). Chỉ có tác dụng với `matchMode: "exact"`.
   */
  equivalenceKey: z.string().min(1).optional(),
});

function unique(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}

/** Hợp đồng tham số của `sequence/order` (spec: tham số kiểm tra bằng hợp đồng). */
export const OrderSchema = z
  .object({
    variant: z.literal("order"),
    items: z.array(itemSchema).min(2),
    /** Thứ tự đúng, theo id. */
    target: z.array(z.string().min(1)).min(1),
    /**
     * `exact` (GT-006): thứ tự hiện tại phải dài bằng `target` và khớp từng vị trí (cho phép
     * bước tương đương). `prefix` (GT-018): `target` là phần đầu của thứ tự hiện tại, các vật
     * sau đó không bị chấm.
     */
    matchMode: z.enum(["exact", "prefix"]).default("exact"),
    /** Thứ tự ban đầu (hoán vị của `items`); vắng = thứ tự khai báo của `items`. */
    initialSequence: z.array(z.string().min(1)).optional(),
    /** Hành động nộp mà template nhận (GT-006 `check_sequence`, GT-018 `submit_order`...). */
    submitActions: z
      .array(z.enum(SUBMIT_ACTIONS))
      .min(1)
      .default(["submit_order", "sequence_submitted"]),
    /** `false`: một lần nộp sai đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const ids = params.items.map((item) => item.id);
    if (!unique(ids)) {
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: "id bước trùng nhau.",
      });
    }
    if (!unique(params.target) || params.target.some((t) => !ids.includes(t))) {
      ctx.addIssue({
        code: "custom",
        path: ["target"],
        message: "target không được lặp và mọi id phải có trong items.",
      });
    }
    if (
      params.matchMode === "exact" &&
      params.target.length !== params.items.length
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["target"],
        message:
          "matchMode 'exact' cần target phủ đủ mọi bước (không thì màn không thắng được).",
      });
    }
    const initial = params.initialSequence;
    if (
      initial &&
      !(
        initial.length === ids.length &&
        unique(initial) &&
        initial.every((id) => ids.includes(id))
      )
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["initialSequence"],
        message: "initialSequence phải là hoán vị của items.",
      });
    }
  });

export type OrderParams = z.output<typeof OrderSchema>;

const REORDER_ACTION = "reorder_step";

/**
 * Biến thể `order`: thuần headless (không Canvas, không đồng hồ, không RNG; thứ tự ban đầu do
 * adapter tính và đưa vào). Dùng chung `OrderingMechanic` của `play-rules` cho bước đổi chỗ và
 * kiểm tra giới hạn.
 *
 * Hành động: `reorder_step { from_index, to_index }` (hợp lệ yên lặng, chưa phải câu trả lời)
 * và hành động nộp (`submitActions`) chấm đúng/sai.
 *
 * Lệch có chủ đích so với legacy (action legacy không bao giờ sinh): chỉ số `from_index` /
 * `to_index` không phải số nguyên bị bỏ qua cả ở bước chấm lẫn ghi, trong khi `commit`
 * của GT-018 ép `Number(...)`; GT-006 nhận cả `submit_order` ở `validateAction` nhưng chỉ ghi
 * `check_sequence`, primitive chỉ nhận đúng `submitActions`.
 */
export class OrderRules implements SequenceRules {
  readonly params: OrderParams;
  private readonly mechanic = new OrderingMechanic();
  private readonly equivalence: ReadonlyMap<string, string>;
  private won = false;
  private closed = false;
  private wrongCount = 0;

  constructor(params: OrderParams) {
    this.params = params;
    this.equivalence = new Map(
      this.params.items.flatMap((item) =>
        item.equivalenceKey === undefined
          ? []
          : [[item.id, item.equivalenceKey] as const]
      )
    );
    this.reset();
  }

  get isWon(): boolean {
    return this.won;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  get wrongAttempts(): number {
    return this.wrongCount;
  }

  /** Thứ tự hiện tại theo id. */
  getSequence(): readonly string[] {
    return this.mechanic.getCurrentSequence();
  }

  reset(): void {
    this.mechanic.setInitialSequence(
      this.params.initialSequence ?? this.params.items.map((item) => item.id)
    );
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  private sameStep(actual: string, expected: string): boolean {
    if (actual === expected) {
      return true;
    }
    const key = this.equivalence.get(actual);
    return key !== undefined && key === this.equivalence.get(expected);
  }

  /** Thứ tự hiện tại có khớp `target` theo `matchMode` không. */
  private matches(): boolean {
    const current = this.mechanic.getCurrentSequence();
    const { target, matchMode } = this.params;
    if (matchMode === "prefix") {
      return (
        current.length >= target.length &&
        target.every((id, index) => current[index] === id)
      );
    }
    return (
      current.length === target.length &&
      target.every((id, index) => {
        const actual = current[index];
        return actual !== undefined && this.sameStep(actual, id);
      })
    );
  }

  private isSubmit(action: GameAction): boolean {
    return (this.params.submitActions as readonly string[]).includes(
      action.type
    );
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed);
  }

  checkWin(): boolean {
    return this.won;
  }

  /** Bước 2 pipeline: kiểm tra thuần. */
  validate(action: GameAction): ActionResult {
    if (this.won || this.closed) {
      return ACTION_IGNORED;
    }
    if (action.type === REORDER_ACTION) {
      return this.mechanic.validate(action, this.params.target);
    }
    if (this.isSubmit(action)) {
      return this.matches() ? ACTION_CORRECT : ACTION_RETRY;
    }
    return ACTION_IGNORED;
  }

  /** Bước 3 pipeline: ghi trạng thái. Gọi sau `validate`, kể cả khi sai. */
  commit(action: GameAction): void {
    if (this.won || this.closed) {
      return;
    }
    if (action.type === REORDER_ACTION) {
      const from = readRawNumber(action, "from_index");
      const to = readRawNumber(action, "to_index");
      if (from !== undefined && to !== undefined) {
        this.mechanic.reorder(from, to);
      }
      return;
    }
    if (!this.isSubmit(action)) {
      return;
    }
    if (this.matches()) {
      this.won = true;
      return;
    }
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  /** Không có luật theo thời gian. */
  tick(_deltaMs: number): ActionResult | null {
    return null;
  }
}
