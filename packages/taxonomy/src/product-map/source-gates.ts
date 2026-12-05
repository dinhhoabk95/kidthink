/**
 * Logic thuần của hai cổng quét nguồn của change `product-map`:
 * - `reward-gate`: phần thưởng sưu tập KHÔNG có tiền tệ, số dư, giá (spec `progression`).
 * - `role-gate`: bề mặt người lớn KHÔNG có role/persona (`BR-ACT-05`, spec `adult-surfaces`).
 *
 * Việc đọc file nằm ở test cổng (`tests/gates/`); ở đây chỉ phân tích chuỗi nguồn.
 * Bỏ comment (và chuỗi, tuỳ chế độ) trước khi quét để chữ trong văn xuôi tiếng Việt
 * hoặc nhãn hiển thị không làm đỏ cổng.
 */

export type GateRule = "currency" | "role";

export interface SourceFinding {
  readonly source: string;
  readonly rule: GateRule;
  readonly token: string;
  readonly line: number;
}

export interface ScanOptions {
  /**
   * `true` giữ nội dung chuỗi (dùng cho schema DB, nơi tên cột nằm trong chuỗi:
   * `text("role")`). `false` bỏ chuỗi để nhãn tiếng Việt không bị tính.
   */
  readonly includeStrings: boolean;
}

type SpanKind = "comment" | "string";

interface Span {
  readonly kind: SpanKind;
  /** Vị trí ngay sau ký tự cuối của span. */
  readonly stop: number;
}

const NEWLINE = /[^\n]/g;
const SEPARATORS = /[_-]+/;
const CAMEL_BOUNDARY = /([a-z0-9])([A-Z])/g;

function blank(text: string): string {
  return text.replace(NEWLINE, " ");
}

function endOfString(source: string, start: number, quote: string): number {
  let j = start + 1;
  while (j < source.length && source.charAt(j) !== quote) {
    j += source.charAt(j) === "\\" ? 2 : 1;
  }
  return Math.min(source.length, j + 1);
}

/** Span comment hoặc chuỗi bắt đầu tại `i`; `null` nếu `i` là mã thường. */
function spanAt(source: string, i: number): Span | null {
  const ch = source.charAt(i);
  const next = source.charAt(i + 1);
  if (ch === "/" && next === "/") {
    const end = source.indexOf("\n", i);
    return { kind: "comment", stop: end < 0 ? source.length : end };
  }
  if (ch === "/" && next === "*") {
    const end = source.indexOf("*/", i + 2);
    return { kind: "comment", stop: end < 0 ? source.length : end + 2 };
  }
  if (ch === '"' || ch === "'" || ch === "`") {
    return { kind: "string", stop: endOfString(source, i, ch) };
  }
  return null;
}

/** Thay comment (và chuỗi nếu không giữ) bằng khoảng trắng, giữ nguyên số dòng. */
export function stripNonCode(source: string, options: ScanOptions): string {
  let out = "";
  let i = 0;
  while (i < source.length) {
    const span = spanAt(source, i);
    if (span === null) {
      out += source.charAt(i);
      i += 1;
      continue;
    }
    const chunk = source.slice(i, span.stop);
    out +=
      span.kind === "string" && options.includeStrings ? chunk : blank(chunk);
    i = span.stop;
  }
  return out;
}

const IDENTIFIER = /[A-Za-z_][A-Za-z0-9_]*/g;

/** Tách identifier thành các phần chữ thường: `isTeacher` -> `is`,`teacher`; `snake_case` -> từng từ. */
export function identifierParts(identifier: string): string[] {
  return identifier
    .replace(CAMEL_BOUNDARY, "$1_$2")
    .split(SEPARATORS)
    .filter((part) => part.length > 0)
    .map((part) => part.toLowerCase());
}

const CURRENCY_PARTS: ReadonlySet<string> = new Set([
  "price",
  "prices",
  "balance",
  "coin",
  "coins",
  "currency",
  "wallet",
  "gem",
  "gems",
  "shop",
  "cost",
  "costs",
  "points",
]);

const ROLE_PARTS: ReadonlySet<string> = new Set([
  "role",
  "roles",
  "persona",
  "personas",
]);

const ROLE_BRANCH = /^is(Teacher|Parent|Educator|Guardian)$/;

function scan(
  label: string,
  source: string,
  options: ScanOptions,
  rule: GateRule,
  matches: (identifier: string) => boolean
): SourceFinding[] {
  const findings: SourceFinding[] = [];
  const lines = stripNonCode(source, options).split("\n");
  lines.forEach((text, index) => {
    for (const match of text.matchAll(IDENTIFIER)) {
      if (matches(match[0])) {
        findings.push({
          source: label,
          rule,
          token: match[0],
          line: index + 1,
        });
      }
    }
  });
  return findings;
}

/** Cổng phần thưởng: tìm identifier gợi tiền tệ, số dư, giá, cửa hàng. */
export function findCurrencyTokens(
  label: string,
  source: string,
  options: ScanOptions
): SourceFinding[] {
  return scan(label, source, options, "currency", (identifier) =>
    identifierParts(identifier).some((part) => CURRENCY_PARTS.has(part))
  );
}

/** Cổng không-role: tìm cột/thuộc tính `role`/`persona` và nhánh `isTeacher`-kiểu. */
export function findRoleTokens(
  label: string,
  source: string,
  options: ScanOptions
): SourceFinding[] {
  return scan(
    label,
    source,
    options,
    "role",
    (identifier) =>
      ROLE_BRANCH.test(identifier) ||
      identifierParts(identifier).some((part) => ROLE_PARTS.has(part))
  );
}
