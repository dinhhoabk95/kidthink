import type { PlayMode, SessionPlayer } from "./roster.js";
import { persistsProgress } from "./roster.js";

export interface PlayerCelebration {
  readonly playerId: string;
  readonly persistsProgress: boolean;
}

/**
 * Màn kết thúc phiên nhiều người: ăn mừng mọi người chơi như nhau. Kiểu này
 * cố ý KHÔNG có trường thứ hạng, điểm hay người thắng — cổng
 * `kernel/tests/gates/no-ranking` quét nguồn để giữ điều đó.
 */
export interface SessionCelebration {
  readonly mode: PlayMode;
  readonly celebrated: readonly PlayerCelebration[];
}

export function celebrateAll(
  players: readonly SessionPlayer[],
  mode: PlayMode
): SessionCelebration {
  return {
    mode,
    celebrated: players.map((p) => ({
      playerId: p.playerId,
      persistsProgress: persistsProgress(p),
    })),
  };
}
