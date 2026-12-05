import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { readRawNumber, readRawString } from "../shared.js";
import { ValuedBondSchema, ValuedCandySplitSchema } from "./bond-rules.js";
import type { PlaceRules } from "./place-rules.js";

const answerOptionSchema = z.object({
  id: z.string().min(1),
  value: z.number().int(),
  isCorrect: z.boolean(),
});

/** Có tập con của `values` cộng đúng `target` không (quy hoạch động theo tổng). */
function hasExactSubset(values: readonly number[], target: number): boolean {
  const reachable = new Set<number>([0]);
  for (const value of values) {
    for (const sum of [...reachable]) {
      if (sum + value <= target) {
        reachable.add(sum + value);
      }
    }
  }
  return reachable.has(target);
}

/** Gộp giá trị vật vào một đích cho đủ số tiền (GT-031): nạp, gỡ, rồi "trả". */
export const ValuedTotalSchema = z
  .object({
    rule: z.literal("total"),
    coins: z
      .array(
        z.object({ id: z.string().min(1), value: z.number().int().min(1) })
      )
      .min(1),
    targetAmount: z.number().int().min(1),
    /** `true`: tổng phải bằng đúng; `false`: tổng >= đích là đủ. */
    exactChange: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const values = params.coins.map((coin) => coin.value);
    const winnable = params.exactChange
      ? hasExactSubset(values, params.targetAmount)
      : values.reduce((sum, value) => sum + value, 0) >= params.targetAmount;
    if (!winnable) {
      ctx.addIssue({
        code: "custom",
        path: ["coins"],
        message:
          "Không có tổ hợp xu nào đủ targetAmount — màn không thắng được (BR-E031-01).",
      });
    }
  });

/** Đặt từng đơn vị liền nhau rồi chọn số đo (GT-030). */
export const ValuedUnitsSchema = z
  .object({
    rule: z.literal("units"),
    unitCount: z.number().int().min(1),
    /** Lệch tối đa (px) khi thả; lệch hơn thì không bám dính. Vắng offset = đặt đúng mép. */
    snapTolerancePx: z.number().min(0).default(0),
    options: z.array(answerOptionSchema).min(2),
  })
  .superRefine((params, ctx) => {
    const correct = params.options.filter((o) => o.isCorrect);
    if (correct.length !== 1 || correct[0]?.value !== params.unitCount) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message:
          "Phải có đúng 1 đáp án đúng và giá trị của nó bằng unitCount (BR-E030-01).",
      });
    }
  });

export const ValuedSchema = z.discriminatedUnion("rule", [
  ValuedTotalSchema,
  ValuedUnitsSchema,
  ValuedBondSchema,
  ValuedCandySplitSchema,
]);

export type ValuedParams = z.input<typeof ValuedSchema>;
type ParsedTotal = z.output<typeof ValuedTotalSchema>;
type ParsedUnits = z.output<typeof ValuedUnitsSchema>;

const DEPOSIT_ACTIONS = new Set([
  "deposit_coin",
  "place_coin",
  "tap_coin",
  "select_coin",
  "drag_coin",
]);
const WITHDRAW_ACTIONS = new Set(["remove_coin", "undo_coin", "withdraw_coin"]);
const PAY_ACTION = "pay";
const PAYMENT_TARGET = "payment";

/** `coin_id`, rồi `id`; null khi không có chuỗi nào (cùng `extractCoinIdFromData` của GT-031). */
function readCoinId(action: GameAction): string | null {
  return (
    readRawString(action, "coin_id") ?? readRawString(action, "id") ?? null
  );
}

export class ValuedTotalRules implements PlaceRules {
  private readonly deposited: string[] = [];
  private total = 0;
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: ParsedTotal;
  private readonly allowRetry: boolean;

  constructor(params: ParsedTotal, allowRetry: boolean) {
    this.params = params;
    this.allowRetry = allowRetry;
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

  getPlacements(): ReadonlyMap<string, string> {
    return new Map(this.deposited.map((id) => [id, PAYMENT_TARGET]));
  }

  getProgress(): number {
    return this.total;
  }

  reset(): void {
    this.deposited.length = 0;
    this.total = 0;
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  private isEnough(): boolean {
    return this.params.exactChange
      ? this.total === this.params.targetAmount
      : this.total >= this.params.targetAmount;
  }

  private canDeposit(coinId: string | null): coinId is string {
    return (
      coinId !== null &&
      coinId.length > 0 &&
      !this.deposited.includes(coinId) &&
      this.params.coins.some((coin) => coin.id === coinId)
    );
  }

  validate(action: GameAction): ActionResult {
    const coinId = readCoinId(action);
    if (DEPOSIT_ACTIONS.has(action.type)) {
      return this.canDeposit(coinId) ? ACTION_QUIET_OK : ACTION_IGNORED;
    }
    if (WITHDRAW_ACTIONS.has(action.type)) {
      const target = coinId ?? this.deposited.at(-1);
      return target !== undefined && this.deposited.includes(target)
        ? ACTION_QUIET_OK
        : ACTION_IGNORED;
    }
    if (action.type === PAY_ACTION && this.deposited.length > 0) {
      return this.isEnough() ? ACTION_CORRECT : ACTION_RETRY;
    }
    return ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    const coinId = readCoinId(action);
    if (DEPOSIT_ACTIONS.has(action.type)) {
      this.commitDeposit(coinId ?? "");
    } else if (WITHDRAW_ACTIONS.has(action.type)) {
      this.commitWithdraw(coinId ?? undefined);
    } else if (action.type === PAY_ACTION) {
      this.commitPay();
    }
  }

  private commitDeposit(coinId: string): void {
    const coin = this.params.coins.find((c) => c.id === coinId);
    if (!coin || this.deposited.includes(coinId)) {
      return;
    }
    this.deposited.push(coinId);
    this.total += coin.value;
  }

  private commitWithdraw(coinId: string | undefined): void {
    const target = coinId ?? this.deposited.at(-1);
    if (target === undefined) {
      return;
    }
    const index = this.deposited.indexOf(target);
    const coin = this.params.coins.find((c) => c.id === target);
    if (index === -1 || !coin) {
      return;
    }
    this.deposited.splice(index, 1);
    this.total -= coin.value;
  }

  /**
   * "Trả" khi chưa nạp xu nào: legacy chấm là một lần sai dù phán quyết bị bỏ qua, nhưng
   * `toAction` của GT-031 không bao giờ sinh `pay` lúc đó (chặn bằng `canCommit`), nên
   * primitive bỏ qua hẳn.
   */
  private commitPay(): void {
    if (this.deposited.length === 0) {
      return;
    }
    if (this.isEnough()) {
      this.won = true;
      return;
    }
    this.wrongCount += 1;
    if (!this.allowRetry) {
      this.closed = true;
    }
  }
}

export class ValuedUnitsRules implements PlaceRules {
  private placed = 0;
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: ParsedUnits;
  private readonly allowRetry: boolean;

  constructor(params: ParsedUnits, allowRetry: boolean) {
    this.params = params;
    this.allowRetry = allowRetry;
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

  getPlacements(): ReadonlyMap<string, string> {
    return new Map();
  }

  getProgress(): number {
    return this.placed;
  }

  reset(): void {
    this.placed = 0;
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  private isOffsetTooFar(action: GameAction): boolean {
    const offset = readRawNumber(action, "offset_px");
    return (
      offset !== undefined &&
      (!Number.isFinite(offset) ||
        Math.abs(offset) > this.params.snapTolerancePx)
    );
  }

  /** Cùng `resolveOption` của GT-030: theo id (`option_id`/`id`/`opt_<value>`) hoặc theo giá trị. */
  private resolveOption(
    action: GameAction
  ): ParsedUnits["options"][number] | undefined {
    const value = readRawNumber(action, "value");
    const optionId =
      readRawString(action, "option_id") ??
      readRawString(action, "id") ??
      (value === undefined ? "" : `opt_${value}`);
    return this.params.options.find(
      (o) => o.id === optionId || (value !== undefined && o.value === value)
    );
  }

  validate(action: GameAction): ActionResult {
    switch (action.type) {
      case "place_unit":
      case "tap_unit":
      case "drag_unit":
      case "snap_unit":
        return this.placed >= this.params.unitCount ||
          this.isOffsetTooFar(action)
          ? ACTION_RETRY
          : ACTION_QUIET_OK;
      case "remove_unit":
      case "undo_unit":
        return this.placed > 0 ? ACTION_QUIET_OK : ACTION_IGNORED;
      case "select_option":
      case "choose_answer": {
        if (this.placed < this.params.unitCount) {
          return ACTION_QUIET_OK;
        }
        const option = this.resolveOption(action);
        if (!option) {
          return ACTION_IGNORED;
        }
        return option.isCorrect ? ACTION_CORRECT : ACTION_RETRY;
      }
      default:
        return ACTION_IGNORED;
    }
  }

  commit(action: GameAction): void {
    switch (action.type) {
      case "place_unit":
      case "tap_unit":
      case "drag_unit":
      case "snap_unit":
        if (
          this.placed < this.params.unitCount &&
          !this.isOffsetTooFar(action)
        ) {
          this.placed += 1;
        }
        return;
      case "remove_unit":
      case "undo_unit":
        if (this.placed > 0) {
          this.placed -= 1;
        }
        return;
      case "select_option":
      case "choose_answer":
        this.commitAnswer(action);
        return;
      default:
    }
  }

  private commitAnswer(action: GameAction): void {
    if (this.placed < this.params.unitCount) {
      return;
    }
    const option = this.resolveOption(action);
    if (!option) {
      return;
    }
    if (option.isCorrect) {
      this.won = true;
      return;
    }
    this.wrongCount += 1;
    if (!this.allowRetry) {
      this.closed = true;
    }
  }
}
