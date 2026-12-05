import type { ActionResult, GameAction } from "@mindkid/kernel";

/**
 * Luật của một biến thể `pair` (`match`, `flip-cards`). `commit` được gọi vô điều kiện sau
 * `validate`, giống pipeline của kernel. Đồng hồ do bên ngoài đẩy vào qua `tick`.
 */
export interface PairRules {
  readonly isWon: boolean;
  readonly isClosed: boolean;
  readonly wrongAttempts: number;
  /** `false` khi chưa nhận input (đang xem trước thẻ, đã thắng hoặc đóng màn). */
  isAcceptingInput(): boolean;
  /** Số cặp đã ghép. */
  getMatchCount(): number;
  validate(action: GameAction): ActionResult;
  commit(action: GameAction): void;
  /** Đẩy thời gian đã trôi qua (ms). Biến thể không dùng thời gian bỏ qua. */
  tick(deltaMs: number): void;
  reset(): void;
}
