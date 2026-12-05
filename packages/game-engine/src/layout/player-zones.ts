/**
 * Hình học theo hồ sơ tuổi và vùng theo người chơi (engine-kernel 3.2).
 *
 * - Sàn chạm đọc từ `AgeProfile` (`TOUCH_FLOOR_BY_AGE_PROFILE`), không từ band
 *   legacy: `toddler` có sàn 120px, lớn hơn 96px của band 3-4.
 * - Phiên nhiều người chơi giữ sàn chạm của hồ sơ NHỎ TUỔI NHẤT trong phiên
 *   (sàn lớn nhất), để bé nhỏ không bị vùng chạm hẹp thiệt thòi.
 * - Một người chơi: vùng = nguyên sân khấu và slot giữ nguyên từng điểm ảnh
 *   khi sàn của hồ sơ không lớn hơn sàn layout đã dùng (parity `BR-LAY-10`).
 * - Hai người chơi: chia đôi sân khấu theo cạnh dài, cách nhau `SLOT_GAP_PX`.
 *
 * Module thuần: không đọc DOM, không đụng layout hiện có.
 */

import { MAX_SESSION_PLAYERS } from "@mindkid/kernel";
import {
  AGE_PROFILE_TO_LEGACY_BAND,
  AGE_PROFILES,
  type AgeProfile,
} from "@mindkid/shared/age-bands";
import { TOUCH_FLOOR_BY_AGE_PROFILE } from "@mindkid/shared/touch-floors";
import { cssPxToLogicPx, SLOT_GAP_PX } from "./constants.js";
import type { ZoneRect } from "./stage-zones.js";
import type { LayoutFn, LayoutInput, Slot } from "./types.js";

export interface PlayerSpec {
  readonly playerId: string;
  readonly ageProfile: AgeProfile;
}

export interface PlayerZone {
  readonly playerId: string;
  readonly ageProfile: AgeProfile;
  /** Vùng của người chơi trong không gian logic; `null` = dùng mặc định layout (1 người, không có `stage`). */
  readonly rect: ZoneRect | null;
}

/** Số người chơi tối đa một phiên (`multi-player-session`: 1 đến 4). */
export const MAX_PLAYERS = MAX_SESSION_PLAYERS;

/** Sàn chạm (px CSS) của một hồ sơ tuổi. */
export function touchFloorOfProfile(profile: AgeProfile): number {
  return TOUCH_FLOOR_BY_AGE_PROFILE[profile];
}

/** Hồ sơ nhỏ tuổi nhất trong phiên (theo thứ tự `AGE_PROFILES`: toddler đứng đầu). */
export function youngestProfile(profiles: readonly AgeProfile[]): AgeProfile {
  let best: AgeProfile | undefined;
  let bestRank = Number.POSITIVE_INFINITY;
  for (const profile of profiles) {
    const rank = AGE_PROFILES.indexOf(profile);
    if (rank < bestRank) {
      best = profile;
      bestRank = rank;
    }
  }
  if (best === undefined) {
    throw new Error("Phiên cần ít nhất một hồ sơ tuổi.");
  }
  return best;
}

/** Sàn chạm của phiên = sàn của hồ sơ nhỏ tuổi nhất (px CSS). */
export function sessionTouchFloor(profiles: readonly AgeProfile[]): number {
  return touchFloorOfProfile(youngestProfile(profiles));
}

function assertPlayers(players: readonly PlayerSpec[]): void {
  if (players.length < 1 || players.length > MAX_PLAYERS) {
    throw new Error(
      `Chỉ hỗ trợ từ 1 đến ${MAX_PLAYERS} người chơi, nhận ${players.length}.`
    );
  }
  const ids = new Set(players.map((p) => p.playerId));
  if (ids.size !== players.length) {
    throw new Error("playerId trong phiên phải khác nhau.");
  }
}

/** Cắt `total` thành `count` phần đều nhau, cách nhau `gap`. */
function evenParts(total: number, count: number, gap: number): number {
  return Math.max(0, (total - gap * (count - 1)) / count);
}

/**
 * Chia sân khấu cho người chơi, chừa `SLOT_GAP_PX` giữa các vùng.
 * - 1 người: nguyên sân khấu.
 * - 2 hoặc 3 người: chia đều theo cạnh dài (ngang thì trái sang phải, dọc thì
 *   trên xuống dưới).
 * - 4 người: lưới 2x2, thứ tự trái-phải rồi trên-dưới.
 */
export function partitionPlayerZones(
  stage: ZoneRect | undefined,
  players: readonly PlayerSpec[]
): PlayerZone[] {
  assertPlayers(players);
  const [first] = players;
  if (!first) {
    return [];
  }
  if (players.length === 1) {
    return [
      {
        playerId: first.playerId,
        ageProfile: first.ageProfile,
        rect: stage ?? null,
      },
    ];
  }
  if (!stage) {
    throw new Error("Nhiều người chơi cần `stage` để chia vùng.");
  }
  const gap = SLOT_GAP_PX;
  if (players.length === 4) {
    const w = evenParts(stage.w, 2, gap);
    const h = evenParts(stage.h, 2, gap);
    return players.map((p, i) => ({
      playerId: p.playerId,
      ageProfile: p.ageProfile,
      rect: {
        x: stage.x + (i % 2) * (w + gap),
        y: stage.y + Math.floor(i / 2) * (h + gap),
        w,
        h,
      },
    }));
  }
  const count = players.length;
  const splitAlongWidth = stage.w >= stage.h;
  const part = evenParts(splitAlongWidth ? stage.w : stage.h, count, gap);
  return players.map((p, i) => ({
    playerId: p.playerId,
    ageProfile: p.ageProfile,
    rect: splitAlongWidth
      ? { x: stage.x + i * (part + gap), y: stage.y, w: part, h: stage.h }
      : { x: stage.x, y: stage.y + i * (part + gap), w: stage.w, h: part },
  }));
}

/** Nâng vùng chạm lên tối thiểu `floorLogicPx`; slot đã đủ thì giữ nguyên (cùng tham chiếu). */
function raiseTouchFloor(slot: Slot, floorLogicPx: number): Slot {
  if (slot.hitW >= floorLogicPx && slot.hitH >= floorLogicPx) {
    return slot;
  }
  return {
    ...slot,
    hitW: Math.max(slot.hitW, floorLogicPx),
    hitH: Math.max(slot.hitH, floorLogicPx),
  };
}

/** Slot có vùng chạm dưới sàn (logic px). Rỗng nghĩa là đạt. */
export function touchFloorViolations(
  slots: readonly Slot[],
  floorLogicPx: number
): Slot[] {
  return slots.filter(
    (slot) => slot.hitW < floorLogicPx || slot.hitH < floorLogicPx
  );
}

export type LayoutBaseInput = Omit<
  LayoutInput,
  "stage" | "ageBand" | "minTouchCssPx"
>;

export interface PlayerLayout {
  readonly playerId: string;
  readonly zone: PlayerZone;
  readonly slots: Slot[];
  /** Sàn chạm đã áp (logic px) = sàn của hồ sơ nhỏ tuổi nhất, quy theo `cssPerLogic`. */
  readonly touchFloorLogicPx: number;
}

/**
 * Tính slot cho từng người chơi: chạy `layoutFn` trong vùng của người đó, rồi
 * đảm bảo vùng chạm >= sàn của hồ sơ nhỏ tuổi nhất phiên. Layout được gọi với
 * band legacy tương ứng hồ sơ của người chơi (hình học cũ), còn sàn chạm đi
 * theo hồ sơ — nên `toddler` (120px) vẫn nhận sàn riêng dù dùng chung band 3-4.
 */
export function layoutForPlayers(
  layoutFn: LayoutFn,
  base: LayoutBaseInput,
  players: readonly PlayerSpec[],
  stage?: ZoneRect
): PlayerLayout[] {
  const zones = partitionPlayerZones(stage, players);
  const floorCssPx = sessionTouchFloor(players.map((p) => p.ageProfile));
  const floorLogicPx = cssPxToLogicPx(floorCssPx, base.cssPerLogic ?? 1);
  return zones.map((zone) => {
    const input: LayoutInput = {
      ...base,
      ageBand: AGE_PROFILE_TO_LEGACY_BAND[zone.ageProfile],
      ...(zone.rect ? { stage: zone.rect } : {}),
    };
    const raw = layoutFn(input);
    const slots = raw.map((slot) => raiseTouchFloor(slot, floorLogicPx));
    if (zones.length > 1 && zone.rect) {
      assertHitsInsideZone(slots, zone.rect, zone.playerId);
    }
    return {
      playerId: zone.playerId,
      zone,
      slots,
      touchFloorLogicPx: floorLogicPx,
    };
  });
}

/** Sai số làm tròn (logic px) khi so mép vùng chạm với mép vùng người chơi. */
const ZONE_EDGE_EPSILON_PX = 0.5;

/**
 * Nhiều người chơi: vùng chạm (đã nâng lên sàn) phải nằm trọn trong vùng của
 * chính người đó, không thì chạm của bé này rơi vào vùng bé kia. Vùng quá nhỏ
 * cho sàn của hồ sơ nhỏ tuổi nhất (vd. 4 người, nhiều slot, màn hẹp) thì không
 * có cách đạt cả hai luật `multi-player-session` — ném lỗi để lớp trên giảm số
 * slot hoặc số người, thay vì lặng lẽ cho vùng chạm chồng nhau.
 */
function assertHitsInsideZone(
  slots: readonly Slot[],
  rect: ZoneRect,
  playerId: string
): void {
  const e = ZONE_EDGE_EPSILON_PX;
  const outside = slots.filter(
    (slot) =>
      slot.x - slot.hitW / 2 < rect.x - e ||
      slot.x + slot.hitW / 2 > rect.x + rect.w + e ||
      slot.y - slot.hitH / 2 < rect.y - e ||
      slot.y + slot.hitH / 2 > rect.y + rect.h + e
  );
  if (outside.length > 0) {
    throw new Error(
      `Vùng của người chơi ${playerId} quá nhỏ cho sàn chạm: ${outside.length} slot tràn ra ngoài vùng.`
    );
  }
}
