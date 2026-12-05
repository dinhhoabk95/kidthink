import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import type { DialRules } from "./dial-rules.js";

const MINUTES_PER_HALF_DAY = 720;
/**
 * Thời gian nháy sai sau khi chọn phương án/thẻ sai (legacy `GT016_WRONG_MS`): hết nháy thì bỏ
 * chọn phương án sai (legacy `update` -> `stepGT016AnimState`), trừ khi màn đã đóng.
 */
const WRONG_FLASH_MS = 450;

const timeSchema = z.object({
  hour: z.number().int().min(1).max(12),
  minute: z.number().int().min(0).max(59),
});

export interface ClockTimeValue {
  readonly hour: number;
  readonly minute: number;
}

function sameTime(a: ClockTimeValue, b: ClockTimeValue): boolean {
  return a.hour === b.hour && a.minute === b.minute;
}

const optionSchema = timeSchema.extend({ isCorrect: z.boolean() });
const cardSchema = timeSchema.extend({ id: z.string().min(1) });

/** Bước phút của nút chỉnh kim; 60 = chỉ chỉnh giờ. Mặc định 30 (mầm non: giờ đúng / rưỡi). */
const stepSchema = z
  .union([z.literal(15), z.literal(30), z.literal(60)])
  .default(30);

const baseFields = {
  variant: z.literal("clock-hand"),
  /** Giờ đích: `read` so với đáp án, `set` kim phải về giờ này, `match` dùng cho nộp giờ. */
  target: timeSchema,
  minuteStep: stepSchema,
  /** `false`: một lần chọn/nộp sai đóng màn (khớp `allow_retry` của template legacy). */
  allowRetry: z.boolean().default(true),
};

/** Giờ chạm được bằng nút chỉnh kim: số phút chia hết cho bước (bước 60 chỉ chạm phút 0). */
function reachableMinute(minute: number, step: 15 | 30 | 60): boolean {
  return minute % step === 0;
}

/**
 * Biến thể `clock-hand` (GT-016), ba chế độ:
 * - `read`: chọn một trong các giờ cho sẵn; đúng khi chọn phương án `isCorrect` (đúng một
 *   phương án đúng và bằng giờ đích).
 * - `set`: xoay kim từ giờ ban đầu về giờ đích rồi nộp (`submit_time`).
 * - `match`: xoay kim về giờ của một thẻ hoạt động rồi chạm thẻ; thắng khi mọi thẻ trùng giờ
 *   kim đang chỉ đã được ghép.
 */
const ReadSchema = z.object({
  ...baseFields,
  mode: z.literal("read"),
  options: z.array(optionSchema).min(2).max(4),
});

const SetSchema = z.object({
  ...baseFields,
  mode: z.literal("set"),
  initial: timeSchema,
});

const MatchSchema = z.object({
  ...baseFields,
  mode: z.literal("match"),
  /** Giờ kim chỉ lúc đầu; vắng = giờ đích. */
  initial: timeSchema.optional(),
  cards: z.array(cardSchema).min(2).max(3),
});

export const ClockSchema = z
  .discriminatedUnion("mode", [ReadSchema, SetSchema, MatchSchema])
  .superRefine((params, ctx) => {
    if (params.mode === "read") {
      const correct = params.options.filter((o) => o.isCorrect);
      const only = correct[0];
      if (correct.length !== 1 || !only || !sameTime(only, params.target)) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message:
            "Cần đúng một phương án đúng và nó phải bằng giờ đích: ngược lại màn không thắng được hoặc có đáp án mơ hồ.",
        });
      }
      return;
    }
    if (params.mode === "set") {
      if (sameTime(params.initial, params.target)) {
        ctx.addIssue({
          code: "custom",
          path: ["initial"],
          message: "Giờ ban đầu phải khác giờ đích (tránh màn giải sẵn).",
        });
      }
      if (!reachableMinute(params.target.minute, params.minuteStep)) {
        ctx.addIssue({
          code: "custom",
          path: ["target"],
          message:
            "Số phút của giờ đích không chạm tới được bằng bước chỉnh kim.",
        });
      }
      return;
    }
    const ids = params.cards.map((c) => c.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["cards"],
        message: "id thẻ trùng nhau.",
      });
    }
    if (
      !params.cards.some((c) => reachableMinute(c.minute, params.minuteStep))
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["cards"],
        message:
          "Không thẻ nào có giờ chạm tới được bằng bước chỉnh kim: màn không thắng được.",
      });
    }
  });

export type ClockParams = z.output<typeof ClockSchema>;

/** Như `stepClockTime` của legacy: cộng/trừ một bước phút, quay vòng 12 giờ. */
function stepTime(
  time: ClockTimeValue,
  delta: number,
  step: number
): ClockTimeValue {
  const total =
    (((time.hour * 60 + time.minute + Math.sign(delta) * step) %
      MINUTES_PER_HALF_DAY) +
      MINUTES_PER_HALF_DAY) %
    MINUTES_PER_HALF_DAY;
  const rawHour = Math.floor(total / 60);
  return { hour: rawHour === 0 ? 12 : rawHour, minute: total % 60 };
}

/** `hour`/`minute` của `set_clock_time`: làm tròn giờ vào 1..12, phút chỉ nhận 15/30/45 (còn lại 0). */
function readSetTime(data: GameAction["data"]): ClockTimeValue | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const hour = Number(Reflect.get(data, "hour"));
  const minute = Number(Reflect.get(data, "minute"));
  if (!(Number.isFinite(hour) && Number.isFinite(minute))) {
    return null;
  }
  return {
    hour: Math.max(1, Math.min(12, Math.round(hour))),
    minute: minute === 15 || minute === 30 || minute === 45 ? minute : 0,
  };
}

function readDelta(data: GameAction["data"]): number {
  return typeof data === "object" && data !== null && "delta" in data
    ? Number(Reflect.get(data, "delta"))
    : 0;
}

export class ClockRules implements DialRules {
  private readonly params: ClockParams;
  private current: ClockTimeValue;
  private selectedOption: number | null = null;
  private submitted = false;
  private won = false;
  private closed = false;
  private wrongCount = 0;
  private wrongFlashMs = 0;
  private readonly matched = new Set<string>();

  constructor(params: ClockParams) {
    this.params = params;
    this.current = this.initialTime();
  }

  private initialTime(): ClockTimeValue {
    if (this.params.mode === "read") {
      return { ...this.params.target };
    }
    return { ...(this.params.initial ?? this.params.target) };
  }

  private get options(): readonly (ClockTimeValue & { isCorrect: boolean })[] {
    return this.params.mode === "read" ? this.params.options : [];
  }

  private get cards(): readonly (ClockTimeValue & { id: string })[] {
    return this.params.mode === "match" ? this.params.cards : [];
  }

  reset(): void {
    this.current = this.initialTime();
    this.selectedOption = null;
    this.submitted = false;
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
    this.wrongFlashMs = 0;
    this.matched.clear();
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

  get time(): ClockTimeValue {
    return this.current;
  }

  get selectedOptionIndex(): number | null {
    return this.selectedOption;
  }

  get hasSubmitted(): boolean {
    return this.submitted;
  }

  get matchedCardIds(): readonly string[] {
    return [...this.matched];
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed);
  }

  checkWin(): boolean {
    if (this.closed) {
      return false;
    }
    if (this.params.mode === "read") {
      return (
        this.selectedOption !== null &&
        this.options[this.selectedOption]?.isCorrect === true
      );
    }
    if (this.params.mode === "set") {
      return this.submitted && sameTime(this.current, this.params.target);
    }
    const ok = this.cards.filter((c) => sameTime(this.current, c));
    return ok.length > 0 && ok.every((c) => this.matched.has(c.id));
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    if (action.type === "adjust_time" || action.type === "set_clock_time") {
      return ACTION_CORRECT;
    }
    if (action.type === "select_option") {
      return typeof action.data === "number" &&
        this.options[action.data]?.isCorrect
        ? ACTION_CORRECT
        : ACTION_RETRY;
    }
    if (action.type === "match_card") {
      if (typeof action.data !== "string") {
        return ACTION_RETRY;
      }
      const cardId = action.data;
      const card = this.cards.find((c) => c.id === cardId);
      if (!card) {
        return ACTION_IGNORED;
      }
      return sameTime(this.current, card) ? ACTION_CORRECT : ACTION_RETRY;
    }
    if (action.type === "submit_time") {
      return sameTime(this.current, this.params.target)
        ? ACTION_CORRECT
        : ACTION_RETRY;
    }
    return ACTION_IGNORED;
  }

  private finishAttempt(): void {
    if (this.checkWin()) {
      this.won = true;
    }
  }

  private onWrong(): void {
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  private selectOption(index: number): void {
    const option = this.options[index];
    if (!option) {
      return;
    }
    this.selectedOption = index;
    this.wrongFlashMs = option.isCorrect ? 0 : WRONG_FLASH_MS;
    if (!option.isCorrect) {
      this.onWrong();
    }
    this.finishAttempt();
  }

  private submitTime(): void {
    this.submitted = true;
    const ok = sameTime(this.current, this.params.target);
    if (!ok) {
      this.onWrong();
    }
    if (this.closed) {
      // Đóng màn: lộ giờ đích, không tính đã nộp.
      this.submitted = false;
      this.current = { ...this.params.target };
      return;
    }
    this.finishAttempt();
  }

  private matchCard(cardId: string): void {
    const card = this.cards.find((c) => c.id === cardId);
    if (!card) {
      return;
    }
    if (sameTime(this.current, card)) {
      this.matched.add(cardId);
      this.wrongFlashMs = 0;
      this.finishAttempt();
      return;
    }
    this.wrongFlashMs = WRONG_FLASH_MS;
    this.onWrong();
  }

  commit(action: GameAction): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    if (action.type === "select_option" && typeof action.data === "number") {
      this.selectOption(action.data);
    } else if (
      action.type === "match_card" &&
      typeof action.data === "string"
    ) {
      this.matchCard(action.data);
    } else if (action.type === "set_clock_time") {
      const time = readSetTime(action.data);
      if (time) {
        this.current = time;
        this.submitted = false;
      }
    } else if (action.type === "adjust_time") {
      // Legacy biến đồng hồ thành NaN khi `delta` không phải số; action đó không do cử chỉ sinh
      // ra nên primitive bỏ qua (lệch có chủ đích, có test riêng).
      const delta = readDelta(action.data);
      if (!Number.isNaN(delta)) {
        this.current = stepTime(this.current, delta, this.params.minuteStep);
        this.submitted = false;
      }
    } else if (action.type === "submit_time") {
      this.submitTime();
    }
  }

  /**
   * Luật thời gian duy nhất (legacy `update`): hết nháy sai thì bỏ chọn phương án sai, trừ khi
   * màn đã đóng. Bước âm kẹp về 0 như legacy; còn lại chỉ là hoạt ảnh kim và hiệu ứng.
   */
  tick(deltaMs: number): void {
    if (this.wrongFlashMs <= 0) {
      return;
    }
    this.wrongFlashMs = Math.max(0, this.wrongFlashMs - Math.max(0, deltaMs));
    if (this.wrongFlashMs === 0 && !this.closed) {
      this.selectedOption = null;
    }
  }
}
