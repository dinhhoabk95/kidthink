import type { TelemetryEvent } from "../session/contract.js";

/** Tối đa bốn người chơi một phiên (spec `multi-player-session`). */
export const MIN_SESSION_PLAYERS = 1;
export const MAX_SESSION_PLAYERS = 4;

export const PLAYER_ROLES = ["child", "parent", "guest"] as const;
export type PlayerRole = (typeof PLAYER_ROLES)[number];

export interface SessionPlayer {
  readonly playerId: string;
  readonly role: PlayerRole;
  /** Hồ sơ bé gắn với người chơi; chỉ có ở `child`. */
  readonly profileId?: string;
}

export const PLAY_MODES = ["turn", "co-op", "versus"] as const;
export type PlayMode = (typeof PLAY_MODES)[number];

/** Danh sách người chơi hợp lệ: 1..4 người, `playerId` khác nhau. */
export function createRoster(
  players: readonly SessionPlayer[]
): readonly SessionPlayer[] {
  if (
    players.length < MIN_SESSION_PLAYERS ||
    players.length > MAX_SESSION_PLAYERS
  ) {
    throw new Error(
      `Phiên cần từ ${MIN_SESSION_PLAYERS} đến ${MAX_SESSION_PLAYERS} người chơi, nhận ${players.length}.`
    );
  }
  const ids = new Set(players.map((p) => p.playerId));
  if (ids.size !== players.length) {
    throw new Error("playerId trong phiên phải khác nhau.");
  }
  return Object.freeze([...players]);
}

/** Khách không tạo dữ liệu lâu dài (`multi-player-session`: Ghi nhận theo hồ sơ). */
export function persistsProgress(player: SessionPlayer): boolean {
  return player.role !== "guest";
}

/**
 * Giữ telemetry của người chơi có hồ sơ; bỏ của khách. Sự kiện không gắn
 * `player_id` (cấp phiên) và sự kiện của người lạ khỏi danh sách đều giữ/bỏ
 * theo nguyên tắc an toàn: người lạ bị bỏ.
 */
export function filterPersistentTelemetry(
  events: readonly TelemetryEvent[],
  roster: readonly SessionPlayer[]
): TelemetryEvent[] {
  const persistent = new Set(
    roster.filter(persistsProgress).map((p) => p.playerId)
  );
  return events.filter(
    (event) => event.player_id === undefined || persistent.has(event.player_id)
  );
}

export type PlayModeSelection =
  | { readonly ok: true; readonly mode: PlayMode }
  | {
      readonly ok: false;
      /** Chế độ activity hỗ trợ, đề xuất thay cho chế độ bị từ chối. */
      readonly suggested: readonly PlayMode[];
    };

/** Phiên chỉ cho chọn chế độ activity hỗ trợ. */
export function selectPlayMode(
  supported: readonly PlayMode[],
  requested: PlayMode
): PlayModeSelection {
  if (supported.includes(requested)) {
    return { ok: true, mode: requested };
  }
  return { ok: false, suggested: supported };
}
