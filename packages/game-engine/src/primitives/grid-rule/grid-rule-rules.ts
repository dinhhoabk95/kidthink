import type { ActionResult, GameAction } from "@mindkid/kernel";

/**
 * Luật của một biến thể `grid-rule` (`fill`, `pattern`, `symmetry`, `build`). `commit` được gọi
 * vô điều kiện sau `validate`, giống pipeline của kernel. Đồng hồ KHÔNG nằm trong luật: bên
 * ngoài đẩy thời gian đã trôi qua vào bằng `tick(deltaMs)` (biến thể không dùng thời gian bỏ qua).
 */
export interface GridRules {
  readonly isWon: boolean;
  readonly isClosed: boolean;
  readonly wrongAttempts: number;
  /** `false` khi chưa nhận input (đã thắng hoặc đã đóng màn). */
  isAcceptingInput(): boolean;
  validate(action: GameAction): ActionResult;
  commit(action: GameAction): void;
  tick(deltaMs: number): void;
  reset(): void;
}
