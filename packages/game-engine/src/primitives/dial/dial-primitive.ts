import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { ClockRules, ClockSchema } from "./clock-rules.js";
import type { DialRules } from "./dial-rules.js";
import { PourRules, PourSchema } from "./pour-rules.js";
import { RotateRules, RotateSchema } from "./rotate-rules.js";
import { ScaleRules, ScaleSchema } from "./scale-rules.js";

/**
 * Biến thể `dial`. `rotate` (xoay) là GIẢ ĐỊNH của lát 4: không template legacy nào tương ứng
 * (GT-019 là `place/slot` có hướng, GT-017 xoay mô hình là `grid-rule/build`) và spec chỉ nêu
 * tên, nên không có test tương đương, chỉ có test hành vi tự viết (design "đợt H").
 */
export const DIAL_VARIANTS = ["scale", "clock-hand", "rotate", "pour"] as const;
export type DialVariant = (typeof DIAL_VARIANTS)[number];

/** Hợp đồng tham số của primitive `dial`, phân biệt theo `variant`. */
export const DialParamsSchema = z.union([
  ScaleSchema,
  ClockSchema,
  RotateSchema,
  PourSchema,
]);

export type DialParams = z.input<typeof DialParamsSchema>;
type ParsedDialParams = z.output<typeof DialParamsSchema>;

function buildRules(params: ParsedDialParams): DialRules {
  switch (params.variant) {
    case "scale":
      return new ScaleRules(params);
    case "clock-hand":
      return new ClockRules(params);
    case "rotate":
      return new RotateRules(params);
    case "pour":
      return new PourRules(params);
    default:
      return params satisfies never;
  }
}

/**
 * Primitive `dial`: thuần headless (không Canvas, không đồng hồ, không RNG). Thứ tự khay/phương
 * án/cốc là việc của adapter (legacy xáo bằng hạt giống bố cục). Thời gian chỉ vào qua
 * `tick(deltaMs)`.
 *
 * Hành động: `scale` nhận `place_item`/`return_item`/`select_side`; `clock-hand` nhận
 * `select_option`, `match_card`, `set_clock_time`, `adjust_time`, `submit_time`; `pour` nhận
 * `select_cup` (và `tap_cup`/`choose_cup`/`select_option`), `adjust_cup`/`pour_cup`,
 * `confirm_pour`, `show_hint`; `rotate` nhận `rotate_piece`/`flip_piece`.
 */
export class DialPrimitive {
  readonly params: ParsedDialParams;
  private readonly rules: DialRules;

  constructor(params: DialParams) {
    this.params = DialParamsSchema.parse(params);
    this.rules = buildRules(this.params);
  }

  get variant(): DialVariant {
    return this.params.variant;
  }

  get isWon(): boolean {
    return this.rules.isWon;
  }

  get isClosed(): boolean {
    return this.rules.isClosed;
  }

  get wrongAttempts(): number {
    return this.rules.wrongAttempts;
  }

  /** Luật cân (`scale`); biến thể khác -> `null`. */
  get scale(): ScaleRules | null {
    return this.rules instanceof ScaleRules ? this.rules : null;
  }

  /** Luật kim đồng hồ (`clock-hand`); biến thể khác -> `null`. */
  get clock(): ClockRules | null {
    return this.rules instanceof ClockRules ? this.rules : null;
  }

  /** Luật xoay (`rotate`); biến thể khác -> `null`. */
  get rotate(): RotateRules | null {
    return this.rules instanceof RotateRules ? this.rules : null;
  }

  /** Luật đổ nước (`pour`); biến thể khác -> `null`. */
  get pour(): PourRules | null {
    return this.rules instanceof PourRules ? this.rules : null;
  }

  reset(): void {
    this.rules.reset();
  }

  /** Đẩy thời gian đã trôi qua (ms). Không biến thể nào trả phán quyết khi hết giờ. */
  tick(deltaMs: number): null {
    this.rules.tick(deltaMs);
    return null;
  }

  isAcceptingInput(): boolean {
    return this.rules.isAcceptingInput();
  }

  /** Bước 2 pipeline: kiểm tra thuần. */
  validateAction(action: GameAction): ActionResult {
    return this.rules.isAcceptingInput()
      ? this.rules.validate(action)
      : ACTION_IGNORED;
  }

  /** Bước 3 pipeline: ghi trạng thái. Gọi sau `validateAction`, kể cả khi sai. */
  commit(action: GameAction): void {
    if (this.rules.isAcceptingInput()) {
      this.rules.commit(action);
    }
  }

  checkWinCondition(): boolean {
    return this.rules.checkWin();
  }

  /** Pipeline đầy đủ cho input đã là `GameAction` (cùng `runActionPipeline`, kể cả chặn khi đã thắng). */
  dispatch(action: GameAction): ActionResult {
    if (!this.rules.isAcceptingInput() || this.rules.checkWin()) {
      return ACTION_IGNORED;
    }
    const verdict = this.rules.validate(action);
    this.rules.commit(action);
    return verdict;
  }
}
