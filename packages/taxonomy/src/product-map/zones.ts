// Subpath hẹp: file này còn được web import ở client qua `@mindkid/taxonomy/zones`.
import {
  AGE_PROFILE_YEARS,
  AGE_PROFILES,
  type AgeProfile,
} from "@mindkid/shared/age-bands";
import type { Lesson } from "@mindkid/shared/client";
import { DOMAINS, type Domain, parseTaxonomyKey } from "../domains/keys.js";
import { REQUIRED_STRANDS } from "../domains/required-strands.js";

/**
 * Catalog zone của bé (change `product-map`, spec `zone-catalog`).
 *
 * Zone là BỀ MẶT điều hướng, domain là sư phạm: tách để đổi tên/tổ chức giao diện
 * mà không đổi taxonomy. Khóa là slug tiếng Anh; tên hiển thị là tiếng Việt.
 */

export const ZONE_KEYS = [
  "playground",
  "puzzle-park",
  "story-tree",
  "art-studio",
  "music-hall",
  "discovery-lab",
  "feelings-cove",
  "home-helpers",
  "family-room",
] as const;

export type ZoneKey = (typeof ZONE_KEYS)[number];

/** Loại trải nghiệm trong zone. `story` và `challenge` là lesson `activity` gắn tag cùng tên. */
export const EXPERIENCE_KINDS = [
  "studio",
  "activity",
  "offscreen",
  "story",
  "challenge",
] as const;

export type ExperienceKind = (typeof EXPERIENCE_KINDS)[number];

/** Chế độ chơi: một mình, cùng người lớn, anh chị em, nhóm trên một thiết bị. */
export const PLAY_MODES = ["solo", "co-play", "sibling", "group"] as const;

export type PlayMode = (typeof PLAY_MODES)[number];

/** Phạm vi domain mà một zone phục vụ; `strands` rỗng nghĩa là cả domain. */
export interface ZoneServing {
  readonly domain: Domain;
  readonly strands: readonly string[];
}

export interface ZoneDefinition {
  readonly key: ZoneKey;
  /** Tên hiển thị tiếng Việt (bản nháp, chờ chốt: xem `design.md` mục Open Questions). */
  readonly label_vi: string;
  /** Lời đọc tên zone cho bé (giọng đọc tên khu vực). */
  readonly spoken_vi: string;
  /** Rỗng với `family-room` (xuyên domain). */
  readonly serves: readonly ZoneServing[];
  readonly cross_domain: boolean;
  /** Hồ sơ tuổi mà zone phục vụ (và gate độ phủ đòi studio + hoạt động). */
  readonly profiles: readonly AgeProfile[];
  readonly experiences: readonly ExperienceKind[];
  readonly play_modes: readonly PlayMode[];
}

const ALL_EXPERIENCES: readonly ExperienceKind[] = EXPERIENCE_KINDS;
const ALL_MODES: readonly PlayMode[] = PLAY_MODES;
const OLDER_PROFILES: readonly AgeProfile[] = [
  "young-preschool",
  "middle-preschool",
  "pre-k",
];

export const ZONES: readonly ZoneDefinition[] = [
  {
    key: "playground",
    label_vi: "Sân chơi vận động",
    spoken_vi: "Sân chơi vận động",
    serves: [{ domain: "physical", strands: [] }],
    cross_domain: false,
    profiles: AGE_PROFILES,
    experiences: ALL_EXPERIENCES,
    play_modes: ALL_MODES,
  },
  {
    key: "puzzle-park",
    label_vi: "Công viên câu đố",
    spoken_vi: "Công viên câu đố",
    serves: [
      { domain: "cognition", strands: [] },
      { domain: "mathematics", strands: [] },
    ],
    cross_domain: false,
    profiles: OLDER_PROFILES,
    experiences: ALL_EXPERIENCES,
    play_modes: ALL_MODES,
  },
  {
    key: "story-tree",
    label_vi: "Cây truyện",
    spoken_vi: "Cây truyện",
    // `arts.pretend-drama` không có trong spec `zone-catalog`; xếp vào đây (kể chuyện, đóng vai).
    serves: [
      { domain: "language", strands: [] },
      { domain: "arts", strands: ["pretend-drama"] },
    ],
    cross_domain: false,
    profiles: OLDER_PROFILES,
    experiences: ALL_EXPERIENCES,
    play_modes: ALL_MODES,
  },
  {
    key: "art-studio",
    label_vi: "Xưởng nghệ thuật",
    spoken_vi: "Xưởng nghệ thuật",
    serves: [
      { domain: "arts", strands: ["drawing-painting", "crafts-construction"] },
    ],
    cross_domain: false,
    profiles: AGE_PROFILES,
    experiences: ALL_EXPERIENCES,
    play_modes: ALL_MODES,
  },
  {
    key: "music-hall",
    label_vi: "Nhà âm nhạc",
    spoken_vi: "Nhà âm nhạc",
    serves: [{ domain: "arts", strands: ["music", "dance-movement"] }],
    cross_domain: false,
    profiles: AGE_PROFILES,
    experiences: ALL_EXPERIENCES,
    play_modes: ALL_MODES,
  },
  {
    key: "discovery-lab",
    label_vi: "Phòng khám phá",
    spoken_vi: "Phòng khám phá",
    serves: [{ domain: "discovery", strands: [] }],
    cross_domain: false,
    profiles: OLDER_PROFILES,
    experiences: ALL_EXPERIENCES,
    play_modes: ALL_MODES,
  },
  {
    key: "feelings-cove",
    label_vi: "Vịnh cảm xúc",
    spoken_vi: "Vịnh cảm xúc",
    serves: [{ domain: "social-emotional", strands: [] }],
    cross_domain: false,
    profiles: OLDER_PROFILES,
    experiences: ALL_EXPERIENCES,
    play_modes: ALL_MODES,
  },
  {
    key: "home-helpers",
    label_vi: "Bé giúp việc nhà",
    spoken_vi: "Bé giúp việc nhà",
    serves: [{ domain: "life-skills", strands: [] }],
    cross_domain: false,
    profiles: OLDER_PROFILES,
    experiences: ALL_EXPERIENCES,
    play_modes: ALL_MODES,
  },
  {
    key: "family-room",
    label_vi: "Phòng cả nhà",
    spoken_vi: "Phòng cả nhà",
    serves: [],
    cross_domain: true,
    profiles: AGE_PROFILES,
    experiences: ALL_EXPERIENCES,
    play_modes: ["co-play", "sibling", "group"],
  },
];

const ZONE_BY_KEY: ReadonlyMap<ZoneKey, ZoneDefinition> = new Map(
  ZONES.map((zone) => [zone.key, zone])
);

export function getZone(key: ZoneKey): ZoneDefinition {
  const zone = ZONE_BY_KEY.get(key);
  if (!zone) {
    throw new Error(`Zone không tồn tại: ${key}`);
  }
  return zone;
}

export function isZoneKey(value: string): value is ZoneKey {
  return ZONE_KEYS.some((key) => key === value);
}

/**
 * Hồ sơ `toddler` hiển thị bản rút gọn của bản đồ (`design.md`, rủi ro "quá nhiều zone cho bé
 * 2 tuổi"). Số zone cụ thể là ĐỀ XUẤT, chờ product owner chốt (Open Question).
 */
export const TODDLER_ZONE_KEYS: readonly ZoneKey[] = [
  "playground",
  "art-studio",
  "music-hall",
  "family-room",
];

/** Zone hiện trên bản đồ của một hồ sơ tuổi, theo thứ tự catalog. */
export function visibleZones(profile: AgeProfile): readonly ZoneDefinition[] {
  if (profile === "toddler") {
    return ZONES.filter((zone) => TODDLER_ZONE_KEYS.includes(zone.key));
  }
  return ZONES;
}

/** Mọi zone mở cho mọi hồ sơ bé: bản rút gọn chỉ ẩn khỏi bản đồ, không khóa. */
export function isZoneOpen(_zone: ZoneKey, _profile: AgeProfile): boolean {
  return true;
}

// ─── Ánh xạ skill / lesson → zone ───────────────────────────────────

function zoneOfStrand(domain: Domain, strand: string): ZoneKey | null {
  for (const zone of ZONES) {
    for (const serving of zone.serves) {
      if (serving.domain !== domain) {
        continue;
      }
      if (serving.strands.length === 0 || serving.strands.includes(strand)) {
        return zone.key;
      }
    }
  }
  return null;
}

/**
 * Zone chuyên domain của một khóa strand/skill. `arts` có strand ngoài danh sách
 * (không bắt buộc) rơi về `art-studio` để mọi khóa hợp lệ đều thuộc một zone.
 */
export function zoneOfTaxonomyKey(key: string): ZoneKey | null {
  const parsed = parseTaxonomyKey(key);
  if (!parsed.ok || parsed.level === "domain") {
    return null;
  }
  const direct = zoneOfStrand(parsed.domain, parsed.strand);
  if (direct) {
    return direct;
  }
  return parsed.domain === "arts" ? "art-studio" : null;
}

/** Lesson nhiều người chơi cũng xuất hiện ở `family-room`. */
function isFamilyLesson(lesson: Lesson): boolean {
  return lesson.players.max >= 2;
}

/**
 * Mọi zone của lesson. Phần tử đầu là zone CHÍNH: zone của skill đầu tiên trong
 * `skill_keys` (quy tắc xác định, một lesson có đúng một zone chính).
 */
export function zonesForLesson(lesson: Lesson): readonly ZoneKey[] {
  const zones: ZoneKey[] = [];
  for (const skillKey of lesson.skill_keys) {
    const zone = zoneOfTaxonomyKey(skillKey);
    if (zone && !zones.includes(zone)) {
      zones.push(zone);
    }
  }
  if (isFamilyLesson(lesson) && !zones.includes("family-room")) {
    zones.push("family-room");
  }
  return zones;
}

/** Zone chính dùng cho điều hướng và báo cáo; `null` nếu không skill nào ánh xạ được. */
export function primaryZoneOfLesson(lesson: Lesson): ZoneKey | null {
  return zonesForLesson(lesson)[0] ?? null;
}

/** Loại trải nghiệm của lesson: `studio`/`offscreen` theo kind, `story`/`challenge` theo tag. */
export function experienceKindOf(lesson: Lesson): ExperienceKind {
  if (lesson.kind === "activity") {
    if (lesson.tags.includes("story")) {
      return "story";
    }
    if (lesson.tags.includes("challenge")) {
      return "challenge";
    }
  }
  return lesson.kind;
}

// ─── Cổng catalog và độ phủ studio/hoạt động ───────────────────────

export type ZoneRule =
  | "zone-count"
  | "zone-label"
  | "zone-key-format"
  | "domain-not-served"
  | "strand-multi-zone"
  | "zone-missing-studio"
  | "zone-missing-activity"
  | "lesson-no-zone";

export interface ZoneViolation {
  readonly zone: string;
  readonly rule: ZoneRule;
  readonly detail: string;
  readonly profile?: AgeProfile;
}

const KEY_PATTERN = /^[a-z]+(?:-[a-z]+)*$/;

/** Mỗi strand bắt buộc phải thuộc đúng một zone chuyên domain. */
function checkStrandOwnership(
  zones: readonly ZoneDefinition[]
): ZoneViolation[] {
  const violations: ZoneViolation[] = [];
  const owners = new Map<string, ZoneKey[]>();
  for (const zone of zones) {
    for (const serving of zone.serves) {
      const strands =
        serving.strands.length > 0
          ? serving.strands
          : REQUIRED_STRANDS[serving.domain];
      for (const strand of strands) {
        const id = `${serving.domain}.${strand}`;
        owners.set(id, [...(owners.get(id) ?? []), zone.key]);
      }
    }
  }
  for (const domain of DOMAINS) {
    for (const strand of REQUIRED_STRANDS[domain]) {
      const id = `${domain}.${strand}`;
      const found = owners.get(id) ?? [];
      if (found.length === 0) {
        violations.push({
          zone: "*",
          rule: "domain-not-served",
          detail: `strand ${id} không thuộc zone nào`,
        });
      }
      if (found.length > 1) {
        violations.push({
          zone: found.join(","),
          rule: "strand-multi-zone",
          detail: `strand ${id} thuộc nhiều zone chuyên domain: ${found.join(", ")}`,
        });
      }
    }
  }
  return violations;
}

/** Kiểm tra catalog zone: đủ chín zone, slug hợp lệ, mỗi strand bắt buộc thuộc đúng một zone. */
export function checkZoneCatalog(
  zones: readonly ZoneDefinition[] = ZONES
): ZoneViolation[] {
  const violations: ZoneViolation[] = [];
  if (zones.length !== ZONE_KEYS.length) {
    violations.push({
      zone: "*",
      rule: "zone-count",
      detail: `cần ${ZONE_KEYS.length} zone, có ${zones.length}`,
    });
  }
  for (const zone of zones) {
    if (!KEY_PATTERN.test(zone.key)) {
      violations.push({
        zone: zone.key,
        rule: "zone-key-format",
        detail: "khóa zone phải là slug kebab-case, không chữ số",
      });
    }
    if (
      zone.label_vi.trim().length === 0 ||
      zone.spoken_vi.trim().length === 0
    ) {
      violations.push({
        zone: zone.key,
        rule: "zone-label",
        detail: "thiếu tên hiển thị hoặc lời đọc tiếng Việt",
      });
    }
  }
  violations.push(...checkStrandOwnership(zones));
  return violations;
}

function ageCoversProfile(lesson: Lesson, profile: AgeProfile): boolean {
  return AGE_PROFILE_YEARS[profile].some(
    (year) => year >= lesson.age.min && year <= lesson.age.max
  );
}

/**
 * Cổng độ phủ zone (spec `zone-catalog`, "Mỗi zone có studio và hoạt động"): mỗi zone
 * cần ít nhất một `studio`, và với mỗi hồ sơ tuổi nó phục vụ cần ít nhất một `activity`
 * hoặc `offscreen` phủ hồ sơ đó. Lesson không ánh xạ được vào zone nào cũng bị báo.
 */
export function checkZoneCoverage(
  lessons: readonly Lesson[],
  zones: readonly ZoneDefinition[] = ZONES
): ZoneViolation[] {
  const violations: ZoneViolation[] = [];
  const byZone = new Map<ZoneKey, Lesson[]>();
  for (const lesson of lessons) {
    const lessonZones = zonesForLesson(lesson);
    if (lessonZones.length === 0) {
      violations.push({
        zone: "*",
        rule: "lesson-no-zone",
        detail: `lesson ${lesson.key} không thuộc zone nào`,
      });
    }
    for (const zone of lessonZones) {
      byZone.set(zone, [...(byZone.get(zone) ?? []), lesson]);
    }
  }
  for (const zone of zones) {
    const inZone = byZone.get(zone.key) ?? [];
    if (!inZone.some((lesson) => lesson.kind === "studio")) {
      violations.push({
        zone: zone.key,
        rule: "zone-missing-studio",
        detail: `zone ${zone.key} chưa có studio tự do`,
      });
    }
    for (const profile of zone.profiles) {
      const hasGuided = inZone.some(
        (lesson) =>
          (lesson.kind === "activity" || lesson.kind === "offscreen") &&
          ageCoversProfile(lesson, profile)
      );
      if (!hasGuided) {
        violations.push({
          zone: zone.key,
          rule: "zone-missing-activity",
          profile,
          detail: `zone ${zone.key} chưa có activity/offscreen cho hồ sơ ${profile}`,
        });
      }
    }
  }
  return violations;
}
