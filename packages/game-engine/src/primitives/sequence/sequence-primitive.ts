import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { MazeStepsSchema } from "../stroke/maze-rules.js";
import { CommandRules, CommandSchema } from "./command-rules.js";
import { CountRules, CountSchema } from "./count-rules.js";
import { MazeStepsRules } from "./maze-steps-rules.js";
import {
  SUBMIT_ACTIONS as ORDER_SUBMIT_ACTIONS,
  OrderRules,
  OrderSchema,
} from "./order-rules.js";
import { RhythmRules, RhythmSchema } from "./rhythm-rules.js";
import type { SequenceRules } from "./sequence-rules.js";

export const SEQUENCE_VARIANTS = [
  "order",
  "maze",
  "command",
  "rhythm",
  "count",
] as const;
export type SequenceVariant = (typeof SEQUENCE_VARIANTS)[number];

/** Hành động nộp thứ tự mà `OrderingMechanic` của play-rules nhận (biến thể `order`). */
export const SUBMIT_ACTIONS = ORDER_SUBMIT_ACTIONS;

/**
 * Hợp đồng tham số của `sequence/order` (tên giữ từ lát 1: test hợp đồng cũ dùng tên này). Hợp
 * đồng của cả năm biến thể là `SequenceAnyParamsSchema`.
 */
export const SequenceParamsSchema = OrderSchema;

/** Hợp đồng tham số của primitive `sequence`, phân biệt theo `variant`. */
export const SequenceAnyParamsSchema = z.union([
  OrderSchema,
  MazeStepsSchema,
  CommandSchema,
  RhythmSchema,
  CountSchema,
]);

export type SequenceParams = z.input<typeof SequenceAnyParamsSchema>;
type ParsedSequenceParams = z.output<typeof SequenceAnyParamsSchema>;

function buildRules(params: ParsedSequenceParams): SequenceRules {
  switch (params.variant) {
    case "order":
      return new OrderRules(params);
    case "maze":
      return new MazeStepsRules(params);
    case "command":
      return new CommandRules(params);
    case "rhythm":
      return new RhythmRules(params);
    case "count":
      return new CountRules(params);
    default:
      return params satisfies never;
  }
}

/**
 * Primitive `sequence`: thuần headless (không Canvas, không đồng hồ, không RNG). Thứ tự ban đầu,
 * bộ lệnh trên khay (xáo theo hạt giống) và việc đổi cử chỉ thành action là việc của adapter.
 * Thời gian chỉ vào qua `tick(deltaMs)`.
 *
 * Hành động: `order` nhận `reorder_step` và hành động nộp; `maze` nhận `draw_step`/`tap_cell`/
 * `move_arrow`/`stroke_path`/`submit_path` (cùng `stroke/maze-stroke`); `command` nhận
 * `add_command`/`remove_command`/`clear_commands`/`run_program`/`stop_program` (robot chạy theo
 * `tick`); `rhythm` nhận `play_pattern`/`tap_instrument`/`tap_rest`/`undo_beat`/`clear_sequence`/
 * `submit_sequence`/`show_hint`; `count` nhận `tap_item`/`select_item` và `submit_count`.
 *
 * Phần âm thanh (phát mẫu nhịp, tiếng gõ, tiếng robot) và cảnh KHÔNG nằm trong primitive.
 */
export class SequencePrimitive {
  readonly params: ParsedSequenceParams;
  private readonly rules: SequenceRules;

  constructor(params: SequenceParams) {
    this.params = SequenceAnyParamsSchema.parse(params);
    this.rules = buildRules(this.params);
  }

  get variant(): SequenceVariant {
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

  /** Luật thứ tự (`order`); biến thể khác -> `null`. */
  get order(): OrderRules | null {
    return this.rules instanceof OrderRules ? this.rules : null;
  }

  /** Luật mê cung bước rời (`maze`); biến thể khác -> `null`. */
  get maze(): MazeStepsRules | null {
    return this.rules instanceof MazeStepsRules ? this.rules : null;
  }

  /** Luật hàng lệnh robot (`command`); biến thể khác -> `null`. */
  get command(): CommandRules | null {
    return this.rules instanceof CommandRules ? this.rules : null;
  }

  /** Luật gõ nhịp (`rhythm`); biến thể khác -> `null`. */
  get rhythm(): RhythmRules | null {
    return this.rules instanceof RhythmRules ? this.rules : null;
  }

  /** Luật đếm tích luỹ (`count`); biến thể khác -> `null`. */
  get count(): CountRules | null {
    return this.rules instanceof CountRules ? this.rules : null;
  }

  /** Thứ tự hiện tại theo id (chỉ `order`; biến thể khác -> rỗng). */
  getSequence(): readonly string[] {
    return this.order?.getSequence() ?? [];
  }

  reset(): void {
    this.rules.reset();
  }

  /**
   * Đẩy thời gian đã trôi qua (ms). Chỉ `command` trả phán quyết (robot chạy xong: thắng hoặc
   * hỏng); các biến thể khác trả `null`.
   */
  tick(deltaMs: number): ActionResult | null {
    return this.rules.tick(deltaMs);
  }

  /** Giống `isAcceptingInput` của session legacy: hết nhận input khi thắng, đóng màn hoặc đang phát mẫu. */
  isAcceptingInput(): boolean {
    return this.rules.isAcceptingInput();
  }

  /** Bước 2 pipeline: kiểm tra thuần. */
  validateAction(action: GameAction): ActionResult {
    return this.rules.validate(action);
  }

  /** Bước 3 pipeline: ghi trạng thái. Gọi sau `validateAction`, kể cả khi sai. */
  commit(action: GameAction): void {
    this.rules.commit(action);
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
