import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import type { GridRules } from "./grid-rule-rules.js";

/**
 * Biến thể `pattern`, luật `weave`: lưới dệt `rows x cols` với `palette.length` màu. Hai ô cùng
 * hàng (hoặc cùng cột) cách nhau `d` ô phải CÙNG màu khi `d` chia hết cho số màu, và KHÁC màu
 * khi không chia hết (GT-033). Đặt sợi vào ô trống: đúng khi không phá luật hàng/cột và khớp
 * lời giải; sai vẫn nằm trên lưới để trẻ gỡ. Thắng khi lưới kín và mọi hàng, cột hợp luật.
 */
export const WeaveSchema = z
  .object({
    variant: z.literal("pattern"),
    rule: z.literal("weave"),
    rows: z.number().int().min(2).max(5),
    cols: z.number().int().min(2).max(5),
    /** Id các màu sợi; số màu là chu kỳ của luật. */
    palette: z.array(z.string().min(1)).min(2).max(4),
    /** `rows * cols` ô; `null` là ô trống. */
    cells: z.array(z.string().min(1).nullable()),
    /** Lời giải đầy đủ `rows * cols` ô (adapter tính; khớp ô cho sẵn, hợp luật). */
    solution: z.array(z.string().min(1)),
    /** `false`: một sợi đặt sai đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const issue = (path: string, message: string): void =>
      ctx.addIssue({ code: "custom", path: [path], message });
    const total = params.rows * params.cols;
    if (new Set(params.palette).size !== params.palette.length) {
      issue("palette", "id màu trùng nhau.");
      return;
    }
    if (params.cells.length !== total || params.solution.length !== total) {
      issue("cells", "cells và solution phải đủ rows*cols ô.");
      return;
    }
    if (
      params.cells.some((c) => c !== null && !params.palette.includes(c)) ||
      params.solution.some((c) => !params.palette.includes(c))
    ) {
      issue("cells", "ô mang màu không có trong palette.");
      return;
    }
    if (!params.cells.includes(null)) {
      issue("cells", "phải có ít nhất một ô trống.");
      return;
    }
    if (params.cells.some((c, i) => c !== null && c !== params.solution[i])) {
      issue("solution", "solution không khớp ô cho sẵn.");
      return;
    }
    if (
      !areWeaveCellsValid(
        params.rows,
        params.cols,
        params.solution,
        params.palette.length
      )
    ) {
      issue(
        "solution",
        "solution vi phạm luật hàng/cột: màn không thắng được."
      );
    }
  });

export type WeaveParams = z.output<typeof WeaveSchema>;

function isPairConsistent(
  a: string,
  b: string,
  dist: number,
  period: number
): boolean {
  return dist % period === 0 ? a === b : a !== b;
}

/** Một hàng/cột hợp luật: mọi cặp ô đã điền nhất quán theo khoảng cách (ô trống bỏ qua). */
export function isWeaveLineValid(
  line: readonly (string | null)[],
  period: number
): boolean {
  if (period < 2) {
    return false;
  }
  for (let i = 0; i < line.length; i++) {
    const a = line[i];
    if (!a) {
      continue;
    }
    for (let j = i + 1; j < line.length; j++) {
      const b = line[j];
      if (b && !isPairConsistent(a, b, j - i, period)) {
        return false;
      }
    }
  }
  return true;
}

function rowOf(
  cells: readonly (string | null)[],
  cols: number,
  row: number
): (string | null)[] {
  return Array.from({ length: cols }, (_, c) => cells[row * cols + c] ?? null);
}

function colOf(
  cells: readonly (string | null)[],
  rows: number,
  cols: number,
  col: number
): (string | null)[] {
  return Array.from({ length: rows }, (_, r) => cells[r * cols + col] ?? null);
}

export function areWeaveCellsValid(
  rows: number,
  cols: number,
  cells: readonly (string | null)[],
  period: number
): boolean {
  if (cells.length !== rows * cols || period < 2) {
    return false;
  }
  for (let r = 0; r < rows; r++) {
    if (!isWeaveLineValid(rowOf(cells, cols, r), period)) {
      return false;
    }
  }
  for (let c = 0; c < cols; c++) {
    if (!isWeaveLineValid(colOf(cells, rows, cols, c), period)) {
      return false;
    }
  }
  return true;
}

const SELECT_ACTIONS: ReadonlySet<string> = new Set([
  "select_palette",
  "select_color",
  "pick_yarn",
]);
const PLACE_ACTIONS: ReadonlySet<string> = new Set([
  "place_yarn",
  "tap_cell",
  "fill_cell",
  "drop_yarn",
]);
const REMOVE_ACTIONS: ReadonlySet<string> = new Set([
  "remove_yarn",
  "undo_yarn",
]);

interface Payload {
  readonly cellIndex: number | null;
  readonly colorId: string | null;
}

function readCellIndex(data: object): number | null {
  const raw =
    Reflect.get(data, "cell_index") ??
    Reflect.get(data, "index") ??
    Reflect.get(data, "slot_index");
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === "string" && raw.trim() !== "") {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readPayload(data: GameAction["data"]): Payload {
  if (!data || typeof data !== "object") {
    return { cellIndex: null, colorId: null };
  }
  const color = Reflect.get(data, "color_id");
  return {
    cellIndex: readCellIndex(data),
    colorId: typeof color === "string" ? color : null,
  };
}

export class WeaveRules implements GridRules {
  private placed: (string | null)[] = [];
  private selectedColorId: string | null = null;
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: WeaveParams;

  constructor(params: WeaveParams) {
    this.params = params;
    this.reset();
  }

  get isWon(): boolean {
    return this.won || this.solved();
  }

  get isClosed(): boolean {
    return this.closed;
  }

  get wrongAttempts(): number {
    return this.wrongCount;
  }

  get cells(): readonly (string | null)[] {
    return this.placed;
  }

  get selected(): string | null {
    return this.selectedColorId;
  }

  reset(): void {
    this.placed = [...this.params.cells];
    this.selectedColorId = null;
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  isAcceptingInput(): boolean {
    return !(this.isWon || this.closed);
  }

  tick(_deltaMs: number): void {
    // Luật không dùng thời gian.
  }

  private solved(): boolean {
    const { rows, cols, palette } = this.params;
    return (
      this.placed.length === rows * cols &&
      this.placed.every((c) => c !== null) &&
      areWeaveCellsValid(rows, cols, this.placed, palette.length)
    );
  }

  private isEditable(cellIndex: number | null): cellIndex is number {
    return (
      cellIndex !== null &&
      cellIndex >= 0 &&
      cellIndex < this.params.rows * this.params.cols &&
      this.params.cells[cellIndex] === null
    );
  }

  /** Đúng khi đặt `colorId` vào ô không phá luật hàng/cột và khớp lời giải. */
  private isPlacementCorrect(cellIndex: number, colorId: string): boolean {
    const { rows, cols, palette } = this.params;
    const candidate = [...this.placed];
    candidate[cellIndex] = colorId;
    const row = Math.floor(cellIndex / cols);
    const col = cellIndex % cols;
    return (
      isWeaveLineValid(rowOf(candidate, cols, row), palette.length) &&
      isWeaveLineValid(colOf(candidate, rows, cols, col), palette.length) &&
      colorId === this.params.solution[cellIndex]
    );
  }

  private selectedColor(action: GameAction): string | null {
    const payload = readPayload(action.data);
    if (payload.colorId) {
      return payload.colorId;
    }
    if (action.data && typeof action.data === "object") {
      const id = Reflect.get(action.data, "id");
      return typeof id === "string" ? id : null;
    }
    return null;
  }

  /** Màu định đặt: `color_id` trong payload, vắng thì màu đang chọn; ngoài palette -> `null`. */
  private colorToPlace(payload: Payload): string | null {
    const id = payload.colorId ?? this.selectedColorId;
    return id && this.params.palette.includes(id) ? id : null;
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    const payload = readPayload(action.data);
    if (SELECT_ACTIONS.has(action.type)) {
      const id = this.selectedColor(action);
      return id && this.params.palette.includes(id)
        ? ACTION_CORRECT
        : ACTION_IGNORED;
    }
    if (PLACE_ACTIONS.has(action.type)) {
      const color = this.colorToPlace(payload);
      if (!(this.isEditable(payload.cellIndex) && color)) {
        return ACTION_IGNORED;
      }
      return this.isPlacementCorrect(payload.cellIndex, color)
        ? ACTION_CORRECT
        : ACTION_RETRY;
    }
    if (REMOVE_ACTIONS.has(action.type)) {
      return this.isEditable(payload.cellIndex) &&
        this.placed[payload.cellIndex]
        ? ACTION_CORRECT
        : ACTION_IGNORED;
    }
    return ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    const payload = readPayload(action.data);
    if (SELECT_ACTIONS.has(action.type)) {
      const id = this.selectedColor(action);
      if (id && this.params.palette.includes(id)) {
        this.selectedColorId = id;
      }
    } else if (PLACE_ACTIONS.has(action.type)) {
      const color = this.colorToPlace(payload);
      if (this.isEditable(payload.cellIndex) && color) {
        this.placeYarn(payload.cellIndex, color);
      }
    } else if (
      REMOVE_ACTIONS.has(action.type) &&
      this.isEditable(payload.cellIndex)
    ) {
      this.placed[payload.cellIndex] = null;
    }
  }

  private placeYarn(cellIndex: number, colorId: string): void {
    const correct = this.isPlacementCorrect(cellIndex, colorId);
    this.placed[cellIndex] = colorId;
    this.selectedColorId = colorId;
    if (!correct) {
      this.wrongCount += 1;
      if (!this.params.allowRetry) {
        this.closed = true;
      }
    }
    if (this.solved()) {
      this.won = true;
    }
  }
}
