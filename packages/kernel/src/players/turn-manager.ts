import type { PlayMode, SessionPlayer } from "./roster.js";

/** Dấu hiệu báo lượt: shell vẽ hình và đọc giọng (`multi-player-session`: Lượt chơi rõ ràng). */
export interface TurnCue {
  readonly playerId: string;
  readonly visual: true;
  readonly voice: true;
}

/**
 * Quản lý lượt. `turn`: lần lượt từng người, chỉ người đến lượt có input.
 * `co-op` và `versus`: mọi người chơi cùng lúc ở vùng riêng, không có lượt.
 */
export class TurnManager {
  private readonly players: readonly SessionPlayer[];
  private readonly mode: PlayMode;
  private index = 0;

  constructor(players: readonly SessionPlayer[], mode: PlayMode) {
    if (players.length === 0) {
      throw new Error("TurnManager cần ít nhất một người chơi.");
    }
    this.players = players;
    this.mode = mode;
  }

  get playMode(): PlayMode {
    return this.mode;
  }

  /** Người đến lượt; `null` ngoài chế độ `turn`. */
  get currentPlayerId(): string | null {
    if (this.mode !== "turn") {
      return null;
    }
    return this.players[this.index]?.playerId ?? null;
  }

  /** Input của `playerId` có được nhận lúc này không (người lạ: không). */
  acceptsInput(playerId: string): boolean {
    if (!this.players.some((p) => p.playerId === playerId)) {
      return false;
    }
    return this.mode !== "turn" || this.currentPlayerId === playerId;
  }

  /** Báo lượt hiện tại (cho hình + giọng); `null` ngoài chế độ `turn`. */
  currentCue(): TurnCue | null {
    const playerId = this.currentPlayerId;
    return playerId === null ? null : { playerId, visual: true, voice: true };
  }

  /** Sang người kế tiếp (vòng tròn). Ngoài `turn` không đổi gì và trả `null`. */
  advance(): TurnCue | null {
    if (this.mode !== "turn") {
      return null;
    }
    this.index = (this.index + 1) % this.players.length;
    return this.currentCue();
  }
}
