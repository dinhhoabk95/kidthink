import type { ActionResult, GameAction } from "@mindkid/kernel";

/**
 * Luật của một biến thể `dial` (`scale`, `clock-hand`, `pour`). `commit` được gọi vô điều kiện
 * sau `validate`, giống pipeline của kernel. Thời gian KHÔNG nằm trong luật: bên ngoài đẩy thời
 * gian đã trôi qua vào bằng `tick(deltaMs)` (`pour`: màn trình diễn bảo toàn chặn input;
 * `clock-hand`: hết nháy sai thì bỏ chọn phương án sai).
 */
export interface DialRules {
  readonly isWon: boolean;
  readonly isClosed: boolean;
  readonly wrongAttempts: number;
  /** `false` khi chưa nhận input (đã thắng, đã đóng màn, hoặc đang chiếu màn trình diễn). */
  isAcceptingInput(): boolean;
  /** Điều kiện thắng ĐỘNG (legacy `checkWinCondition`): kernel chặn mọi action khi nó đúng. */
  checkWin(): boolean;
  validate(action: GameAction): ActionResult;
  commit(action: GameAction): void;
  /** Đẩy thời gian (ms). Không biến thể nào trả phán quyết khi hết giờ. */
  tick(deltaMs: number): void;
  reset(): void;
}
