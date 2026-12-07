import {
  AGE_PROFILE_YEARS,
  type AgeProfile,
  ENTITLEMENT_KEYS,
  type EntitlementKey,
  FEATURE_GATES,
  type FeatureAccess,
  type FeatureKey,
  isValidThemeCode,
  type LearningApproach,
  type Lesson,
  resolveFeatureAccess,
} from "@mindkid/shared/client";
import { parseTaxonomyKey } from "../domains/keys.js";
import { getPublicMoetThemesForDuration } from "../preschool-themes.js";

/**
 * Tiến trình mở (change `product-map`, spec `progression`): free-play là mặc định,
 * bộ ba mỗi ngày chỉ là gợi ý, `program` là lớp kích hoạt theo entitlement, phần thưởng
 * là sưu tập không tiền tệ. Module thuần: không đọc DB, không đọc DOM.
 */

/** Hàm kiểm tính năng theo khóa entitlement (gate theo khóa, không theo tên gói hay vai trò). */
export type EntitlementCheck = (key: EntitlementKey) => boolean;

/**
 * Hợp đồng lesson khai `entitlement_key` dạng slug kebab-case (`motion-play`) còn registry
 * entitlement dùng snake_case (`motion_play`): đổi `-` thành `_` rồi tra registry.
 */
export function resolveEntitlementKey(slug: string): EntitlementKey | null {
  const normalized = slug.replaceAll("-", "_");
  const found = ENTITLEMENT_KEYS.find((entry) => entry.key === normalized);
  return found ? found.key : null;
}

// ─── Free-play: quyền chơi một lesson ───────────────────────────────

/** Phương án thay thế khi thiếu tính năng, thay cho việc khóa cứng bé. */
export type AccessFallback = "offscreen" | "touch" | "adult-read-along";

export type LessonAccess =
  | { readonly state: "open" }
  | {
      readonly state: "fallback";
      readonly fallback: AccessFallback;
      readonly missing: EntitlementKey;
      /** Dấu nhỏ chỉ dành cho phụ huynh; bé không thấy chữ nâng cấp. */
      readonly parent_badge: true;
    }
  | {
      readonly state: "preview";
      readonly missing: EntitlementKey | null;
      readonly parent_badge: true;
    };

function featureKeyForEntitlement(key: EntitlementKey): FeatureKey | null {
  if (key === FEATURE_GATES.camera.entitlement) {
    return "camera";
  }
  if (key === FEATURE_GATES["voice-reading"].entitlement) {
    return "voice-reading";
  }
  return null;
}

function fallbackFor(
  lesson: Lesson,
  featureAccess?: Extract<FeatureAccess, { readonly state: "fallback" }>
): AccessFallback | null {
  if (lesson.channels.includes("camera")) {
    const fromGate =
      featureAccess?.fallback === "offscreen" ? "offscreen" : null;
    if (lesson.alternative_channels.includes("offscreen")) {
      return fromGate ?? "offscreen";
    }
    return "touch";
  }
  if (lesson.channels.includes("voice")) {
    return featureAccess?.fallback === "adult-read-along"
      ? featureAccess.fallback
      : "adult-read-along";
  }
  return null;
}

/**
 * Quyền chơi một lesson. Hàm KHÔNG nhận lộ trình: lesson trong hay ngoài `program`
 * đang kích hoạt cho cùng kết quả (free-play, `BR-ACT-05` không có vai trò). Thiếu
 * entitlement thì ưu tiên phương án thay thế dùng được; chỉ khi không có mới là `preview`.
 * Các gate `motion_play` (`camera`) và `voice_reading` (`voice-reading`) uỷ quyền về
 * `resolveFeatureAccess` của `@mindkid/shared` làm nguồn sự thật duy nhất.
 */
export function resolveLessonAccess(
  lesson: Lesson,
  has: EntitlementCheck
): LessonAccess {
  const required = lesson.entitlement_key;
  if (required === null) {
    return { state: "open" };
  }
  const key = resolveEntitlementKey(required);
  if (key === null) {
    return { state: "preview", missing: null, parent_badge: true };
  }
  const feature = featureKeyForEntitlement(key);
  if (feature !== null) {
    const featureAccess = resolveFeatureAccess(feature, has);
    if (featureAccess.state === "full") {
      return { state: "open" };
    }
    const fallback = fallbackFor(lesson, featureAccess);
    if (fallback) {
      return {
        state: "fallback",
        fallback,
        missing: featureAccess.missing,
        parent_badge: true,
      };
    }
    return {
      state: "preview",
      missing: featureAccess.missing,
      parent_badge: true,
    };
  }
  if (has(key)) {
    return { state: "open" };
  }
  const fallback = fallbackFor(lesson);
  if (fallback) {
    return {
      state: "fallback",
      fallback,
      missing: key,
      parent_badge: true,
    };
  }
  return { state: "preview", missing: key, parent_badge: true };
}

/** Bé chơi được (trực tiếp hoặc bằng phương án thay thế). */
export function isPlayableNow(access: LessonAccess): boolean {
  return access.state !== "preview";
}

// ─── Bộ ba mỗi ngày ─────────────────────────────────────────────────

export const DAILY_ENERGIES = ["active", "calm", "creative"] as const;
export type DailyEnergy = (typeof DAILY_ENERGIES)[number];

/**
 * Nhóm năng lượng của lesson (suy ra, vì hợp đồng lesson chưa có trường riêng):
 * `active` = domain physical, strand dance-movement hoặc cần camera vận động;
 * `creative` = studio, hoặc domain arts, hoặc tag chủ đạo `creativity`;
 * còn lại là `calm`.
 */
export function energyOf(lesson: Lesson): DailyEnergy {
  const domains = new Set<string>();
  const strands = new Set<string>();
  for (const key of lesson.skill_keys) {
    const parsed = parseTaxonomyKey(key);
    if (parsed.ok && parsed.level !== "domain") {
      domains.add(parsed.domain);
      strands.add(`${parsed.domain}.${parsed.strand}`);
    }
  }
  if (
    domains.has("physical") ||
    strands.has("arts.dance-movement") ||
    lesson.channels.includes("camera")
  ) {
    return "active";
  }
  if (
    lesson.kind === "studio" ||
    domains.has("arts") ||
    lesson.approaches[0] === "creativity"
  ) {
    return "creative";
  }
  return "calm";
}

/** Lesson có đề xuất cho hồ sơ tuổi này không (tuổi đề xuất phủ ít nhất một tuổi của hồ sơ). */
export function lessonFitsProfile(
  lesson: Lesson,
  profile: AgeProfile
): boolean {
  return AGE_PROFILE_YEARS[profile].some(
    (year) => year >= lesson.age.min && year <= lesson.age.max
  );
}

export interface DailyTrio {
  readonly date_key: string;
  readonly slots: Readonly<Record<DailyEnergy, Lesson | null>>;
  /** Luôn `false`: bộ ba chỉ là gợi ý, không bắt buộc (`progression`). */
  readonly required: false;
}

export interface DailyTrioInput {
  readonly lessons: readonly Lesson[];
  readonly profile: AgeProfile;
  /** `YYYY-MM-DD` theo ICT; cùng ngày + cùng bé cho cùng bộ ba. */
  readonly date_key: string;
  readonly child_key: string;
  readonly has: EntitlementCheck;
  /** Tag chủ đạo của các hoạt động bé vừa hoàn thành, cũ trước, mới sau. */
  readonly recent_approaches: readonly LearningApproach[];
}

/** Số hoạt động liên tiếp cùng tag chủ đạo tối đa trước khi gợi ý chuyển tag khác. */
export const MAX_CONSECUTIVE_SAME_APPROACH = 3;

/** Tag chủ đạo bị chặn (nếu ba hoạt động gần nhất cùng một tag). */
export function blockedApproach(
  recent: readonly LearningApproach[]
): LearningApproach | null {
  const tail = recent.slice(-MAX_CONSECUTIVE_SAME_APPROACH);
  const first = tail[0];
  if (
    first !== undefined &&
    tail.length === MAX_CONSECUTIVE_SAME_APPROACH &&
    tail.every((tag) => tag === first)
  ) {
    return first;
  }
  return null;
}

const HASH_MODULUS = 2_147_483_629;
const HASH_MULTIPLIER = 31;

/** Băm đa thức: chọn xác định theo ngày và bé, không cần RNG của engine. */
function stableHash(text: string): number {
  let hash = 7;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * HASH_MULTIPLIER + text.charCodeAt(i)) % HASH_MODULUS;
  }
  return hash;
}

function dominantApproach(lesson: Lesson): LearningApproach | null {
  return lesson.approaches[0] ?? null;
}

/**
 * Chọn bộ ba mỗi ngày: một động, một tĩnh, một sáng tạo, theo hồ sơ tuổi và tag chủ đạo.
 * Ưu tiên (1) tag chủ đạo không phải tag đang bị lặp quá ba lần, (2) tag chưa dùng trong
 * bộ ba hôm nay. Không đủ ứng viên thì ô để trống, KHÔNG lấy lesson nhóm khác bù vào.
 */
export function pickDailyTrio(input: DailyTrioInput): DailyTrio {
  const blocked = blockedApproach(input.recent_approaches);
  const used = new Set<LearningApproach>();
  const slots: Record<DailyEnergy, Lesson | null> = {
    active: null,
    calm: null,
    creative: null,
  };
  for (const energy of DAILY_ENERGIES) {
    const pool = input.lessons
      .filter(
        (lesson) =>
          energyOf(lesson) === energy &&
          lessonFitsProfile(lesson, input.profile) &&
          isPlayableNow(resolveLessonAccess(lesson, input.has))
      )
      .sort((a, b) => a.key.localeCompare(b.key));
    const notBlocked = pool.filter(
      (lesson) => blocked === null || dominantApproach(lesson) !== blocked
    );
    const tier1 = notBlocked.length > 0 ? notBlocked : pool;
    const fresh = tier1.filter((lesson) => {
      const tag = dominantApproach(lesson);
      return tag === null || !used.has(tag);
    });
    const candidates = fresh.length > 0 ? fresh : tier1;
    if (candidates.length === 0) {
      continue;
    }
    const index =
      stableHash(`${input.date_key}|${input.child_key}|${energy}`) %
      candidates.length;
    const chosen = candidates[index];
    if (chosen) {
      slots[energy] = chosen;
      const tag = dominantApproach(chosen);
      if (tag) {
        used.add(tag);
      }
    }
  }
  return { date_key: input.date_key, slots, required: false };
}

export interface DailyTrioProgress {
  readonly done: readonly DailyEnergy[];
  readonly remaining: readonly DailyEnergy[];
}

/**
 * Tiến độ bộ ba. Chỉ có `done` và `remaining`: không có cảnh báo, hạn chót hay chuỗi
 * ngày; bé chơi hoạt động khác thì bộ ba vẫn nguyên, không phạt.
 */
export function dailyTrioProgress(
  trio: DailyTrio,
  playedLessonKeys: ReadonlySet<string>
): DailyTrioProgress {
  const done: DailyEnergy[] = [];
  const remaining: DailyEnergy[] = [];
  for (const energy of DAILY_ENERGIES) {
    const lesson = trio.slots[energy];
    if (lesson === null) {
      continue;
    }
    (playedLessonKeys.has(lesson.key) ? done : remaining).push(energy);
  }
  return { done, remaining };
}

// ─── Lộ trình có chương trình ───────────────────────────────────────

export const PROGRAM_ENTITLEMENT_KEY: EntitlementKey =
  FEATURE_GATES.program.entitlement;

export interface ProgramWeek {
  readonly theme_id: string;
  readonly title_vi: string;
  readonly week_start: number;
  readonly week_end: number;
  /** Lesson của tuần/chủ đề; nội dung lesson nằm ngoài phạm vi change này. */
  readonly lesson_keys: readonly string[];
}

export interface ProgramDefinition {
  readonly key: string;
  readonly title_vi: string;
  readonly entitlement_key: EntitlementKey;
  readonly weeks: readonly ProgramWeek[];
}

/**
 * Dựng `program` từ bản đồ chủ đề tuần có sẵn (`MOET_PRESCHOOL_THEMES`, năm 36 tuần)
 * làm khung. `lessonKeysByTheme` ánh xạ `theme_id` sang lesson; chủ đề chưa có thì rỗng.
 */
export function buildThemeProgram(
  lessonKeysByTheme: Readonly<Record<string, readonly string[]>> = {}
): ProgramDefinition {
  const themes = getPublicMoetThemesForDuration(36);
  return {
    key: "year-theme-map",
    title_vi: "Lộ trình theo chủ đề tuần",
    entitlement_key: PROGRAM_ENTITLEMENT_KEY,
    weeks: themes.map((theme) => ({
      theme_id: theme.id,
      title_vi: theme.title_vi,
      week_start: theme.week_start,
      week_end: theme.week_end,
      lesson_keys: lessonKeysByTheme[theme.id] ?? [],
    })),
  };
}

export interface ProgramPreviewWeek {
  readonly theme_id: string;
  readonly title_vi: string;
  readonly week_start: number;
  readonly week_end: number;
  readonly lesson_count: number;
}

export type ProgramState =
  | {
      readonly state: "active";
      readonly weeks: readonly ProgramWeek[];
    }
  | {
      readonly state: "preview";
      readonly weeks: readonly ProgramPreviewWeek[];
      /** Bản xem trước chỉ dành cho phụ huynh và không đổi gì ở free-play. */
      readonly affects_free_play: false;
    };

/** Chưa có entitlement thì chỉ có bản xem trước (không lộ danh sách lesson). */
export function resolveProgramState(
  program: ProgramDefinition,
  has: EntitlementCheck
): ProgramState {
  const isActive =
    program.entitlement_key === FEATURE_GATES.program.entitlement
      ? resolveFeatureAccess("program", has).state === "full"
      : has(program.entitlement_key);
  if (isActive) {
    return { state: "active", weeks: program.weeks };
  }
  return {
    state: "preview",
    affects_free_play: false,
    weeks: program.weeks.map((week) => ({
      theme_id: week.theme_id,
      title_vi: week.title_vi,
      week_start: week.week_start,
      week_end: week.week_end,
      lesson_count: week.lesson_keys.length,
    })),
  };
}

export interface ProgramCursor {
  /**
   * Chỉ số tuần đầu tiên còn lesson chưa làm. Đã xong hết thì là tuần cuối CÓ lesson;
   * tuần chưa có lesson không tính là "đã xong" (chương trình rỗng thì là tuần đầu).
   */
  readonly current_index: number;
  /** Mọi tuần đều vào được: lộ trình cho bỏ qua và quay lại. */
  readonly reachable_indexes: readonly number[];
  readonly can_skip: true;
  readonly can_go_back: true;
  readonly can_play_outside: true;
}

export function programCursor(
  program: ProgramDefinition,
  completedLessonKeys: ReadonlySet<string>
): ProgramCursor {
  const weeks = program.weeks;
  let current = weeks.findIndex((week) =>
    week.lesson_keys.some((key) => !completedLessonKeys.has(key))
  );
  if (current < 0) {
    current = Math.max(
      0,
      weeks.findLastIndex((week) => week.lesson_keys.length > 0)
    );
  }
  return {
    current_index: current,
    reachable_indexes: weeks.map((_, index) => index),
    can_skip: true,
    can_go_back: true,
    can_play_outside: true,
  };
}

// ─── Phần thưởng sưu tập, không tiền tệ ─────────────────────────────

export type CompletionReward =
  | { readonly kind: "sticker"; readonly theme_code: string }
  | { readonly kind: "mascot-gear"; readonly gear_code: string };

/**
 * Phần thưởng khi hoàn thành một hoạt động: một sticker theo chủ đề. Chủ đề lấy từ tag
 * lesson trùng mã chủ đề hợp lệ, nếu không có thì dùng chủ đề dự phòng. Kiểu trả về
 * không có trường số dư, giá hay điều kiện mở khóa bằng điểm (cổng `reward-gate`).
 */
export function rewardForCompletion(
  lesson: Lesson,
  fallbackThemeCode: string
): CompletionReward {
  const tagged = lesson.tags.find((tag) => isValidThemeCode(tag));
  return { kind: "sticker", theme_code: tagged ?? fallbackThemeCode };
}
