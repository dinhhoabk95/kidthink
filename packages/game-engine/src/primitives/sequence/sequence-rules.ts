import type { ActionResult, GameAction } from "@mindkid/kernel";

/**
 * Luật của một biến thể `sequence` (`order`, `maze`, `command`, `rhythm`, `count`). `commit` được
 * gọi vô điều kiện sau `validate`, giống pipeline của kernel. Thời gian KHÔNG nằm trong luật:
 * bên ngoài đẩy thời gian đã trôi qua vào bằng `tick(deltaMs)` (`rhythm`: phát mẫu; `command`:
 * robot chạy từng nhịp, có thể trả phán quyết khi chạy xong).
 */
export interface SequenceRules {
  readonly isWon: boolean;
  readonly isClosed: boolean;
  readonly wrongAttempts: number;
  /** `false` khi đã thắng, đã đóng màn, hoặc đang bận (phát mẫu nhịp). */
  isAcceptingInput(): boolean;
  /** Điều kiện thắng ĐỘNG (legacy `checkWinCondition`): kernel chặn mọi action khi nó đúng. */
  checkWin(): boolean;
  validate(action: GameAction): ActionResult;
  commit(action: GameAction): void;
  /** Đẩy thời gian (ms); trả phán quyết khi một nhịp kết thúc chương trình (`command`). */
  tick(deltaMs: number): ActionResult | null;
  reset(): void;
}
