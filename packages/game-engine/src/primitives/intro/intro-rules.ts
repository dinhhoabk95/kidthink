import type { ActionResult, GameAction } from "@mindkid/kernel";

/**
 * Luật của một biến thể `intro` (`storybook`, `concept`). `commit` được gọi vô điều kiện sau
 * `validate`, giống pipeline của kernel. Thời gian chỉ có một tác dụng: `tick` chạy bước tiến
 * bị hoãn sau một câu trả lời sai ở bước `recall`.
 */
export interface IntroRules {
  readonly isWon: boolean;
  /** Intro không có đường thua: màn không bao giờ đóng vì sai. */
  readonly isClosed: boolean;
  readonly wrongAttempts: number;
  /** `false` khi đang chờ bước tiến bị hoãn (xem `tick`). */
  isAcceptingInput(): boolean;
  /** Điều kiện thắng (legacy `checkWinCondition`): qua hết các bước. */
  checkWin(): boolean;
  validate(action: GameAction): ActionResult;
  commit(action: GameAction): void;
  tick(deltaMs: number): void;
  reset(): void;
}
