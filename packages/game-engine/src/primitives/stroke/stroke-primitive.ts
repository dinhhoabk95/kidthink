import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { MazeRules, MazeSchema } from "./maze-rules.js";
import type { StrokeRules } from "./stroke-rules.js";
import { TraceRules, TraceSchema } from "./trace-rules.js";

export const STROKE_VARIANTS = ["trace", "maze-stroke"] as const;
export type StrokeVariant = (typeof STROKE_VARIANTS)[number];

/** Hợp đồng tham số của primitive `stroke`, phân biệt theo `variant`. */
export const StrokeParamsSchema = z.union([TraceSchema, MazeSchema]);

export type StrokeParams = z.input<typeof StrokeParamsSchema>;
type ParsedStrokeParams = z.output<typeof StrokeParamsSchema>;

function buildRules(params: ParsedStrokeParams): StrokeRules {
  switch (params.variant) {
    case "trace":
      return new TraceRules(params);
    case "maze-stroke":
      return new MazeRules(params);
    default:
      return params satisfies never;
  }
}

/**
 * Primitive `stroke`: thuần headless (không Canvas, không đồng hồ, không RNG). Việc đổi nét vẽ
 * (toạ độ màn hình) thành action là việc của adapter: legacy dùng hình học sân khấu để so nét
 * với điểm neo/ô, primitive chỉ nhận action đã quy ra điểm/ô.
 *
 * Hành động: `trace` nhận `trace_point`/`point_touched` `{x,y}`, `trace_multi` `{points}`,
 * `tap_waypoint` `{index}` (chạm nhầm điểm); `maze-stroke` nhận `draw_step`/`tap_cell`
 * `{row,col}`, `move_arrow` `{side}`, `stroke_path` `{cells}`, `submit_path`.
 */
export class StrokePrimitive {
  readonly params: ParsedStrokeParams;
  private readonly rules: StrokeRules;

  constructor(params: StrokeParams) {
    this.params = StrokeParamsSchema.parse(params);
    this.rules = buildRules(this.params);
  }

  get variant(): StrokeVariant {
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

  /** Luật theo nét (`trace`); biến thể khác -> `null`. */
  get trace(): TraceRules | null {
    return this.rules instanceof TraceRules ? this.rules : null;
  }

  /** Luật mê cung bằng nét (`maze-stroke`); biến thể khác -> `null`. */
  get maze(): MazeRules | null {
    return this.rules instanceof MazeRules ? this.rules : null;
  }

  reset(): void {
    this.rules.reset();
  }

  /** Không biến thể nào có luật theo thời gian; thời gian trôi không đổi gì quan sát được. */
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
