import type { ActionResult, GameAction } from "@mindkid/kernel";

/**
 * Luật của một biến thể `place` không dựa trên `PlacementMechanic` (`valued`, `remove`).
 * `commit` được gọi vô điều kiện sau `validate`, giống pipeline của kernel.
 */
export interface PlaceRules {
  readonly isWon: boolean;
  readonly isClosed: boolean;
  readonly wrongAttempts: number;
  /** Mục đã đặt/bỏ và đích của nó (xem `PlacePrimitive.getPlacements`). */
  getPlacements(): ReadonlyMap<string, string>;
  /** Số đã đặt (units), tổng giá trị (total) hoặc số đã bớt (remove). */
  getProgress(): number;
  validate(action: GameAction): ActionResult;
  commit(action: GameAction): void;
  reset(): void;
}
