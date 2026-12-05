import type { ActionResult, GameAction } from "@mindkid/kernel";
import { type MazeCoreParams, MazeRules } from "../stroke/maze-rules.js";
import type { SequenceRules } from "./sequence-rules.js";

/**
 * Biến thể `sequence/maze` (GT-013 `input_mode = arrows`): lập kế hoạch đường đi bằng bước rời
 * (mũi tên, chạm ô kề) trên lưới có tường, đi qua đủ ô bắt buộc rồi tới đích. Dùng chung MỘT bộ
 * máy `MazeRules` với `stroke/maze-stroke` (legacy cũng dùng một bộ máy cho cả hai chế độ), nên
 * mọi luật (tường, lùi, ô bắt buộc, đóng màn khi không thử lại) trùng nhau; lớp này chỉ khớp
 * giao diện `SequenceRules`.
 */
export class MazeStepsRules implements SequenceRules {
  private readonly maze: MazeRules;

  constructor(params: MazeCoreParams) {
    this.maze = new MazeRules(params);
  }

  /** Luật mê cung bên dưới (đường đã đi). */
  get rules(): MazeRules {
    return this.maze;
  }

  get isWon(): boolean {
    return this.maze.isWon;
  }

  get isClosed(): boolean {
    return this.maze.isClosed;
  }

  get wrongAttempts(): number {
    return this.maze.wrongAttempts;
  }

  isAcceptingInput(): boolean {
    return this.maze.isAcceptingInput();
  }

  checkWin(): boolean {
    return this.maze.checkWin();
  }

  validate(action: GameAction): ActionResult {
    return this.maze.validate(action);
  }

  commit(action: GameAction): void {
    this.maze.commit(action);
  }

  /** Không có luật theo thời gian: legacy `update` chỉ chạy hiệu ứng bước chân và rung. */
  tick(deltaMs: number): ActionResult | null {
    this.maze.tick(deltaMs);
    return null;
  }

  reset(): void {
    this.maze.reset();
  }
}
