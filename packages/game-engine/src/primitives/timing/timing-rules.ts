import type { ActionResult, GameAction } from "@mindkid/kernel";

/**
 * Luật của một biến thể `timing` (`flash-recall`, `go-no-go`, `rule-switch`). `commit` được gọi
 * vô điều kiện sau `validate`, giống pipeline của kernel. Đồng hồ KHÔNG nằm trong luật: bên
 * ngoài đẩy thời gian đã trôi qua vào bằng `tick(deltaMs)`.
 */
export interface TimingRules {
  readonly isWon: boolean;
  readonly isClosed: boolean;
  readonly wrongAttempts: number;
  /** `false` khi chưa nhận input (đã thắng, đã đóng màn, hoặc đang báo đổi luật). */
  isAcceptingInput(): boolean;
  validate(action: GameAction): ActionResult;
  commit(action: GameAction): void;
  /** Đẩy thời gian (ms). Trả phán quyết của lượt vừa hết giờ (chỉ `go-no-go`), ngược lại `null`. */
  tick(deltaMs: number): ActionResult | null;
  reset(): void;
}
