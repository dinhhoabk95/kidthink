import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { FlashTimer } from "@mindkid/play-rules/systems/timer-system";
import { WrongFlash } from "@mindkid/play-rules/systems/wrong-flash";
import { z } from "zod";
import type { TimingRules } from "./timing-rules.js";

/**
 * Biến thể `flash-recall`: nắp che mở ra chớp `flashMs` rồi úp lại, trẻ chọn số vật đã thấy
 * (GT-012). Số vật = `itemCount`; đáp án đúng là phương án có `value === itemCount`.
 */
export const FlashSchema = z
  .object({
    variant: z.literal("flash-recall"),
    /** Số vật chớp = đáp án đúng. */
    itemCount: z.number().int().min(1).max(6),
    options: z
      .array(z.object({ value: z.number().int().min(1).max(10) }))
      .min(2)
      .max(6),
    /** Kẹp về 800..3000 ms bởi `FlashTimer` (sàn nhận biết của trẻ). */
    flashMs: z.number().int().min(800).max(3000).default(1500),
    allowReplay: z.boolean().default(true),
    /** `false`: một lần chọn sai đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const values = params.options.map((o) => o.value);
    if (new Set(values).size !== values.length) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "giá trị phương án trùng nhau.",
      });
    }
    if (!values.includes(params.itemCount)) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Không có phương án nào bằng itemCount: màn không thắng được.",
      });
    }
  });

export type FlashParams = z.output<typeof FlashSchema>;

export class FlashRules implements TimingRules {
  private readonly timer: FlashTimer;
  private readonly wrongFlash = new WrongFlash();
  private selectedValue: number | null = null;
  private awaitingStart = true;
  private closed = false;
  private logicMs = 0;
  private wrongCount = 0;

  private readonly params: FlashParams;

  constructor(params: FlashParams) {
    this.params = params;
    this.timer = new FlashTimer({
      flashMs: params.flashMs,
      allowReplay: params.allowReplay,
    });
    this.reset();
  }

  get isWon(): boolean {
    return (
      this.selectedValue !== null &&
      this.selectedValue === this.params.itemCount
    );
  }

  get isClosed(): boolean {
    return this.closed;
  }

  get wrongAttempts(): number {
    return this.wrongCount;
  }

  get isAwaitingStart(): boolean {
    return this.awaitingStart;
  }

  get isFlashVisible(): boolean {
    return this.timer.isVisible();
  }

  /** Nắp đã úp lại (đã mở xong), trẻ đang chọn đáp án. */
  get isCovered(): boolean {
    return !(this.awaitingStart || this.timer.isVisible());
  }

  get canReplay(): boolean {
    return this.timer.canReplay();
  }

  get selected(): number | null {
    return this.selectedValue;
  }

  /** Thời lượng chớp thật sau khi kẹp (ms). */
  get flashDurationMs(): number {
    return this.timer.getDurationMs();
  }

  reset(): void {
    this.timer.reset();
    this.wrongFlash.clear();
    this.selectedValue = null;
    this.awaitingStart = true;
    this.closed = false;
    this.logicMs = 0;
    this.wrongCount = 0;
  }

  isAcceptingInput(): boolean {
    return !(this.isWon || this.closed);
  }

  private canReplayNow(): boolean {
    return this.isCovered && this.timer.canReplay();
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    if (action.type === "start_flash") {
      return this.awaitingStart ? ACTION_QUIET_OK : ACTION_IGNORED;
    }
    if (this.awaitingStart) {
      return ACTION_IGNORED;
    }
    if (action.type === "replay_flash") {
      return this.canReplayNow() ? ACTION_QUIET_OK : ACTION_IGNORED;
    }
    if (action.type === "select_value" && !this.timer.isVisible()) {
      if (typeof action.data !== "number") {
        return ACTION_RETRY;
      }
      return action.data === this.params.itemCount
        ? ACTION_CORRECT
        : ACTION_RETRY;
    }
    return ACTION_IGNORED;
  }

  /**
   * Lệch có chủ đích so với legacy (action legacy không bao giờ sinh): legacy `commit` nhận
   * `select_value` cả khi nắp đang mở hoặc chưa bắt đầu (shell không sinh action đó), primitive
   * bỏ qua hẳn.
   */
  commit(action: GameAction): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    if (action.type === "start_flash") {
      this.start();
    } else if (action.type === "replay_flash") {
      this.timer.replay();
    } else if (
      action.type === "select_value" &&
      typeof action.data === "number" &&
      this.isCovered
    ) {
      this.select(action.data);
    }
  }

  private start(): void {
    if (this.awaitingStart) {
      this.awaitingStart = false;
      this.timer.start();
    }
  }

  private select(value: number): void {
    this.selectedValue = value;
    if (value === this.params.itemCount) {
      this.wrongFlash.clear();
      return;
    }
    this.wrongCount += 1;
    this.wrongFlash.trigger(this.logicMs);
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  tick(deltaMs: number): ActionResult | null {
    this.logicMs += deltaMs;
    if (
      this.isAcceptingInput() &&
      this.selectedValue !== null &&
      this.wrongFlash.hasExpired(this.logicMs)
    ) {
      this.selectedValue = null;
      this.wrongFlash.clear();
    }
    this.timer.tick(deltaMs);
    return null;
  }
}
