/**
 * Khóa taxonomy theo từ khóa (spec `taxonomy-domains`, change `pedagogy-taxonomy`).
 *
 * Cây `domain → strand → skill → objective → lesson`; khóa là slug tiếng Anh
 * kebab-case nối cấp bằng dấu chấm, ví dụ `physical.gross-motor.balance`.
 * Khóa KHÔNG chứa chữ số định danh thứ tự (không `c3.s12`, `gt-001`, `kgm-001`):
 * mã số chỉ còn trong bảng truy vết `legacy-map.json`.
 */

export const DOMAINS = [
  "physical",
  "cognition",
  "mathematics",
  "language",
  "arts",
  "discovery",
  "social-emotional",
  "life-skills",
] as const;

export type Domain = (typeof DOMAINS)[number];

/** `<domain>.<strand>` */
export type StrandKey = `${Domain}.${string}`;

/** `<domain>.<strand>.<skill>` */
export type SkillKey = `${Domain}.${string}.${string}`;

export type KeyLevel = "domain" | "strand" | "skill";

export type KeyRejection =
  | "empty"
  | "numeric-id"
  | "bad-segment"
  | "unknown-domain"
  | "bad-depth";

export type ParsedKey =
  | { ok: true; level: "domain"; domain: Domain }
  | {
      ok: true;
      level: "strand";
      domain: Domain;
      strand: string;
      key: StrandKey;
    }
  | {
      ok: true;
      level: "skill";
      domain: Domain;
      strand: string;
      skill: string;
      key: SkillKey;
      strandKey: StrandKey;
    }
  | { ok: false; reason: KeyRejection; detail: string };

/** Một segment: các từ chữ thường a-z nối bằng một dấu gạch ngang, không chữ số. */
const DIGIT_PATTERN = /\d/;
const SEGMENT_PATTERN = /^[a-z]+(?:-[a-z]+)*$/;

export function isDomain(value: string): value is Domain {
  return DOMAINS.some((d) => d === value);
}

function reject(reason: KeyRejection, detail: string): ParsedKey {
  return { ok: false, reason, detail };
}

/**
 * Phân tích một khóa ở bất kỳ cấp nào (1-3 segment). Từ chối khóa mã số
 * (`c3.s12`, `gt-001`, `kgm-001`) và mọi segment không phải kebab-case chữ thường.
 */
export function parseTaxonomyKey(raw: string): ParsedKey {
  if (raw.length === 0) {
    return reject("empty", "khóa rỗng");
  }
  const segments = raw.split(".");
  if (segments.length > 3) {
    return reject(
      "bad-depth",
      `${segments.length} cấp, tối đa 3 (domain.strand.skill)`
    );
  }
  for (const segment of segments) {
    if (DIGIT_PATTERN.test(segment)) {
      return reject("numeric-id", `segment "${segment}" chứa chữ số`);
    }
    if (!SEGMENT_PATTERN.test(segment)) {
      return reject(
        "bad-segment",
        `segment "${segment}" không phải kebab-case`
      );
    }
  }
  const [domain, strand, skill] = segments;
  if (domain === undefined || !isDomain(domain)) {
    return reject(
      "unknown-domain",
      `domain "${domain ?? ""}" không thuộc tám domain`
    );
  }
  if (strand === undefined) {
    return { ok: true, level: "domain", domain };
  }
  const strandKey: StrandKey = `${domain}.${strand}`;
  if (skill === undefined) {
    return { ok: true, level: "strand", domain, strand, key: strandKey };
  }
  return {
    ok: true,
    level: "skill",
    domain,
    strand,
    skill,
    key: `${domain}.${strand}.${skill}`,
    strandKey,
  };
}

export function isStrandKey(raw: string): raw is StrandKey {
  const parsed = parseTaxonomyKey(raw);
  return parsed.ok && parsed.level === "strand";
}

export function isSkillKey(raw: string): raw is SkillKey {
  const parsed = parseTaxonomyKey(raw);
  return parsed.ok && parsed.level === "skill";
}
