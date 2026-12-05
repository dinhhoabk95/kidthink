import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  type ConstraintViolation,
  countSudokuSolutions,
  findConstraintViolations,
  isSudokuCompleteAndValid,
  type SudokuCell,
  type SudokuGrid,
} from "@mindkid/play-rules/systems/constraint-system";
import { z } from "zod";
import type { GridRules } from "./grid-rule-rules.js";

const cellSchema = z.object({
  row: z.number().int().min(0).max(3),
  col: z.number().int().min(0).max(3),
  symbolId: z.string().min(1).nullable(),
});

/**
 * Biến thể `fill`: điền lưới nhỏ (2x2, 3x3, 4x4) sao cho mỗi hàng, mỗi cột (và vùng 2x2 ở lưới
 * 4x4 khi `regions: "row_col_box"`) không có hai hình giống nhau (GT-015). Ô cho sẵn không đổi
 * được; điền trùng là một lần sai nhưng hình vẫn nằm trên lưới để trẻ tự gỡ.
 */
export const FillSchema = z
  .object({
    variant: z.literal("fill"),
    size: z.union([z.literal(2), z.literal(3), z.literal(4)]),
    /** Id các hình có thể điền; đúng `size` hình. */
    symbols: z.array(z.string().min(1)).min(2).max(4),
    /** Đủ `size * size` ô; `symbolId = null` là ô trống. */
    cells: z.array(cellSchema).min(4).max(16),
    regions: z.enum(["row_col", "row_col_box"]).default("row_col"),
    /** `false`: một lần điền trùng đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const issue = (message: string): void =>
      ctx.addIssue({ code: "custom", path: ["cells"], message });
    const { size, symbols, cells } = params;
    if (new Set(symbols).size !== symbols.length || symbols.length !== size) {
      issue("symbols phải khác nhau và đúng `size` hình.");
      return;
    }
    const coords = new Set(cells.map((c) => `${c.row},${c.col}`));
    const inRange = cells.every((c) => c.row < size && c.col < size);
    if (
      cells.length !== size * size ||
      coords.size !== cells.length ||
      !inRange
    ) {
      issue("cells phải đủ size*size toạ độ hợp lệ, không trùng.");
      return;
    }
    if (
      cells.some((c) => c.symbolId !== null && !symbols.includes(c.symbolId))
    ) {
      issue("ô cho sẵn mang hình không có trong symbols.");
      return;
    }
    if (!cells.some((c) => c.symbolId === null)) {
      issue("phải có ít nhất một ô trống để trẻ điền.");
      return;
    }
    const grid: SudokuGrid<string> = {
      size,
      regions: params.regions,
      cells: cells.map((c) => ({ row: c.row, col: c.col, value: c.symbolId })),
    };
    if (countSudokuSolutions(grid, symbols, 1) < 1) {
      issue(
        "lưới vô nghiệm (ô cho sẵn đã vi phạm hoặc không điền kín được): màn không thắng được."
      );
    }
  });

export type FillParams = z.output<typeof FillSchema>;

interface CellState {
  value: string | null;
  readonly isInitial: boolean;
}

interface Override {
  readonly clearKey?: string;
  readonly setRow: number;
  readonly setCol: number;
  readonly setValue: string;
}

interface Fields {
  readonly r: number | null;
  readonly c: number | null;
  readonly fr: number | null;
  readonly fc: number | null;
  readonly sym: string | null | undefined;
}

function readNumber(data: GameAction["data"], key: string): number | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const value = Reflect.get(data, key);
  return typeof value === "number" ? value : null;
}

function readFields(data: GameAction["data"]): Fields {
  const raw =
    typeof data === "object" && data !== null
      ? Reflect.get(data, "symbol_id")
      : undefined;
  return {
    r: readNumber(data, "row"),
    c: readNumber(data, "col"),
    fr: readNumber(data, "from_row"),
    fc: readNumber(data, "from_col"),
    sym: raw === null || typeof raw === "string" ? raw : undefined,
  };
}

const key = (row: number, col: number): string => `${row},${col}`;

export class FillRules implements GridRules {
  private readonly cells = new Map<string, CellState>();
  private violations: readonly ConstraintViolation[] = [];
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: FillParams;

  constructor(params: FillParams) {
    this.params = params;
    this.reset();
  }

  get isWon(): boolean {
    return this.won;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  /** Số lần điền trùng. */
  get wrongAttempts(): number {
    return this.wrongCount;
  }

  getCell(row: number, col: number): string | null | undefined {
    return this.cells.get(key(row, col))?.value;
  }

  getViolations(): readonly ConstraintViolation[] {
    return this.violations;
  }

  isConflicted(row: number, col: number): boolean {
    return this.violations.some((v) => v.row === row && v.col === col);
  }

  reset(): void {
    const { size, cells } = this.params;
    const givens = new Map(cells.map((c) => [key(c.row, c.col), c.symbolId]));
    this.cells.clear();
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const value = givens.get(key(row, col)) ?? null;
        this.cells.set(key(row, col), { value, isInitial: value !== null });
      }
    }
    this.violations = findConstraintViolations(this.gridOf());
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed);
  }

  tick(_deltaMs: number): void {
    // Luật không dùng thời gian.
  }

  private gridOf(override?: Override): SudokuGrid<string> {
    const { size, regions } = this.params;
    const cells: SudokuCell<string>[] = [];
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const k = key(row, col);
        let value =
          override?.clearKey === k ? null : (this.cells.get(k)?.value ?? null);
        if (override && override.setRow === row && override.setCol === col) {
          value = override.setValue;
        }
        cells.push({ row, col, value });
      }
    }
    return { size, cells, regions };
  }

  validate(action: GameAction): ActionResult {
    const f = readFields(action.data);
    if (!this.isAcceptingInput() || f.r === null || f.c === null || !f.sym) {
      return ACTION_IGNORED;
    }
    const target = this.cells.get(key(f.r, f.c));
    if (!target || target.isInitial || !this.params.symbols.includes(f.sym)) {
      return ACTION_IGNORED;
    }
    let clearKey: string | undefined;
    if (action.type === "move_cell") {
      clearKey = `${f.fr},${f.fc}`;
      const from = this.cells.get(clearKey);
      if (!from || from.isInitial || !from.value) {
        return ACTION_IGNORED;
      }
    } else if (action.type !== "fill_cell") {
      return ACTION_IGNORED;
    }
    const grid = this.gridOf({
      clearKey,
      setRow: f.r,
      setCol: f.c,
      setValue: f.sym,
    });
    const { r, c } = f;
    return findConstraintViolations(grid).some(
      (v) => v.row === r && v.col === c
    )
      ? ACTION_RETRY
      : ACTION_CORRECT;
  }

  commit(action: GameAction): void {
    const f = readFields(action.data);
    if (!this.isAcceptingInput() || f.r === null || f.c === null) {
      return;
    }
    if (action.type === "clear_cell") {
      this.fillCell(f.r, f.c, null);
    } else if (action.type === "move_cell" && f.fr !== null && f.fc !== null) {
      if (f.sym && this.fillCell(f.fr, f.fc, null)) {
        this.fillCell(f.r, f.c, f.sym);
      }
    } else if (action.type === "fill_cell" && f.sym !== undefined) {
      this.fillCell(f.r, f.c, f.sym);
    }
  }

  /** Đặt/xoá một ô; `true` khi ô đổi được (kể cả khi lần điền đó đóng màn). */
  private fillCell(row: number, col: number, symbolId: string | null): boolean {
    if (!this.isAcceptingInput()) {
      return false;
    }
    const k = key(row, col);
    const state = this.cells.get(k);
    if (!state || state.isInitial) {
      return false;
    }
    if (symbolId !== null && !this.params.symbols.includes(symbolId)) {
      return false;
    }
    this.cells.set(k, { ...state, value: symbolId });
    this.violations = findConstraintViolations(this.gridOf());
    if (symbolId !== null && this.isConflicted(row, col)) {
      this.wrongCount += 1;
      if (!this.params.allowRetry) {
        this.closed = true;
        return true;
      }
    }
    if (isSudokuCompleteAndValid(this.gridOf())) {
      this.won = true;
    }
    return true;
  }
}
