import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { CardSystem } from "@mindkid/play-rules/systems/card-system";
import { z } from "zod";
import { readDataString, readRawString } from "../shared.js";
import type { PairRules } from "./pair-rules.js";

/** Biến thể `flip-cards`: lật hai thẻ úp, trùng `pairKey` thì giữ ngửa (GT-020). */
export const FlipSchema = z.object({
  variant: z.literal("flip-cards"),
  cards: z
    .array(z.object({ id: z.string().min(1), pairKey: z.string().min(1) }))
    .min(4),
  /** Thẻ lệch tự úp lại sau chừng này ms (do `tick`). */
  flipBackDelayMs: z.number().int().min(0).default(1200),
  /** Cả bàn ngửa để xem trước chừng này ms, chưa nhận chạm (`BR-E020-05`). */
  peekAllInitialMs: z.number().int().min(0).default(0),
  /** `false`: lật lệch một lần đóng màn (khớp `allow_retry` của template legacy). */
  allowRetry: z.boolean().default(true),
});

export type FlipParams = z.output<typeof FlipSchema>;

const FLIP_ACTIONS: ReadonlySet<string> = new Set(["tap_card", "flip_card"]);

export class FlipRules implements PairRules {
  private readonly cards = new CardSystem();
  private won = false;
  private closed = false;
  private wrongCount = 0;
  private peekRemainingMs = 0;
  private hasOpenMismatch = false;
  private mismatchElapsedMs = 0;

  private readonly params: FlipParams;

  constructor(params: FlipParams) {
    this.params = params;
    this.reset();
  }

  get isWon(): boolean {
    return this.won;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  /** Số lần lật lệch (chỉ để đo, không phải lỗi sư phạm: `BR-E020-04`). */
  get wrongAttempts(): number {
    return this.wrongCount;
  }

  get isPeeking(): boolean {
    return this.peekRemainingMs > 0;
  }

  isAcceptingInput(): boolean {
    return !(this.isPeeking || this.won || this.closed);
  }

  getMatchCount(): number {
    return this.cards.getMatchesCount();
  }

  /** Trạng thái một thẻ: `face_down`, `face_up` hoặc `matched`; `undefined` nếu id lạ. */
  getCardState(id: string): "face_down" | "face_up" | "matched" | undefined {
    return this.cards.getCard(id)?.state;
  }

  get hasOpenMismatchPair(): boolean {
    return this.hasOpenMismatch;
  }

  reset(): void {
    this.cards.init(this.params.cards);
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
    this.peekRemainingMs = this.params.peekAllInitialMs;
    this.hasOpenMismatch = false;
    this.mismatchElapsedMs = 0;
  }

  private cardId(action: GameAction): string | null {
    return FLIP_ACTIONS.has(action.type)
      ? readDataString(action, "card_id")
      : null;
  }

  /** Lật thẻ úp là nước đi hợp lệ; cặp lệch không phải lỗi (`BR-E020-04`). */
  validate(action: GameAction): ActionResult {
    const id = this.cardId(action);
    if (!id || this.isPeeking) {
      return ACTION_IGNORED;
    }
    return this.cards.getCard(id)?.state === "face_down"
      ? ACTION_CORRECT
      : ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    // Như legacy: id rỗng vẫn đóng cặp lệch đang mở rồi không lật được gì.
    const id = FLIP_ACTIONS.has(action.type)
      ? readRawString(action, "card_id")
      : undefined;
    if (id === undefined || this.isPeeking) {
      return;
    }
    if (this.hasOpenMismatch) {
      this.closeMismatch();
    }
    const result = this.cards.flipCard(id);
    if (!result?.isSecondFlip) {
      return;
    }
    if (result.isMatch) {
      this.hasOpenMismatch = false;
      this.mismatchElapsedMs = 0;
      if (this.cards.isAllMatched()) {
        this.won = true;
      }
      return;
    }
    this.wrongCount += 1;
    this.hasOpenMismatch = true;
    this.mismatchElapsedMs = 0;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  tick(deltaMs: number): void {
    const step = Math.max(0, deltaMs);
    if (this.peekRemainingMs > 0) {
      this.peekRemainingMs = Math.max(0, this.peekRemainingMs - step);
    }
    if (!this.hasOpenMismatch) {
      return;
    }
    this.mismatchElapsedMs += step;
    if (this.mismatchElapsedMs >= this.params.flipBackDelayMs) {
      this.closeMismatch();
    }
  }

  private closeMismatch(): void {
    this.cards.closeMismatch();
    this.hasOpenMismatch = false;
    this.mismatchElapsedMs = 0;
  }
}
