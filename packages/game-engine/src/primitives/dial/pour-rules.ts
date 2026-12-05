import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import type { DialRules } from "./dial-rules.js";

const MAX_UNITS = 20;
const MAX_DEMO_MS = 5000;

const cupSchema = z.object({
  id: z.string().min(1),
  capacity: z.number().int().min(1).max(MAX_UNITS),
  fill: z.number().int().min(0).max(MAX_UNITS),
  /** Vạch đích riêng của cốc (`pour_to_mark`); vắng thì dùng `target` chung rồi tới dung tích. */
  target: z.number().int().min(0).max(MAX_UNITS).optional(),
});

export type PourCup = z.output<typeof cupSchema>;

/**
 * Biến thể `pour` (GT-032, so lượng chất lỏng). `more`/`less`/`same`: chạm cốc nhiều nước hơn,
 * ít hơn, hoặc cốc có lượng nước bằng cốc khác. `pour_to_mark`: rót (`adjust_cup`) tới vạch rồi
 * xác nhận (`confirm_pour`).
 */
export const PourSchema = z
  .object({
    variant: z.literal("pour"),
    questionType: z.enum(["more", "less", "same", "pour_to_mark"]),
    cups: z.array(cupSchema).min(2).max(4),
    /** Vạch đích chung của `pour_to_mark` cho cốc không có vạch riêng. */
    target: z.number().int().min(0).max(MAX_UNITS).optional(),
    /**
     * Màn trình diễn bảo toàn (rót giữa hai cốc khác hình): trong bấy nhiêu ms đầu input bị
     * đóng; 0 = không có. Việc tìm cặp cốc cùng mức khác hình là của adapter (hình cốc là
     * khái niệm vẽ, không nằm trong primitive).
     */
    conservationDemoMs: z.number().int().min(0).max(MAX_DEMO_MS).default(0),
    /** `false`: một lần chọn/xác nhận sai đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const ids = params.cups.map((c) => c.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["cups"],
        message: "id cốc trùng nhau.",
      });
    }
    for (const [index, cup] of params.cups.entries()) {
      if (cup.fill > cup.capacity || (cup.target ?? 0) > cup.capacity) {
        ctx.addIssue({
          code: "custom",
          path: ["cups", index],
          message: "Mức nước và vạch đích không được vượt dung tích cốc.",
        });
      }
    }
    if (params.questionType === "same") {
      const fills = params.cups.map((c) => c.fill);
      if (!fills.some((fill, i) => fills.indexOf(fill) !== i)) {
        ctx.addIssue({
          code: "custom",
          path: ["cups"],
          message:
            "Câu hỏi `same` cần ít nhất hai cốc cùng mức nước: màn không thắng được.",
        });
      }
    }
    if (params.questionType !== "pour_to_mark") {
      return;
    }
    if (params.conservationDemoMs > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["conservationDemoMs"],
        message: "Màn trình diễn bảo toàn chỉ dùng cho câu hỏi so sánh.",
      });
    }
    const explicit = params.cups.filter((c) => c.target !== undefined);
    const reachable =
      explicit.length > 0 ||
      params.target === undefined ||
      params.cups.some((c) => (params.target ?? 0) <= c.capacity);
    if (!reachable) {
      ctx.addIssue({
        code: "custom",
        path: ["target"],
        message:
          "Vạch đích chung vượt dung tích mọi cốc: màn không thắng được.",
      });
    }
  });

export type PourParams = z.output<typeof PourSchema>;

interface PourPayload {
  readonly cupId?: string;
  readonly id?: string;
  readonly optionId?: string;
  readonly delta?: number;
  readonly fillUnits?: number;
}

function readString(obj: object, key: string): string | undefined {
  const value = Reflect.get(obj, key);
  return typeof value === "string" ? value : undefined;
}

function readNumber(obj: object, key: string): number | undefined {
  const value = Reflect.get(obj, key);
  return typeof value === "number" ? value : undefined;
}

function readPayload(action: GameAction): PourPayload {
  const raw = action.data;
  if (typeof raw !== "object" || raw === null) {
    return {};
  }
  return {
    cupId: readString(raw, "cup_id"),
    id: readString(raw, "id"),
    optionId: readString(raw, "option_id"),
    delta: readNumber(raw, "delta"),
    fillUnits: readNumber(raw, "fill_units"),
  };
}

const SELECT_ACTIONS: ReadonlySet<string> = new Set([
  "select_cup",
  "tap_cup",
  "choose_cup",
  "select_option",
]);
const ADJUST_ACTIONS: ReadonlySet<string> = new Set(["adjust_cup", "pour_cup"]);

export class PourRules implements DialRules {
  private readonly params: PourParams;
  private readonly fills = new Map<string, number>();
  private selectedCup: string | null = null;
  private won = false;
  private closed = false;
  private wrongCount = 0;
  private hintMarks = false;
  private demoElapsedMs = 0;

  constructor(params: PourParams) {
    this.params = params;
    this.reset();
  }

  reset(): void {
    this.fills.clear();
    for (const cup of this.params.cups) {
      this.fills.set(cup.id, cup.fill);
    }
    this.selectedCup = null;
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
    this.hintMarks = false;
    this.demoElapsedMs = 0;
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

  get selectedCupId(): string | null {
    return this.selectedCup;
  }

  get hintMarksShown(): boolean {
    return this.hintMarks;
  }

  fillOf(cupId: string): number {
    return this.fills.get(cupId) ?? 0;
  }

  get isDemoActive(): boolean {
    return (
      this.params.conservationDemoMs > 0 &&
      this.demoElapsedMs < this.params.conservationDemoMs
    );
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed || this.isDemoActive);
  }

  checkWin(): boolean {
    return this.won;
  }

  private targetOf(cup: PourCup): number {
    return cup.target ?? this.params.target ?? cup.capacity;
  }

  private isCupCorrect(cup: PourCup): boolean {
    const fill = this.fillOf(cup.id);
    const fills = this.params.cups.map((c) => this.fillOf(c.id));
    switch (this.params.questionType) {
      case "more":
        return fill === Math.max(...fills);
      case "less":
        return fill === Math.min(...fills);
      case "same":
        return fills.filter((f) => f === fill).length >= 2;
      default:
        return fill === this.targetOf(cup);
    }
  }

  private get isPourMode(): boolean {
    return this.params.questionType === "pour_to_mark";
  }

  private findCup(cupId: string | undefined): PourCup | undefined {
    return this.params.cups.find((c) => c.id === cupId);
  }

  /** Cốc đang rót: theo id; không id thì cốc đã chọn, rồi cốc chưa đúng đầu tiên, rồi cốc đầu. */
  private resolvePourTarget(cupId?: string): PourCup | null {
    if (cupId) {
      return this.findCup(cupId) ?? null;
    }
    const selected = this.findCup(this.selectedCup ?? undefined);
    if (selected) {
      return selected;
    }
    return (
      this.params.cups.find((c) => !this.isCupCorrect(c)) ??
      this.params.cups[0] ??
      null
    );
  }

  private nextFill(cup: PourCup, payload: PourPayload): number | null {
    const current = this.fillOf(cup.id);
    if (payload.fillUnits !== undefined) {
      const fill = payload.fillUnits;
      return Number.isInteger(fill) && fill >= 0 && fill <= cup.capacity
        ? fill
        : null;
    }
    const delta = payload.delta ?? 0;
    if (!Number.isFinite(delta) || delta === 0) {
      return null;
    }
    const step =
      delta > 0
        ? Math.max(1, Math.round(delta))
        : Math.min(-1, Math.round(delta));
    const next = Math.max(0, Math.min(cup.capacity, current + step));
    return next === current ? null : next;
  }

  private isGoalSatisfied(active: PourCup): boolean {
    const explicit = this.params.cups.filter((c) => c.target !== undefined);
    if (explicit.length > 0) {
      return explicit.every((c) => this.isCupCorrect(c));
    }
    return this.isCupCorrect(active);
  }

  private static cupIdOf(payload: PourPayload): string | undefined {
    return payload.cupId ?? payload.id ?? payload.optionId;
  }

  private validateSelect(payload: PourPayload): ActionResult {
    const cup = this.findCup(PourRules.cupIdOf(payload) ?? "");
    if (!cup) {
      return ACTION_IGNORED;
    }
    if (this.isPourMode) {
      return ACTION_QUIET_OK;
    }
    return this.isCupCorrect(cup) ? ACTION_CORRECT : ACTION_RETRY;
  }

  private validateAdjust(payload: PourPayload): ActionResult {
    if (!this.isPourMode) {
      return ACTION_IGNORED;
    }
    const cup = this.resolvePourTarget(PourRules.cupIdOf(payload));
    return cup && this.nextFill(cup, payload) !== null
      ? ACTION_QUIET_OK
      : ACTION_IGNORED;
  }

  private validateConfirm(): ActionResult {
    if (!this.isPourMode) {
      return ACTION_IGNORED;
    }
    const active = this.resolvePourTarget();
    return active && this.isGoalSatisfied(active)
      ? ACTION_CORRECT
      : ACTION_RETRY;
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    const type = action.type;
    if (SELECT_ACTIONS.has(type)) {
      return this.validateSelect(readPayload(action));
    }
    if (ADJUST_ACTIONS.has(type)) {
      return this.validateAdjust(readPayload(action));
    }
    if (type === "confirm_pour") {
      return this.validateConfirm();
    }
    return type === "show_hint" ? ACTION_CORRECT : ACTION_IGNORED;
  }

  private wrongFeedback(): void {
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  private winWith(cupId: string): void {
    this.won = true;
    this.selectedCup = cupId;
  }

  private commitSelect(cupId: string): void {
    const cup = this.findCup(cupId);
    if (!cup) {
      return;
    }
    if (this.isPourMode) {
      this.selectedCup = cup.id;
      return;
    }
    if (this.isCupCorrect(cup)) {
      this.winWith(cup.id);
    } else {
      this.wrongFeedback();
    }
  }

  private commitAdjust(payload: PourPayload): void {
    if (!this.isPourMode) {
      return;
    }
    const cup = this.resolvePourTarget(PourRules.cupIdOf(payload));
    if (!cup) {
      return;
    }
    const next = this.nextFill(cup, payload);
    if (next === null) {
      return;
    }
    this.fills.set(cup.id, next);
    this.selectedCup = cup.id;
  }

  private commitConfirm(): void {
    const active = this.resolvePourTarget();
    if (!(this.isPourMode && active && this.isGoalSatisfied(active))) {
      this.wrongFeedback();
      return;
    }
    this.winWith(active.id);
  }

  commit(action: GameAction): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    const type = action.type;
    const payload = readPayload(action);
    if (SELECT_ACTIONS.has(type)) {
      this.commitSelect(PourRules.cupIdOf(payload) ?? "");
    } else if (ADJUST_ACTIONS.has(type)) {
      this.commitAdjust(payload);
    } else if (type === "confirm_pour") {
      this.commitConfirm();
    } else if (type === "show_hint") {
      this.hintMarks = true;
    }
  }

  /** Chỉ màn trình diễn bảo toàn chạy theo thời gian; bước âm cũng trừ như legacy. */
  tick(deltaMs: number): void {
    if (this.demoElapsedMs < this.params.conservationDemoMs) {
      this.demoElapsedMs += deltaMs;
    }
  }
}
