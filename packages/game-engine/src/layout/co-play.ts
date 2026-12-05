/**
 * Chơi cùng trên một thiết bị (change `product-map`, spec `co-play`).
 *
 * - Mỗi người chơi có hồ sơ tuổi riêng: mức khó và giúp đỡ theo từng người
 *   (`AGE_PROFILE_DEFAULTS`), còn vùng chạm của cả phiên theo hồ sơ NHỎ TUỔI NHẤT
 *   (`sessionTouchFloor`, `multi-player-session`).
 * - Khi có người lớn, màn hình tách hai vùng không giao nhau: vùng bé và vùng người
 *   lớn. Gợi ý đối thoại (`dialogic-prompts`) chỉ nằm ở vùng người lớn; màn hình bé
 *   không bao giờ nhận đáp án hay gợi ý của người lớn.
 * - Kết quả chung: ăn mừng mọi người chơi, không xếp hạng, không điểm so sánh.
 * - Chơi từ xa là điểm cắm, chưa kích hoạt, không dữ liệu trẻ rời thiết bị.
 *
 * Module thuần: không đọc DOM, không đụng layout hiện có.
 */

import type { AgeProfile } from "@mindkid/shared/age-bands";
import {
  AGE_PROFILE_DEFAULTS,
  type VoiceReadingLevel,
} from "@mindkid/shared/age-profile-defaults";
import { SLOT_GAP_PX } from "./constants.js";
import {
  MAX_PLAYERS,
  type PlayerZone,
  partitionPlayerZones,
  sessionTouchFloor,
} from "./player-zones.js";
import type { ZoneRect } from "./stage-zones.js";

export type CoPlayerKind = "child" | "adult" | "guest";

export interface CoPlayPlayer {
  readonly playerId: string;
  readonly kind: CoPlayerKind;
  /** Hồ sơ tuổi; `null` với người lớn (không chơi theo hồ sơ bé). */
  readonly ageProfile: AgeProfile | null;
  /** Chỉ hồ sơ bé thật mới có; khách và người lớn là `null`. */
  readonly childProfileId: string | null;
}

/** Ba chế độ chơi cùng; chơi một mình (`solo`) không cần module này. */
export type CoPlayMode = "co-play" | "sibling" | "group";

/**
 * Khóa tính năng cho chơi nhiều người trong gia đình (quyết định gói: xem `design.md`).
 * Khai literal vì game-engine không import barrel `@mindkid/shared`; test khớp registry
 * ở `co-play.test.ts`.
 */
export type CoPlayEntitlementKey = "family_multiplayer";

export const CO_PLAY_ENTITLEMENT: CoPlayEntitlementKey = "family_multiplayer";

export interface CoPlayAvailability {
  readonly available: boolean;
  readonly requires: CoPlayEntitlementKey;
  /** Khi chưa có tính năng: bé vẫn chơi một mình, người lớn ngồi cạnh (không khóa cứng). */
  readonly fallback: "solo-with-adult-nearby" | null;
}

export function coPlayAvailability(
  has: (key: CoPlayEntitlementKey) => boolean
): CoPlayAvailability {
  const available = has(CO_PLAY_ENTITLEMENT);
  return {
    available,
    requires: CO_PLAY_ENTITLEMENT,
    fallback: available ? null : "solo-with-adult-nearby",
  };
}

export type RosterIssue =
  | "too-few-players"
  | "too-many-players"
  | "duplicate-player-id"
  | "needs-exactly-one-adult"
  | "needs-two-children"
  | "adult-only"
  | "adult-with-profile"
  | "child-without-profile"
  | "child-without-record"
  | "guest-with-record";

function countOf(players: readonly CoPlayPlayer[], kind: CoPlayerKind): number {
  return players.filter((player) => player.kind === kind).length;
}

function playerIssues(player: CoPlayPlayer): RosterIssue[] {
  const issues: RosterIssue[] = [];
  if (player.kind === "adult" && player.ageProfile !== null) {
    issues.push("adult-with-profile");
  }
  if (player.kind !== "adult" && player.ageProfile === null) {
    issues.push("child-without-profile");
  }
  if (player.kind === "child" && player.childProfileId === null) {
    issues.push("child-without-record");
  }
  if (player.kind === "guest" && player.childProfileId !== null) {
    issues.push("guest-with-record");
  }
  return issues;
}

/** Một phiên có tối đa bốn người chơi (`multi-player-session`). */
export const CO_PLAY_MAX_PLAYERS = 4;

/**
 * Kiểm danh sách người chơi cho chế độ chơi cùng. Số bé/khách có vùng chơi bám
 * `MAX_PLAYERS` của layout (4, engine-kernel 4.3).
 */
export function validateCoPlayRoster(
  players: readonly CoPlayPlayer[],
  mode: CoPlayMode
): RosterIssue[] {
  const issues: RosterIssue[] = [];
  if (players.length < 2) {
    issues.push("too-few-players");
  }
  const adults = countOf(players, "adult");
  const kids = players.length - adults;
  if (players.length > CO_PLAY_MAX_PLAYERS || kids > MAX_PLAYERS) {
    issues.push("too-many-players");
  }
  if (new Set(players.map((p) => p.playerId)).size !== players.length) {
    issues.push("duplicate-player-id");
  }
  if (adults > 0 && kids === 0) {
    issues.push("adult-only");
  }
  if (mode === "co-play" && adults !== 1) {
    issues.push("needs-exactly-one-adult");
  }
  if ((mode === "sibling" || mode === "group") && kids < 2) {
    issues.push("needs-two-children");
  }
  for (const player of players) {
    issues.push(...playerIssues(player));
  }
  return [...new Set(issues)];
}

/** Thiết lập theo từng người: mức khó và giúp đỡ đi theo hồ sơ tuổi của chính họ. */
export interface CoPlayPlayerSettings {
  readonly playerId: string;
  readonly ageProfile: AgeProfile;
  readonly maxChoicesPerScreen: number;
  readonly voiceReading: VoiceReadingLevel;
  readonly sessionMinutes: number;
}

/** Người lớn không có thiết lập mức khó (họ không chơi theo hồ sơ bé). */
export function settingsForPlayers(
  players: readonly CoPlayPlayer[]
): CoPlayPlayerSettings[] {
  const out: CoPlayPlayerSettings[] = [];
  for (const player of players) {
    if (player.ageProfile === null) {
      continue;
    }
    const defaults = AGE_PROFILE_DEFAULTS[player.ageProfile];
    out.push({
      playerId: player.playerId,
      ageProfile: player.ageProfile,
      maxChoicesPerScreen: defaults.maxChoicesPerScreen,
      voiceReading: defaults.voiceReading,
      sessionMinutes: defaults.sessionMinutes,
    });
  }
  return out;
}

/** Sàn chạm (px CSS) của phiên = sàn của hồ sơ nhỏ tuổi nhất trong số người chơi có hồ sơ. */
export function coPlayTouchFloor(players: readonly CoPlayPlayer[]): number {
  const profiles: AgeProfile[] = [];
  for (const player of players) {
    if (player.ageProfile !== null) {
      profiles.push(player.ageProfile);
    }
  }
  return sessionTouchFloor(profiles);
}

// ─── Vùng bé và vùng người lớn ──────────────────────────────────────

/** Tỉ lệ chiều cao dành cho vùng người lớn, và sàn/trần của dải đó (logic px). */
const ADULT_STRIP_RATIO = 0.22;
const ADULT_STRIP_MIN_PX = 64;

export interface CoPlayLayout {
  readonly mode: CoPlayMode;
  /** Vùng của từng người chơi là bé hoặc khách; người lớn không có vùng chơi riêng ở đây. */
  readonly kidZones: readonly PlayerZone[];
  /** Vùng gợi ý cho người lớn; `null` khi phiên không có người lớn. */
  readonly adultZone: ZoneRect | null;
  readonly touchFloorCssPx: number;
}

/** Hai hình chữ nhật có giao nhau (diện tích dương) không. */
export function rectsOverlap(a: ZoneRect, b: ZoneRect): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  );
}

/**
 * Chia `canvas` cho phiên chơi cùng. Có người lớn thì dành một dải dưới cùng cho họ
 * (cách vùng bé `SLOT_GAP_PX`). Vùng bé còn lại được chia theo chế độ: `co-play` (người
 * lớn + bé) dùng chung một sân khấu vì cùng hướng tới một mục tiêu; `sibling`/`group` chia
 * mỗi bé một vùng.
 */
export function planCoPlayLayout(
  canvas: ZoneRect,
  players: readonly CoPlayPlayer[],
  mode: CoPlayMode
): CoPlayLayout {
  const issues = validateCoPlayRoster(players, mode);
  if (issues.length > 0) {
    throw new Error(`Danh sách người chơi không hợp lệ: ${issues.join(", ")}`);
  }
  const hasAdult = players.some((player) => player.kind === "adult");
  // Kẹp theo `canvas.h`: canvas thấp hơn sàn dải người lớn thì dải không tràn lên trên canvas.
  const stripH = hasAdult
    ? Math.min(
        canvas.h,
        Math.max(ADULT_STRIP_MIN_PX, canvas.h * ADULT_STRIP_RATIO)
      )
    : 0;
  const kidStage: ZoneRect = hasAdult
    ? { ...canvas, h: Math.max(0, canvas.h - stripH - SLOT_GAP_PX) }
    : canvas;
  const adultZone: ZoneRect | null = hasAdult
    ? { x: canvas.x, y: canvas.y + canvas.h - stripH, w: canvas.w, h: stripH }
    : null;

  const kids = players.filter((player) => player.kind !== "adult");
  const specs = kids.flatMap((kid) =>
    kid.ageProfile === null
      ? []
      : [{ playerId: kid.playerId, ageProfile: kid.ageProfile }]
  );
  const kidZones: PlayerZone[] =
    mode === "co-play"
      ? specs.map((spec) => ({ ...spec, rect: kidStage }))
      : partitionPlayerZones(kidStage, specs);
  return {
    mode,
    kidZones,
    adultZone,
    touchFloorCssPx: coPlayTouchFloor(players),
  };
}

// ─── Gợi ý đối thoại: không lộ đáp án cho bé ────────────────────────

export interface CoPlayActivityContent {
  readonly kidPromptVi: string;
  /** Đáp án đúng, chỉ dùng để kiểm rò rỉ; KHÔNG bao giờ đưa vào màn hình bé hay người lớn. */
  readonly answerKeyVi: readonly string[];
  /** Câu hỏi gợi mở cho người lớn (`dialogic-prompts`). */
  readonly dialogicPromptsVi: readonly string[];
}

export interface KidScreen {
  readonly promptVi: string;
  readonly zones: readonly PlayerZone[];
}

export interface AdultScreen {
  readonly zone: ZoneRect;
  readonly dialogicPromptsVi: readonly string[];
}

export interface CoPlayScreens {
  readonly kid: KidScreen;
  /** `null` khi phiên không có người lớn. */
  readonly adult: AdultScreen | null;
}

function normalize(text: string): string {
  return text.normalize("NFC").toLowerCase();
}

/** Lời dẫn của bé chứa đáp án thì rò rỉ: trả đáp án bị lộ. */
export function leakedAnswers(content: CoPlayActivityContent): string[] {
  const prompt = normalize(content.kidPromptVi);
  return content.answerKeyVi.filter(
    (answer) => answer.trim().length > 0 && prompt.includes(normalize(answer))
  );
}

/**
 * Tách màn hình bé và màn hình người lớn. Bé chỉ nhận lời dẫn và vùng của mình; người
 * lớn nhận gợi ý đối thoại ở vùng riêng. Lời dẫn của bé làm lộ đáp án thì từ chối.
 */
export function buildCoPlayScreens(
  content: CoPlayActivityContent,
  layout: CoPlayLayout
): CoPlayScreens {
  const leaked = leakedAnswers(content);
  if (leaked.length > 0) {
    throw new Error(`Lời dẫn của bé làm lộ đáp án: ${leaked.join(", ")}`);
  }
  return {
    kid: { promptVi: content.kidPromptVi, zones: layout.kidZones },
    adult: layout.adultZone
      ? {
          zone: layout.adultZone,
          dialogicPromptsVi: content.dialogicPromptsVi,
        }
      : null,
  };
}

// ─── Kết thúc phiên, dữ liệu, chơi từ xa ────────────────────────────

export interface CoPlayCelebration {
  /** Mọi người chơi cùng ăn mừng; không có thứ hạng, điểm so sánh hay người thắng. */
  readonly celebratePlayerIds: readonly string[];
}

export function buildCoPlayCelebration(
  players: readonly CoPlayPlayer[]
): CoPlayCelebration {
  return { celebratePlayerIds: players.map((player) => player.playerId) };
}

/** Chỉ hồ sơ bé thật được ghi nhận lâu dài; người lớn và khách thì không. */
export function longTermRecordOwner(player: CoPlayPlayer): string | null {
  return player.kind === "child" ? player.childProfileId : null;
}

export interface RemotePlayStatus {
  readonly available: false;
  /** Điểm cắm cho giai đoạn sau; không kích hoạt trong change này. */
  readonly extensionPoint: "remote-play";
  readonly childDataLeavesDevice: false;
}

export const REMOTE_PLAY: RemotePlayStatus = {
  available: false,
  extensionPoint: "remote-play",
  childDataLeavesDevice: false,
};

/** Tìm tùy chọn chơi từ xa: chưa khả dụng, không gửi dữ liệu trẻ đi đâu. */
export function requestRemotePlay(): RemotePlayStatus {
  return REMOTE_PLAY;
}
