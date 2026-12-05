import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  InhibitionSystem,
  type TrialItem,
} from "@mindkid/play-rules/systems/inhibition-system";
import { z } from "zod";
import type { TimingRules } from "./timing-rules.js";

/**
 * Biến thể `go-no-go`: lần lượt từng lượt "chạm" (go) hay "đừng chạm" (no-go) trong một cửa
 * sổ thời gian (GT-026). Hết giờ mà không chạm: lượt go là bỏ lỡ (không tính đúng), lượt no-go
 * là kìm chế đúng. Màn kết thúc (thắng) khi hết mọi lượt: không có lỗi nào đóng màn.
 */
export const GoNoGoSchema = z
  .object({
    variant: z.literal("go-no-go"),
    trials: z
      .array(z.object({ id: z.string().min(1), kind: z.enum(["go", "nogo"]) }))
      .min(2),
    /** Cửa sổ kích thích (ms); `InhibitionSystem` kẹp sàn 500. */
    stimulusWindowMs: z.number().int().min(500).max(10_000).default(2000),
    /** Nghỉ giữa các lượt (ms). */
    isiMs: z.number().int().min(0).max(5000).default(500),
    /** Không tính giờ: mỗi lượt chờ trẻ chạm hoặc bỏ qua. */
    untimed: z.boolean().default(false),
  })
  .superRefine((params, ctx) => {
    const ids = params.trials.map((t) => t.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["trials"],
        message: "id lượt trùng nhau.",
      });
    }
  });

export type GoNoGoParams = z.output<typeof GoNoGoSchema>;

const TAP_ACTIONS: ReadonlySet<string> = new Set([
  "tap_stimulus",
  "tap_card",
  "select_item",
]);
const PASS_ACTIONS: ReadonlySet<string> = new Set([
  "pass",
  "skip",
  "confirm_nogo",
]);

function verdictOf(isCorrect: boolean): ActionResult {
  return isCorrect ? ACTION_CORRECT : ACTION_RETRY;
}

export class GoNoGoRules implements TimingRules {
  private system: InhibitionSystem;
  private waitingForStart = true;
  private won = false;
  private wrongCount = 0;

  private readonly params: GoNoGoParams;

  constructor(params: GoNoGoParams) {
    this.params = params;
    this.system = this.buildSystem();
  }

  private buildSystem(): InhibitionSystem {
    const trials: TrialItem[] = this.params.trials.map((t) => ({
      id: t.id,
      kind: t.kind,
    }));
    return new InhibitionSystem({
      trials,
      stimulusWindowMs: this.params.stimulusWindowMs,
      isiMs: this.params.isiMs,
      untimed: this.params.untimed,
    });
  }

  get isWon(): boolean {
    return this.won;
  }

  /** Không có lỗi nào đóng màn: sai chỉ là một lần thử (`allow_retry` không dùng ở GT-026). */
  get isClosed(): boolean {
    return false;
  }

  /** Số lần chọn sai (`RETRY`: chạm lượt no-go, bỏ qua lượt go); bỏ lỡ hết giờ không tính. */
  get wrongAttempts(): number {
    return this.wrongCount;
  }

  get isWaitingForStart(): boolean {
    return this.waitingForStart;
  }

  get trialIndex(): number {
    return this.system.getCurrentTrialIndex();
  }

  get state(): "stimulus" | "isi" | "finished" {
    return this.system.getState();
  }

  get correctCount(): number {
    return this.system.getCorrectCount();
  }

  get outcomes(): readonly string[] {
    return this.system.getResults().map((r) => r.outcome);
  }

  reset(): void {
    this.system = this.buildSystem();
    this.waitingForStart = true;
    this.won = false;
    this.wrongCount = 0;
  }

  isAcceptingInput(): boolean {
    return !this.won;
  }

  validate(action: GameAction): ActionResult {
    if (this.system.isFinished()) {
      return ACTION_IGNORED;
    }
    if (this.waitingForStart) {
      return action.type === "start_trials" ? ACTION_QUIET_OK : ACTION_IGNORED;
    }
    const trial = this.system.getCurrentTrial();
    if (this.system.getState() !== "stimulus" || !trial) {
      return ACTION_IGNORED;
    }
    if (TAP_ACTIONS.has(action.type)) {
      return verdictOf(trial.kind === "go");
    }
    if (PASS_ACTIONS.has(action.type)) {
      return verdictOf(trial.kind === "nogo");
    }
    return ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    if (action.type === "start_trials") {
      this.waitingForStart = false;
    } else if (TAP_ACTIONS.has(action.type)) {
      this.handleTrial("tap");
    } else if (PASS_ACTIONS.has(action.type)) {
      this.handleTrial("pass");
    }
  }

  private handleTrial(kind: "tap" | "pass"): void {
    if (this.system.isFinished() || this.waitingForStart) {
      return;
    }
    const result = this.system.handleAction(kind);
    if (!result) {
      return;
    }
    if (!result.isCorrect) {
      this.wrongCount += 1;
    }
    if (this.system.isFinished()) {
      this.won = true;
    }
  }

  /**
   * Hết giờ một lượt: lượt go bỏ lỡ -> `ACTION_IGNORED`, no-go kìm chế đúng -> đúng. Bỏ lỡ
   * là trung tính (`BR-E026-08`): không phải một lần sai, nên KHÔNG tăng `wrongAttempts`
   * (hết giờ không bao giờ ra `RETRY`).
   */
  tick(deltaMs: number): ActionResult | null {
    if (this.system.isFinished() || this.waitingForStart) {
      return null;
    }
    const verdict = this.system.tick(deltaMs);
    if (this.system.isFinished()) {
      this.won = true;
    }
    if (!verdict) {
      return null;
    }
    return verdict.outcome === "miss"
      ? ACTION_IGNORED
      : verdictOf(verdict.isCorrect);
  }
}
