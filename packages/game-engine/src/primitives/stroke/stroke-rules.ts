import type { ActionResult, GameAction } from "@mindkid/kernel";

/**
 * Luật của một biến thể `stroke` (`trace`, `maze-stroke`). `commit` được gọi vô điều kiện sau
 * `validate`, giống pipeline của kernel. Cả hai biến thể KHÔNG có luật theo thời gian (legacy
 * `update` chỉ chạy hiệu ứng); `tick` có để giữ chung API với các primitive khác.
 */
export interface StrokeRules {
  readonly isWon: boolean;
  readonly isClosed: boolean;
  readonly wrongAttempts: number;
  /** `false` khi đã thắng hoặc đã đóng màn. */
  isAcceptingInput(): boolean;
  /** Điều kiện thắng ĐỘNG (legacy `checkWinCondition`): kernel chặn mọi action khi nó đúng. */
  checkWin(): boolean;
  validate(action: GameAction): ActionResult;
  commit(action: GameAction): void;
  tick(deltaMs: number): void;
  reset(): void;
}
