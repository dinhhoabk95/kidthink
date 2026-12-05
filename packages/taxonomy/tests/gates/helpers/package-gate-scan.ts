import { stripNonCode } from "#src/index";

export interface PackageGateFinding {
  readonly source: string;
  readonly token: string;
  readonly line: number;
}

const PACKAGE_CODE_LITERAL = /PKG-[A-Za-z0-9_]+/g;
const PACKAGE_IDENTIFIER = /\b(?:PACKAGE_CATALOG|packageCode|package_code)\b/g;

/**
 * Cổng "gate theo khóa, không theo tên gói" (`BR-ENT-01/02`): mã gate không được chứa
 * mã gói `PKG-*` hay đọc `PACKAGE_CATALOG`. Comment được bỏ; chuỗi được giữ vì mã gói là chuỗi.
 */
export function findPackageGateTokens(
  label: string,
  source: string
): PackageGateFinding[] {
  const findings: PackageGateFinding[] = [];
  const lines = stripNonCode(source, { includeStrings: true }).split("\n");
  lines.forEach((text, index) => {
    for (const pattern of [PACKAGE_CODE_LITERAL, PACKAGE_IDENTIFIER]) {
      for (const match of text.matchAll(pattern)) {
        findings.push({ source: label, token: match[0], line: index + 1 });
      }
    }
  });
  return findings;
}
