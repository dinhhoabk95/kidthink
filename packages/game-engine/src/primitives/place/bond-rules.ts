import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { readRawString } from "../shared.js";
import type { PlaceRules } from "./place-rules.js";

function issue(
  ctx: z.RefinementCtx,
  path: readonly string[],
  message: string
): void {
  ctx.addIssue({ code: "custom", path: [...path], message });
}

function canSubsetSum(
  values: readonly number[],
  k: number,
  sum: number,
  idx = 0
): boolean {
  if (k === 0) {
    return sum === 0;
  }
  if (sum < 0 || values.length - idx < k) {
    return false;
  }
  for (let i = idx; i <= values.length - k; i++) {
    if (canSubsetSum(values, k - 1, sum - (values[i] ?? 0), i + 1)) {
      return true;
    }
  }
  return false;
}

const bondPartSchema = z.object({
  id: z.string().min(1),
  value: z.number().int().min(0),
  isTarget: z.boolean(),
});

const bondOptionSchema = z.object({
  id: z.string().min(1),
  value: z.number().int().min(0),
  isCorrect: z.boolean(),
});

/** Nối số tách/gộp (GT-007 chế độ `bond`): chọn option điền vào phần đích để cộng bằng `whole`. */
export const ValuedBondSchema = z
  .object({
    rule: z.literal("bond"),
    whole: z.number().int().min(1),
    parts: z.array(bondPartSchema).min(2).max(3),
    options: z.array(bondOptionSchema).min(2),
  })
  .superRefine((params, ctx) => {
    const partIds = new Set<string>();
    for (const part of params.parts) {
      if (partIds.has(part.id)) {
        issue(ctx, ["parts"], `id phần trùng: '${part.id}'.`);
      }
      partIds.add(part.id);
    }

    const optionIds = new Set<string>();
    for (const opt of params.options) {
      if (optionIds.has(opt.id)) {
        issue(ctx, ["options"], `id lựa chọn trùng: '${opt.id}'.`);
      }
      optionIds.add(opt.id);
    }

    const targets = params.parts.filter((p) => p.isTarget);
    if (targets.length === 0) {
      issue(
        ctx,
        ["parts"],
        "Cần ít nhất một phần đích (isTarget=true) — màn không thắng được."
      );
      return;
    }

    const knownSum = params.parts
      .filter((p) => !p.isTarget)
      .reduce((sum, p) => sum + p.value, 0);
    const needed = params.whole - knownSum;
    const optionValues = params.options.map((o) => o.value);
    if (!canSubsetSum(optionValues, targets.length, needed)) {
      issue(
        ctx,
        ["options"],
        "Không tồn tại tổ hợp lựa chọn thoả tổng whole — màn không thắng được."
      );
    }
  });

const candyTraySchema = z.object({
  id: z.string().min(1),
  locked: z.boolean(),
  goal: z.number().int().min(0),
  initial: z.number().int().min(0),
});

/** Chia kẹo vật thật (GT-007 chế độ `candy-split`): di chuyển kẹo giữa đĩa và các khay. */
export const ValuedCandySplitSchema = z
  .object({
    rule: z.literal("candy-split"),
    whole: z.number().int().min(1),
    trays: z.array(candyTraySchema).min(2).max(3),
  })
  .superRefine((params, ctx) => {
    const trayIds = new Set<string>();
    for (const tray of params.trays) {
      if (trayIds.has(tray.id)) {
        issue(ctx, ["trays"], `id khay trùng: '${tray.id}'.`);
      }
      trayIds.add(tray.id);
    }

    const lockedSum = params.trays
      .filter((t) => t.locked)
      .reduce((sum, t) => sum + t.initial, 0);
    if (lockedSum > params.whole) {
      issue(
        ctx,
        ["trays"],
        "Tổng kẹo ở khay khoá vượt quá whole — màn không thắng được."
      );
      return;
    }

    if (params.trays.every((t) => t.locked)) {
      issue(
        ctx,
        ["trays"],
        "Cần ít nhất một khay mở (locked=false) — màn không thắng được."
      );
      return;
    }

    const isFreeSplit = params.trays.every((t) => !t.locked);
    if (isFreeSplit) {
      if (params.whole < params.trays.length) {
        issue(
          ctx,
          ["whole"],
          "Chế độ chia tự do cần whole >= số khay để mỗi khay có ít nhất 1 kẹo."
        );
      }
      return;
    }

    const openGoalSum = params.trays
      .filter((t) => !t.locked)
      .reduce((sum, t) => sum + t.goal, 0);
    if (lockedSum + openGoalSum !== params.whole) {
      issue(
        ctx,
        ["trays"],
        "Tổng kẹo khay khoá và mục tiêu các khay mở không bằng whole — màn không thắng được."
      );
    }
  });

type ParsedBond = z.output<typeof ValuedBondSchema>;
type BondOption = ParsedBond["options"][number];
type ParsedCandySplit = z.output<typeof ValuedCandySplitSchema>;

function isUsedElsewhere(
  ids: ReadonlyMap<string, string>,
  partId: string,
  optId: string
): boolean {
  for (const [pId, usedId] of ids) {
    if (pId !== partId && usedId === optId) {
      return true;
    }
  }
  return false;
}

export class ValuedBondRules implements PlaceRules {
  private readonly filledParts = new Map<string, number>();
  private readonly filledOptionIds = new Map<string, string>();
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: ParsedBond;
  private readonly allowRetry: boolean;

  constructor(params: ParsedBond, allowRetry: boolean) {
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
    return new Map(this.filledOptionIds);
  }

  getFilledParts(): ReadonlyMap<string, number> {
    return new Map(this.filledParts);
  }

  getProgress(): number {
    return this.filledParts.size;
  }

  reset(): void {
    this.filledParts.clear();
    this.filledOptionIds.clear();
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  private computeKnownSum(excludePartId?: string): number {
    let sum = 0;
    for (const part of this.params.parts) {
      if (!part.isTarget) {
        sum += part.value;
      } else if (part.id !== excludePartId && this.filledParts.has(part.id)) {
        sum += this.filledParts.get(part.id) ?? 0;
      }
    }
    return sum;
  }

  private getTargetPartId(): string {
    const open = this.params.parts.find(
      (p) => p.isTarget && !this.filledParts.has(p.id)
    );
    const fallback =
      this.params.parts.find((p) => p.isTarget) ?? this.params.parts[0];
    return fallback ? (open ?? fallback).id : "part_0";
  }

  private canSatisfy(targetId: string, option: BondOption): boolean {
    const target = this.params.parts.find((p) => p.id === targetId);
    if (
      !target?.isTarget ||
      isUsedElsewhere(this.filledOptionIds, targetId, option.id)
    ) {
      return false;
    }
    const partial = this.computeKnownSum(targetId) + option.value;
    const rem = this.params.parts.filter(
      (p) => p.isTarget && p.id !== targetId && !this.filledParts.has(p.id)
    ).length;
    if (rem === 0) {
      const exact =
        this.filledParts.size === 0 &&
        option.isCorrect &&
        option.value === target.value;
      return partial === this.params.whole || exact;
    }
    const unused = this.params.options
      .filter(
        (o) =>
          o.id !== option.id &&
          !isUsedElsewhere(this.filledOptionIds, targetId, o.id)
      )
      .map((o) => o.value);
    return canSubsetSum(unused, rem, this.params.whole - partial);
  }

  private isBondComplete(): boolean {
    const targets = this.params.parts.filter((p) => p.isTarget);
    if (targets.length === 0) {
      return true;
    }
    if (!targets.every((p) => this.filledParts.has(p.id))) {
      return false;
    }
    const total = this.params.parts.reduce(
      (sum, p) =>
        sum + (p.isTarget ? (this.filledParts.get(p.id) ?? 0) : p.value),
      0
    );
    return (
      total === this.params.whole ||
      targets.every((p) => this.filledParts.get(p.id) === p.value)
    );
  }

  validate(action: GameAction): ActionResult {
    if (action.type !== "fill_part" && action.type !== "tap_option") {
      return ACTION_IGNORED;
    }
    const optionId = readRawString(action, "option_id");
    const option = this.params.options.find((o) => o.id === optionId);
    if (!option) {
      return ACTION_RETRY;
    }
    const targetId = readRawString(action, "part_id") ?? this.getTargetPartId();
    return this.canSatisfy(targetId, option) ? ACTION_CORRECT : ACTION_RETRY;
  }

  commit(action: GameAction): void {
    if (action.type !== "fill_part") {
      return;
    }
    const optionId = readRawString(action, "option_id");
    if (!optionId) {
      return;
    }
    const targetId = readRawString(action, "part_id") ?? this.getTargetPartId();
    const targetPart = this.params.parts.find((p) => p.id === targetId);
    const option = this.params.options.find((o) => o.id === optionId);
    if (!(option && targetPart?.isTarget)) {
      return;
    }
    if (this.canSatisfy(targetId, option)) {
      this.filledParts.set(targetId, option.value);
      this.filledOptionIds.set(targetId, option.id);
      if (this.isBondComplete()) {
        this.won = true;
      }
      return;
    }
    this.wrongCount += 1;
    if (!this.allowRetry) {
      this.closed = true;
    }
  }
}

type CandyEndpoint =
  | { readonly kind: "plate" }
  | { readonly kind: "tray"; readonly index: number };

type CandyMoveOutcome = "moved" | "locked" | "noop";

function parseEndpoint(
  value: object | string | number | boolean | null | undefined
): CandyEndpoint | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const kind = Reflect.get(value, "kind");
  if (kind === "plate") {
    return { kind: "plate" };
  }
  const index = Reflect.get(value, "index");
  if (
    kind === "tray" &&
    typeof index === "number" &&
    Number.isInteger(index) &&
    index >= 0
  ) {
    return { kind: "tray", index };
  }
  return null;
}

function parseCandyMove(
  action: GameAction
): { readonly from: CandyEndpoint; readonly to: CandyEndpoint } | null {
  if (action.type !== "move_candy") {
    return null;
  }
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const from = parseEndpoint(Reflect.get(data, "from"));
  const to = parseEndpoint(Reflect.get(data, "to"));
  return from && to ? { from, to } : null;
}

export class ValuedCandySplitRules implements PlaceRules {
  private counts: number[] = [];
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: ParsedCandySplit;
  private readonly allowRetry: boolean;

  constructor(params: ParsedCandySplit, allowRetry: boolean) {
    this.params = params;
    this.allowRetry = allowRetry;
    this.initCounts();
  }

  private initCounts(): void {
    let budget = this.params.whole;
    this.counts = this.params.trays.map((t) => {
      const c = t.locked ? Math.min(t.initial, budget) : 0;
      budget -= c;
      return c;
    });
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

  get remaining(): number {
    return Math.max(
      0,
      this.params.whole - this.counts.reduce((a, b) => a + b, 0)
    );
  }

  countOf(trayIndex: number): number {
    return this.counts[trayIndex] ?? 0;
  }

  getPlacements(): ReadonlyMap<string, string> {
    return new Map(
      this.params.trays.map((t, i) => [t.id, String(this.countOf(i))])
    );
  }

  getProgress(): number {
    return this.params.whole - this.remaining;
  }

  reset(): void {
    this.initCounts();
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  private get isFreeSplit(): boolean {
    return this.params.trays.every((t) => !t.locked);
  }

  private isLocked(pt: CandyEndpoint): boolean {
    return pt.kind === "tray" && this.params.trays[pt.index]?.locked === true;
  }

  private leavesEmptyTray(to: CandyEndpoint): boolean {
    if (!this.isFreeSplit || to.kind !== "tray") {
      return false;
    }
    const empty = this.params.trays.filter(
      (_, i) => i !== to.index && this.countOf(i) === 0
    ).length;
    return this.remaining - 1 < empty;
  }

  private isOutOfBounds(pt: CandyEndpoint): boolean {
    return (
      pt.kind === "tray" &&
      (pt.index < 0 || pt.index >= this.params.trays.length)
    );
  }

  private preview(from: CandyEndpoint, to: CandyEndpoint): CandyMoveOutcome {
    if (this.isOutOfBounds(from) || this.isOutOfBounds(to)) {
      return "noop";
    }
    if (from.kind === "plate" && to.kind === "plate") {
      return "noop";
    }
    if (from.kind === "tray" && to.kind === "tray" && from.index === to.index) {
      return "noop";
    }
    if (this.isLocked(from) || this.isLocked(to)) {
      return "locked";
    }
    if (from.kind === "plate") {
      if (this.remaining === 0) {
        return "noop";
      }
      return this.leavesEmptyTray(to) ? "locked" : "moved";
    }
    return this.countOf(from.index) > 0 ? "moved" : "noop";
  }

  private isCandyWon(): boolean {
    return (
      this.remaining === 0 &&
      this.params.trays.every((t, i) => {
        if (t.locked) {
          return true;
        }
        return this.isFreeSplit
          ? this.countOf(i) >= 1
          : this.countOf(i) === t.goal;
      })
    );
  }

  validate(action: GameAction): ActionResult {
    const move = parseCandyMove(action);
    if (!move) {
      return ACTION_IGNORED;
    }
    const outcome = this.preview(move.from, move.to);
    if (outcome === "moved") {
      return ACTION_CORRECT;
    }
    return outcome === "locked" ? ACTION_RETRY : ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    const move = parseCandyMove(action);
    if (!move) {
      return;
    }
    const outcome = this.preview(move.from, move.to);
    if (outcome === "locked") {
      this.wrongCount += 1;
      if (!this.allowRetry) {
        this.closed = true;
      }
      return;
    }
    if (outcome !== "moved") {
      return;
    }
    if (move.from.kind === "tray") {
      this.counts[move.from.index] = this.countOf(move.from.index) - 1;
    }
    if (move.to.kind === "tray") {
      this.counts[move.to.index] = this.countOf(move.to.index) + 1;
    }
    if (this.isCandyWon()) {
      this.won = true;
    }
  }
}
