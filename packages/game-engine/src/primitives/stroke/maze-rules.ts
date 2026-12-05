import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  canMove,
  cellKey,
  cellTowards,
  isInsideGrid,
  type MazeCell,
  type MazeGrid,
  MazePathTracker,
  type MazeSide,
  type MazeStepResult,
  openNeighbors,
  sameCell,
} from "@mindkid/play-rules/systems/maze-system";
import { z } from "zod";
import type { StrokeRules } from "./stroke-rules.js";

const MAX_INDEX = 6;
const MAX_WALLS = 84;
const MAX_REQUIRED = 3;

const cellSchema = z.object({
  row: z.number().int().min(0).max(MAX_INDEX),
  col: z.number().int().min(0).max(MAX_INDEX),
});

interface WalkState {
  readonly cell: MazeCell;
  readonly previous: MazeCell | null;
  /** Chỉ số các ô bắt buộc đã đi qua (tăng dần, không lặp). */
  readonly visited: readonly number[];
  readonly parent: WalkState | null;
}

/**
 * Một đường đi THẬT thắng được từ ô đầu tới ô đích qua đủ ô bắt buộc, hoặc `null`. Khác
 * `findRouteThrough` (cho phép đi lại ô cũ): nét vẽ KHÔNG quay đầu được (vẽ ngược một ô là
 * lùi, xoá ô vừa đi), nên ô bắt buộc nằm ở ngõ cụt không bao giờ còn trên đường cuối cùng. Tìm
 * theo trạng thái (ô, ô trước, các ô bắt buộc đã qua).
 */
export function findDrawableRoute(
  grid: MazeGrid,
  requiredCells: readonly MazeCell[]
): MazeCell[] | null {
  const visit = (
    cell: MazeCell,
    base: readonly number[]
  ): readonly number[] => {
    const hit = requiredCells.flatMap((req, index) =>
      sameCell(req, cell) && !base.includes(index) ? [index] : []
    );
    return hit.length === 0 ? base : [...base, ...hit].sort((a, b) => a - b);
  };
  const keyOf = (state: WalkState): string =>
    `${cellKey(state.cell)}|${state.previous ? cellKey(state.previous) : "-"}|${state.visited.join(",")}`;
  const first: WalkState = {
    cell: grid.start,
    previous: null,
    visited: visit(grid.start, []),
    parent: null,
  };
  const seen = new Set<string>([keyOf(first)]);
  const queue: WalkState[] = [first];
  for (const state of queue) {
    if (
      sameCell(state.cell, grid.goal) &&
      state.visited.length === requiredCells.length
    ) {
      const route: MazeCell[] = [];
      for (let at: WalkState | null = state; at; at = at.parent) {
        route.unshift(at.cell);
      }
      return route;
    }
    for (const next of openNeighbors(grid, state.cell)) {
      if (state.previous && sameCell(next, state.previous)) {
        continue;
      }
      const child: WalkState = {
        cell: next,
        previous: state.cell,
        visited: visit(next, state.visited),
        parent: state,
      };
      const key = keyOf(child);
      if (!seen.has(key)) {
        seen.add(key);
        queue.push(child);
      }
    }
  }
  return null;
}

/** Phần tham số dùng chung của `stroke/maze-stroke` và `sequence/maze` (cùng MỘT bộ máy `MazeRules`). */
const mazeFields = {
  grid: z.object({
    rows: z
      .number()
      .int()
      .min(2)
      .max(MAX_INDEX + 1),
    cols: z
      .number()
      .int()
      .min(2)
      .max(MAX_INDEX + 1),
    walls: z
      .array(cellSchema.extend({ side: z.enum(["n", "e", "s", "w"]) }))
      .max(MAX_WALLS),
    start: cellSchema,
    goal: cellSchema,
  }),
  requiredCells: z.array(cellSchema).max(MAX_REQUIRED).default([]),
  /** `false`: đâm tường hoặc nộp sai đóng màn (khớp `allow_retry` của template legacy). */
  allowRetry: z.boolean().default(true),
};

/** Tham số của bộ máy mê cung, không kể tên biến thể. */
export interface MazeCoreParams {
  readonly grid: MazeGrid;
  readonly requiredCells: readonly MazeCell[];
  readonly allowRetry: boolean;
}

/** Hợp đồng chặn màn không thắng được; dùng chung cho cả hai biến thể mê cung. */
export function refineMazeParams(
  params: { grid: MazeGrid; requiredCells: readonly MazeCell[] },
  ctx: z.RefinementCtx
): void {
  const { grid, requiredCells } = params;
  const inside = (cell: MazeCell): boolean => isInsideGrid(grid, cell);
  if (
    !(
      inside(grid.start) &&
      inside(grid.goal) &&
      grid.walls.every(inside) &&
      requiredCells.every(inside)
    )
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["grid"],
      message: "Ô đầu, ô đích, tường và ô bắt buộc đều phải nằm trong lưới.",
    });
    return;
  }
  if (sameCell(grid.start, grid.goal)) {
    ctx.addIssue({
      code: "custom",
      path: ["grid", "goal"],
      message: "Ô đầu và ô đích phải khác nhau.",
    });
    return;
  }
  if (findDrawableRoute(grid, requiredCells) === null) {
    ctx.addIssue({
      code: "custom",
      path: ["grid", "walls"],
      message:
        "Không có đường vẽ được (không quay đầu) từ ô đầu tới ô đích đi qua đủ ô bắt buộc: màn không thắng được.",
    });
  }
}

/**
 * Biến thể `maze-stroke`: dẫn nhân vật từ ô đầu tới ô đích trên lưới có tường bằng nét vẽ
 * (`stroke_path`), chạm/thả từng ô (`draw_step`, `tap_cell`) hoặc mũi tên (`move_arrow`); đi qua
 * đủ ô bắt buộc (GT-013 `input_mode = draw`). Nét dừng ở tường; vẽ ngược một ô là lùi.
 */
export const MazeSchema = z
  .object({ variant: z.literal("maze-stroke"), ...mazeFields })
  .superRefine(refineMazeParams);

/**
 * Biến thể `sequence/maze` (GT-013 `input_mode = arrows`): cùng bộ máy và cùng hợp đồng với
 * `maze-stroke`, chỉ khác tên biến thể. Luật chấm KHÔNG đổi theo `input_mode` ở legacy
 * (`validateAction` không đọc nó, chỉ `toAction` chọn loại action), nên hai biến thể nhận cùng
 * tập action; việc khác nhau (chạm ô kề -> `move_arrow`, vẽ nét -> `stroke_path`) là của adapter.
 */
export const MazeStepsSchema = z
  .object({ variant: z.literal("maze"), ...mazeFields })
  .superRefine(refineMazeParams);

export type MazeParams = z.output<typeof MazeSchema>;
export type MazeStepsParams = z.output<typeof MazeStepsSchema>;

function readCell(data: GameAction["data"]): MazeCell | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const row = Reflect.get(data, "row");
  const col = Reflect.get(data, "col");
  return typeof row === "number" && typeof col === "number"
    ? { row, col }
    : null;
}

function readCells(data: GameAction["data"]): MazeCell[] {
  if (typeof data !== "object" || data === null) {
    return [];
  }
  const raw = Reflect.get(data, "cells");
  if (!Array.isArray(raw)) {
    return [];
  }
  const out: MazeCell[] = [];
  for (const item of raw) {
    const cell = readCell(item);
    if (cell) {
      out.push(cell);
    }
  }
  return out;
}

function readSide(data: GameAction["data"]): MazeSide | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const side = Reflect.get(data, "side");
  return side === "n" || side === "e" || side === "s" || side === "w"
    ? side
    : null;
}

const CELL_ACTIONS: ReadonlySet<string> = new Set(["draw_step", "tap_cell"]);

export class MazeRules implements StrokeRules {
  private readonly params: MazeCoreParams;
  private readonly tracker: MazePathTracker;
  private won = false;
  private closed = false;
  private wrongCount = 0;

  constructor(params: MazeCoreParams) {
    this.params = params;
    this.tracker = new MazePathTracker(params.grid);
  }

  reset(): void {
    this.tracker.reset();
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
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

  get path(): readonly MazeCell[] {
    return this.tracker.getPath();
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed);
  }

  checkWin(): boolean {
    return !this.closed && this.tracker.isComplete(this.params.requiredCells);
  }

  /** Ô mà action đích tới: `draw_step`/`tap_cell` theo `row`/`col`, `move_arrow` theo `side`. */
  private actionCell(action: GameAction): MazeCell | null {
    if (CELL_ACTIONS.has(action.type)) {
      return readCell(action.data);
    }
    const side = action.type === "move_arrow" ? readSide(action.data) : null;
    return side ? cellTowards(this.tracker.getHead(), side) : null;
  }

  private isLegalStep(cell: MazeCell): boolean {
    return canMove(this.params.grid, this.tracker.getHead(), cell);
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    if (action.type === "submit_path") {
      return this.checkWin() ? ACTION_CORRECT : ACTION_RETRY;
    }
    const first =
      action.type === "stroke_path"
        ? readCells(action.data)[0]
        : this.actionCell(action);
    return first && this.isLegalStep(first) ? ACTION_CORRECT : ACTION_IGNORED;
  }

  private step(cell: MazeCell): MazeStepResult {
    if (!this.isAcceptingInput()) {
      return { status: "blocked", path: this.tracker.getPath() };
    }
    const result = this.tracker.step(cell);
    if (result.status === "blocked") {
      this.wrongCount += 1;
      if (!this.params.allowRetry && result.blocked_reason === "wall") {
        this.closed = true;
      }
    }
    return result;
  }

  private submit(): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    if (this.checkWin()) {
      this.won = true;
      return;
    }
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  private commitStroke(cells: readonly MazeCell[]): void {
    for (const cell of cells) {
      const result = this.step(cell);
      if (result.status === "blocked" || this.closed) {
        return;
      }
      if (this.checkWin()) {
        this.submit();
        return;
      }
    }
  }

  commit(action: GameAction): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    if (action.type === "stroke_path") {
      this.commitStroke(readCells(action.data));
      return;
    }
    const cell = this.actionCell(action);
    if (cell) {
      this.step(cell);
      if (!this.closed && this.checkWin()) {
        this.submit();
      }
    } else if (action.type === "submit_path") {
      this.submit();
    }
  }

  /** Không có luật theo thời gian: legacy `update` chỉ chạy hiệu ứng bước chân và rung. */
  tick(_deltaMs: number): void {
    // Không có gì để làm.
  }
}
