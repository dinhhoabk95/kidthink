import {
  FOLK_CULTURE_DOMAINS,
  FOLK_CULTURE_TAG,
  type Lesson,
  parseLesson,
} from "@mindkid/shared/client";
import { type Domain, parseTaxonomyKey } from "../domains/keys.js";

/**
 * Logic thuần của cổng `pedagogy-principles` (specs `pedagogy-principles`, `lesson-kinds`,
 * `learning-approaches`). Việc đọc file nằm ở test cổng; ở đây chỉ phân tích dữ liệu.
 */

export type PedagogyRule =
  | "contract"
  | "playfulness"
  | "camera-alternative"
  | "learning-approach"
  | "taxonomy-key"
  | "primitive";

export interface PedagogyViolation {
  /** Khóa lesson nếu đọc được, nếu không thì nhãn nguồn (đường dẫn file). */
  readonly lesson: string;
  readonly rule: PedagogyRule;
  readonly detail: string;
}

export interface LessonSource {
  readonly source: string;
  readonly raw: object;
}

export interface CheckLessonsOptions {
  /** Primitive đã đăng ký; không truyền thì bỏ qua kiểm tra này (engine-kernel chưa có). */
  readonly registeredPrimitives?: ReadonlySet<string>;
}

export interface CheckLessonsResult {
  readonly lessons: readonly Lesson[];
  readonly violations: readonly PedagogyViolation[];
}

function ruleForPath(path: string): PedagogyRule {
  if (path.startsWith("playfulness")) {
    return "playfulness";
  }
  if (path.startsWith("alternative_channels")) {
    return "camera-alternative";
  }
  if (path.startsWith("approaches")) {
    return "learning-approach";
  }
  return "contract";
}

function labelOf(source: LessonSource): string {
  if ("key" in source.raw) {
    const key = source.raw.key;
    if (typeof key === "string" && key.length > 0) {
      return key;
    }
  }
  return source.source;
}

export function checkLessons(
  sources: readonly LessonSource[],
  options: CheckLessonsOptions = {}
): CheckLessonsResult {
  const violations: PedagogyViolation[] = [];
  const lessons: Lesson[] = [];
  for (const source of sources) {
    const label = labelOf(source);
    const result = parseLesson(source.raw);
    if (!result.ok) {
      for (const issue of result.issues) {
        violations.push({
          lesson: label,
          rule: ruleForPath(issue.path),
          detail: `${issue.path}: ${issue.message}`,
        });
      }
      continue;
    }
    const lesson = result.lesson;
    lessons.push(lesson);
    const parentSkill = lesson.key.split(".").slice(0, 3).join(".");
    if (!lesson.skill_keys.includes(parentSkill)) {
      violations.push({
        lesson: label,
        rule: "taxonomy-key",
        detail: `khóa lesson phải nằm dưới một skill trong skill_keys (skill cha "${parentSkill}")`,
      });
    }
    for (const skillKey of lesson.skill_keys) {
      const parsed = parseTaxonomyKey(skillKey);
      if (!(parsed.ok && parsed.level === "skill")) {
        violations.push({
          lesson: label,
          rule: "taxonomy-key",
          detail: `skill_keys: "${skillKey}" không phải khóa skill hợp lệ`,
        });
      }
    }
    const registry = options.registeredPrimitives;
    if (
      lesson.kind === "activity" &&
      registry &&
      !registry.has(lesson.primitive.id)
    ) {
      violations.push({
        lesson: label,
        rule: "primitive",
        detail: `primitive "${lesson.primitive.id}" chưa đăng ký`,
      });
    }
  }
  return { lessons, violations };
}

/** Các domain mà lesson chạm tới (theo mọi khóa trong `skill_keys`). */
export function lessonDomains(lesson: Lesson): Domain[] {
  const domains = new Set<Domain>();
  for (const key of lesson.skill_keys) {
    const parsed = parseTaxonomyKey(key);
    if (parsed.ok) {
      domains.add(parsed.domain);
    }
  }
  return [...domains];
}

export interface FolkCultureReport {
  readonly missingDomains: readonly Domain[];
  readonly messages: readonly string[];
}

/**
 * Độ phủ `folk-culture`: mỗi domain language/arts/physical/discovery cần ít nhất một
 * lesson gắn thẻ. Giai đoạn đầu chỉ CẢNH BÁO (corpus lesson chưa có nội dung).
 */
export function folkCultureCoverage(
  lessons: readonly Lesson[]
): FolkCultureReport {
  const covered = new Set<Domain>();
  for (const lesson of lessons) {
    if (lesson.tags.includes(FOLK_CULTURE_TAG)) {
      for (const d of lessonDomains(lesson)) {
        covered.add(d);
      }
    }
  }
  const missingDomains = FOLK_CULTURE_DOMAINS.filter((d) => !covered.has(d));
  return {
    missingDomains,
    messages: missingDomains.map(
      (d) => `thiếu lesson gắn thẻ ${FOLK_CULTURE_TAG} ở domain ${d}`
    ),
  };
}

/** Lesson hợp lệ dưới dạng đơn vị đóng góp độ phủ (mỗi lesson tính một lần, domain lấy từ khóa lesson). */
export function lessonCoverageEntries(lessons: readonly Lesson[]): {
  readonly key: string;
  readonly ageMin: number;
  readonly ageMax: number;
}[] {
  return lessons.map((l) => ({
    key: l.key,
    ageMin: l.age.min,
    ageMax: l.age.max,
  }));
}
