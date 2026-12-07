import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import type { SequenceRules } from "./sequence-rules.js";

/** Sau chừng này lần gõ lệch nhịp thì bỏ chấm nhịp (legacy `TIMING_WAIVE_AFTER`). */
export const RHYTHM_WAIVE_AFTER = 3;
/** Mỗi lần lệch nhịp nới dung sai thêm tỉ lệ này (legacy `TIMING_WIDEN_STEP`). */
export const RHYTHM_WIDEN_STEP = 0.5;

/** `true` khi dãy có ít nhất một đoạn con lặp liền nhau (GT-034 `hasRepeatingMotif`, BR-E034-01). */
export function hasRepeatingMotif(
  pattern: readonly (string | null)[]
): boolean {
  const n = pattern.length;
  for (let k = 1; k <= Math.floor(n / 2); k++) {
    for (let i = 0; i <= n - 2 * k; i++) {
      let repeats = true;
      for (let j = 0; j < k; j++) {
        if (pattern[i + j] !== pattern[i + k + j]) {
          repeats = false;
          break;
        }
      }
      if (repeats) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Biến thể `rhythm` (GT-034): nghe mẫu nhịp rồi gõ lại đúng nhạc cụ và đúng nhịp. Mẫu là dãy
 * id nhạc cụ, `null` là nhịp nghỉ. Âm thanh (phát mẫu, tiếng gõ) KHÔNG nằm trong primitive:
 * adapter lo; primitive chỉ giữ luật (số lần nghe, khoá input lúc phát mẫu, chấm nội dung và
 * nhịp).
 */
export const RhythmSchema = z
  .object({
    variant: z.literal("rhythm"),
    instruments: z
      .array(z.object({ id: z.string().min(1) }))
      .min(2)
      .max(4),
    /** Dãy mẫu: id nhạc cụ hoặc `null` (nhịp nghỉ). */
    pattern: z.array(z.string().min(1).nullable()).min(4).max(12),
    /** Nhịp độ; ngoài 60..120 thì legacy kẹp, ở đây bị từ chối. */
    tempoBpm: z.number().int().min(60).max(120).default(80),
    /** Dung sai nhịp gõ (ms) khi chưa lệch lần nào (band 5-6 của legacy: 160). */
    toleranceMs: z.number().positive().default(160),
    /** Số lần nghe tối đa. */
    replayLimit: z.number().int().min(0).max(5).default(3),
    /** `false`: gõ sai không tự phát lại mẫu. */
    allowReplay: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const ids = params.instruments.map((i) => i.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["instruments"],
        message: "id nhạc cụ trùng nhau.",
      });
    }
    if (params.pattern.some((step) => step !== null && !ids.includes(step))) {
      ctx.addIssue({
        code: "custom",
        path: ["pattern"],
        message:
          "Mẫu nhắc tới nhạc cụ không có trong danh sách: không gõ ra được (BR-E034-02).",
      });
    }
    if (!hasRepeatingMotif(params.pattern)) {
      ctx.addIssue({
        code: "custom",
        path: ["pattern"],
        message: "Mẫu phải có ít nhất một đoạn lặp lại (BR-E034-01).",
      });
    }
  });

export type RhythmParams = z.output<typeof RhythmSchema>;

export type RhythmOutcome = "ok" | "wrong" | "timing";

const PLAY_ACTIONS: ReadonlySet<string> = new Set([
  "play_pattern",
  "replay_pattern",
  "listen",
]);
const TAP_ACTIONS: ReadonlySet<string> = new Set([
  "tap_instrument",
  "play_instrument",
  "tap_item",
  "tap",
]);
const REST_ACTIONS: ReadonlySet<string> = new Set(["tap_rest", "rest"]);
const UNDO_ACTIONS: ReadonlySet<string> = new Set([
  "undo_beat",
  "undo_step",
  "undo",
]);
const CLEAR_ACTIONS: ReadonlySet<string> = new Set(["clear_sequence", "reset"]);
const SUBMIT_ACTIONS: ReadonlySet<string> = new Set([
  "submit_sequence",
  "submit",
]);

interface ParsedTap {
  readonly instrumentId: string | null;
  readonly timeMs: number | undefined;
}

/** `parseGT034Action` của legacy: `instrument_id ?? id` (chuỗi không rỗng) và `time_ms` hữu hạn. */
function parseTap(action: GameAction): ParsedTap {
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return { instrumentId: null, timeMs: undefined };
  }
  const rawId = Reflect.get(data, "instrument_id") ?? Reflect.get(data, "id");
  const rawTime = Reflect.get(data, "time_ms");
  return {
    instrumentId: typeof rawId === "string" && rawId.length > 0 ? rawId : null,
    timeMs:
      typeof rawTime === "number" && Number.isFinite(rawTime)
        ? rawTime
        : undefined,
  };
}

export class RhythmRules implements SequenceRules {
  private readonly params: RhythmParams;
  private steps: (string | null)[] = [];
  private times: (number | null)[] = [];
  private misses = 0;
  private replays = 0;
  private visualPattern = false;
  private won = false;
  private playing = false;
  private playingIndex: number | null = null;
  private elapsedSec = 0;
  private wrongCount = 0;

  constructor(params: RhythmParams) {
    this.params = params;
  }

  get isWon(): boolean {
    return this.won;
  }

  /** Không có cách đóng màn: gõ sai luôn cho gõ lại. */
  get isClosed(): boolean {
    return false;
  }

  /** Số lần chốt sai (nội dung hoặc nhịp). Chỉ có ở primitive (legacy chỉ ghi telemetry lệch nhịp). */
  get wrongAttempts(): number {
    return this.wrongCount;
  }

  /** Các bước đã gõ (`null` = nghỉ). */
  getSteps(): readonly (string | null)[] {
    return this.steps;
  }

  get timingMisses(): number {
    return this.misses;
  }

  get replaysUsed(): number {
    return this.replays;
  }

  /** Mẫu hình đã được phép hiện (hết lượt nghe, hoặc xin gợi ý). */
  get showsVisualPattern(): boolean {
    return this.visualPattern;
  }

  get isPlayingPattern(): boolean {
    return this.playing;
  }

  get activePlayingIndex(): number | null {
    return this.playingIndex;
  }

  get playbackElapsedSec(): number {
    return this.elapsedSec;
  }

  /** Một phách tính bằng giây, cùng công thức `60 / bpm` của legacy `BeatSystem`. */
  get beatSec(): number {
    return 60 / this.params.tempoBpm;
  }

  get beatMs(): number {
    return this.beatSec * 1000;
  }

  /** Dung sai hiện tại: nới thêm mỗi lần lệch nhịp. */
  get currentToleranceMs(): number {
    return this.params.toleranceMs * (1 + this.misses * RHYTHM_WIDEN_STEP);
  }

  reset(): void {
    this.steps = [];
    this.times = [];
    this.misses = 0;
    this.replays = 0;
    this.visualPattern = false;
    this.won = false;
    this.playing = false;
    this.playingIndex = null;
    this.elapsedSec = 0;
    this.wrongCount = 0;
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.playing);
  }

  checkWin(): boolean {
    return this.won;
  }

  /** Còn được nghe lại mẫu không. */
  canListen(): boolean {
    return (
      !(this.won || this.playing) && this.replays < this.params.replayLimit
    );
  }

  private get hasRestPad(): boolean {
    return this.params.pattern.includes(null);
  }

  private isInstrument(id: string): boolean {
    return this.params.instruments.some((i) => i.id === id);
  }

  private judge(
    steps: readonly (string | null)[],
    times: readonly (number | null)[]
  ): RhythmOutcome {
    const { pattern } = this.params;
    if (
      steps.length !== pattern.length ||
      pattern.some((id, i) => steps[i] !== id)
    ) {
      return "wrong";
    }
    if (this.misses >= RHYTHM_WAIVE_AFTER) {
      return "ok";
    }
    for (let i = 1; i < times.length; i++) {
      const prev = times[i - 1];
      const cur = times[i];
      if (
        prev !== null &&
        prev !== undefined &&
        cur !== null &&
        cur !== undefined &&
        Math.abs(cur - prev - this.beatMs) > this.currentToleranceMs
      ) {
        return "timing";
      }
    }
    return "ok";
  }

  /** Phán quyết của bước gõ kế tiếp: chỉ chấm khi bước đó là bước cuối của mẫu. */
  private verdictForNextStep(
    value: string | null,
    timeMs: number | undefined
  ): ActionResult {
    const next = this.steps.length;
    const len = this.params.pattern.length;
    if (next >= len) {
      return ACTION_IGNORED;
    }
    if (next + 1 < len) {
      return ACTION_QUIET_OK;
    }
    const outcome = this.judge(
      [...this.steps, value],
      [...this.times, timeMs ?? null]
    );
    return outcome === "ok" ? ACTION_CORRECT : ACTION_RETRY;
  }

  validate(action: GameAction): ActionResult {
    if (this.won) {
      return ACTION_IGNORED;
    }
    const { type } = action;
    if (PLAY_ACTIONS.has(type)) {
      return this.replays >= this.params.replayLimit
        ? ACTION_IGNORED
        : ACTION_QUIET_OK;
    }
    if (type === "show_hint" || CLEAR_ACTIONS.has(type)) {
      return ACTION_QUIET_OK;
    }
    if (TAP_ACTIONS.has(type)) {
      const { instrumentId, timeMs } = parseTap(action);
      return instrumentId !== null && this.isInstrument(instrumentId)
        ? this.verdictForNextStep(instrumentId, timeMs)
        : ACTION_IGNORED;
    }
    if (REST_ACTIONS.has(type)) {
      return this.verdictForNextStep(null, parseTap(action).timeMs);
    }
    if (UNDO_ACTIONS.has(type)) {
      return this.steps.length > 0 ? ACTION_QUIET_OK : ACTION_IGNORED;
    }
    if (SUBMIT_ACTIONS.has(type)) {
      return this.judge(this.steps, this.times) === "ok"
        ? ACTION_CORRECT
        : ACTION_RETRY;
    }
    return ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    const { type } = action;
    const parsed = parseTap(action);
    if (PLAY_ACTIONS.has(type)) {
      this.playPattern();
    } else if (type === "show_hint") {
      this.visualPattern = true;
    } else if (TAP_ACTIONS.has(type) && parsed.instrumentId !== null) {
      this.tap(parsed.instrumentId, parsed.timeMs);
    } else if (REST_ACTIONS.has(type)) {
      this.tap(null, parsed.timeMs);
    } else if (UNDO_ACTIONS.has(type)) {
      this.steps.pop();
      this.times.pop();
    } else if (CLEAR_ACTIONS.has(type)) {
      this.steps = [];
      this.times = [];
    } else if (SUBMIT_ACTIONS.has(type)) {
      this.finishIfFull();
    }
  }

  private playPattern(): void {
    if (this.replays >= this.params.replayLimit) {
      this.visualPattern = true;
      return;
    }
    this.replays += 1;
    this.playing = true;
    this.elapsedSec = 0;
    this.playingIndex = 0;
  }

  private tap(instrumentId: string | null, timeMs: number | undefined): void {
    if (this.steps.length >= this.params.pattern.length) {
      return;
    }
    if (instrumentId === null && !this.hasRestPad) {
      return;
    }
    if (instrumentId !== null && !this.isInstrument(instrumentId)) {
      return;
    }
    this.steps.push(instrumentId);
    this.times.push(timeMs ?? null);
    this.finishIfFull();
  }

  /** Chốt mẫu khi đã gõ đủ bước: đúng thì thắng; sai nhịp thì xoá dãy và nới dung sai. */
  private finishIfFull(): void {
    if (this.steps.length !== this.params.pattern.length) {
      return;
    }
    const outcome = this.judge(this.steps, this.times);
    if (outcome === "ok") {
      this.won = true;
      return;
    }
    this.wrongCount += 1;
    if (outcome === "timing") {
      this.misses += 1;
      this.steps = [];
      this.times = [];
    }
    if (this.replays >= this.params.replayLimit) {
      this.visualPattern = true;
    } else if (this.params.allowReplay && this.canListen()) {
      this.playPattern();
    }
  }

  /** Thời gian chỉ chạy lúc phát mẫu: hết `độ dài mẫu * một phách` thì mở lại input. */
  tick(deltaMs: number): ActionResult | null {
    if (!this.playing) {
      return null;
    }
    this.elapsedSec += deltaMs / 1000;
    const { beatSec } = this;
    const len = this.params.pattern.length;
    if (this.elapsedSec >= len * beatSec) {
      this.playing = false;
      this.playingIndex = null;
      this.elapsedSec = 0;
      if (this.replays >= this.params.replayLimit) {
        this.visualPattern = true;
      }
      return null;
    }
    this.playingIndex = Math.min(
      len - 1,
      Math.floor(this.elapsedSec / beatSec)
    );
    return null;
  }
}
