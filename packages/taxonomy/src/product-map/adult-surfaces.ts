import {
  AGE_PROFILE_DEFAULTS,
  type AgeProfile,
  type EntitlementKey,
  type Lesson,
  type LessonChannel,
  type VoiceReadingLevel,
} from "@mindkid/shared/client";
import type { Domain } from "../domains/keys.js";
import { lessonDomains } from "../pedagogy/lesson-gate.js";
import {
  type EntitlementCheck,
  type LessonAccess,
  lessonFitsProfile,
  resolveLessonAccess,
} from "./progression.js";
import {
  type ExperienceKind,
  experienceKindOf,
  primaryZoneOfLesson,
  type ZoneKey,
} from "./zones.js";

/**
 * Bề mặt người lớn trong MỘT loại tài khoản (change `product-map`, spec `adult-surfaces`).
 * Bề mặt hiện theo khóa tính năng đã kích hoạt (`hasEntitlement`), không theo vai trò:
 * không cột, không nhánh điều kiện theo nghề (`BR-ACT-05`, `BR-ENT-13`).
 */

export const ADULT_SURFACE_KEYS = [
  "parent-hub",
  "teacher-hub",
  "library",
  "creator",
] as const;

export type AdultSurfaceKey = (typeof ADULT_SURFACE_KEYS)[number];

export interface AdultSurfaceDefinition {
  readonly key: AdultSurfaceKey;
  readonly label_vi: string;
  /** Khóa entitlement cần có; `null` nghĩa là mọi tài khoản đều có bề mặt này. */
  readonly requires: EntitlementKey | null;
}

export const ADULT_SURFACES: readonly AdultSurfaceDefinition[] = [
  { key: "parent-hub", label_vi: "Góc phụ huynh", requires: null },
  { key: "library", label_vi: "Thư viện hoạt động", requires: null },
  {
    key: "teacher-hub",
    label_vi: "Góc lớp học",
    requires: "classroom_tools",
  },
  {
    key: "creator",
    label_vi: "Tự tạo hoạt động",
    requires: "create_custom_activity",
  },
];

export function isAdultSurfaceVisible(
  surface: AdultSurfaceDefinition,
  has: EntitlementCheck
): boolean {
  return surface.requires === null || has(surface.requires);
}

/** Bề mặt người lớn hiện cho tài khoản, chỉ phụ thuộc `has(khóa)`. */
export function visibleAdultSurfaces(
  has: EntitlementCheck
): readonly AdultSurfaceKey[] {
  return ADULT_SURFACES.filter((surface) =>
    isAdultSurfaceVisible(surface, has)
  ).map((surface) => surface.key);
}

// ─── Parent-hub ─────────────────────────────────────────────────────

export const PARENT_HUB_SECTIONS = [
  "child-profiles",
  "age-profile",
  "limits",
  "descriptive-report",
  "dialogic-prompts",
  "sensor-consent",
  "keepsakes",
] as const;

export type ParentHubSection = (typeof PARENT_HUB_SECTIONS)[number];

/** Thiết lập theo hồ sơ tuổi áp dụng cho một bé. Chỉ là mặc định, không khóa nội dung. */
export interface AgeProfileSettings {
  readonly age_profile: AgeProfile;
  readonly max_choices_per_screen: number;
  readonly session_minutes: number;
  readonly touch_floor_px: number;
  readonly voice_reading: VoiceReadingLevel;
  /** Luôn `false`: đổi hồ sơ tuổi đổi gợi ý và mặc định, nội dung vẫn mở. */
  readonly content_locked: false;
}

export function ageProfileSettings(profile: AgeProfile): AgeProfileSettings {
  const defaults = AGE_PROFILE_DEFAULTS[profile];
  return {
    age_profile: profile,
    max_choices_per_screen: defaults.maxChoicesPerScreen,
    session_minutes: defaults.sessionMinutes,
    touch_floor_px: defaults.touchFloorPx,
    voice_reading: defaults.voiceReading,
    content_locked: false,
  };
}

// ─── Cổng phụ huynh ─────────────────────────────────────────────────

export const ADULT_FUNCTIONS = [
  "settings",
  "payment",
  "camera",
  "data-deletion",
] as const;

export type AdultFunction = (typeof ADULT_FUNCTIONS)[number];

/** Giữ nút khoá đủ lâu mới mở cổng: chạm lướt của trẻ không mở được (`BR-PGT-01`). */
export const PARENT_GATE_HOLD_MS = 800;

/** Cửa sổ tin cậy sau khi qua cổng (`BR-PGT-04`). */
export const PARENT_GATE_TRUST_MS = 5 * 60 * 1000;

export interface ParentGatePressResult {
  readonly unlocked: boolean;
  /** Luôn `none`: chạm nhầm bị chặn im lặng, không thông báo cho trẻ (`BR-PGT-03`). */
  readonly feedback: "none";
}

export function evaluateParentGatePress(heldMs: number): ParentGatePressResult {
  return { unlocked: heldMs >= PARENT_GATE_HOLD_MS, feedback: "none" };
}

export interface ParentGateSession {
  /** Mốc (ms) vừa qua thử thách người lớn; `null` nếu chưa qua. */
  readonly passed_at_ms: number | null;
}

export interface AdultFunctionDecision {
  readonly allowed: boolean;
  readonly reason: "ok" | "gate-required";
  readonly feedback: "none";
}

/** Mọi chức năng người lớn đều cần cổng: chưa qua hoặc hết cửa sổ tin cậy thì chặn im lặng. */
export function guardAdultFunction(
  _fn: AdultFunction,
  session: ParentGateSession,
  nowMs: number
): AdultFunctionDecision {
  const passed = session.passed_at_ms;
  const trusted = passed !== null && nowMs - passed <= PARENT_GATE_TRUST_MS;
  return {
    allowed: trusted,
    reason: trusted ? "ok" : "gate-required",
    feedback: "none",
  };
}

// ─── Library ────────────────────────────────────────────────────────

export interface LibraryFilter {
  readonly domains?: readonly Domain[];
  readonly profile?: AgeProfile;
  /** Chỉ giữ hoạt động KHÔNG dùng các kênh này (ví dụ `camera`). */
  readonly exclude_channels?: readonly LessonChannel[];
  /** Chỉ giữ hoạt động dùng ít nhất một trong các kênh này. */
  readonly include_channels?: readonly LessonChannel[];
  readonly experiences?: readonly ExperienceKind[];
}

export interface LibraryEntry {
  readonly lesson: Lesson;
  readonly zone: ZoneKey | null;
  /** Trạng thái có/không có tính năng cần thiết. */
  readonly access: LessonAccess;
}

function matchesFilter(lesson: Lesson, filter: LibraryFilter): boolean {
  if (filter.domains && filter.domains.length > 0) {
    const have = lessonDomains(lesson);
    if (!filter.domains.some((domain) => have.includes(domain))) {
      return false;
    }
  }
  if (filter.profile && !lessonFitsProfile(lesson, filter.profile)) {
    return false;
  }
  if (
    filter.exclude_channels?.some((channel) =>
      lesson.channels.includes(channel)
    )
  ) {
    return false;
  }
  if (
    filter.include_channels &&
    filter.include_channels.length > 0 &&
    !filter.include_channels.some((channel) =>
      lesson.channels.includes(channel)
    )
  ) {
    return false;
  }
  if (
    filter.experiences &&
    filter.experiences.length > 0 &&
    !filter.experiences.includes(experienceKindOf(lesson))
  ) {
    return false;
  }
  return true;
}

/** Duyệt kho hoạt động theo domain, hồ sơ tuổi, kênh và loại trải nghiệm. */
export function filterLibrary(
  lessons: readonly Lesson[],
  filter: LibraryFilter,
  has: EntitlementCheck
): LibraryEntry[] {
  return lessons
    .filter((lesson) => matchesFilter(lesson, filter))
    .map((lesson) => ({
      lesson,
      zone: primaryZoneOfLesson(lesson),
      access: resolveLessonAccess(lesson, has),
    }));
}

// ─── Teacher-hub mức đầu ────────────────────────────────────────────

export interface ClassGroup {
  readonly group_id: string;
  readonly child_ids: readonly string[];
}

export interface WeeklyAssignment {
  readonly group_id: string;
  readonly lesson_key: string;
  /** Thứ Hai của tuần giao, `YYYY-MM-DD`. */
  readonly week_start: string;
}

/** Thêm bé vào nhóm trong hạn mức hồ sơ bé của tài khoản (`child_profiles`). */
export function canAddChildToGroup(
  totalChildProfiles: number,
  childProfilesQuota: number
): boolean {
  return totalChildProfiles < childProfilesQuota;
}

/** Hoạt động được giao cho một bé trong tuần: xuất hiện trong gợi ý của bé thuộc nhóm. */
export function assignedLessonKeysForChild(
  childId: string,
  groups: readonly ClassGroup[],
  assignments: readonly WeeklyAssignment[],
  weekStart: string
): readonly string[] {
  const groupIds = new Set(
    groups
      .filter((group) => group.child_ids.includes(childId))
      .map((group) => group.group_id)
  );
  const keys: string[] = [];
  for (const assignment of assignments) {
    if (
      assignment.week_start === weekStart &&
      groupIds.has(assignment.group_id) &&
      !keys.includes(assignment.lesson_key)
    ) {
      keys.push(assignment.lesson_key);
    }
  }
  return keys;
}
