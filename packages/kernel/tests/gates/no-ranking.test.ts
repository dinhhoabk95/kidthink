import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const PLAYERS_DIR = join(import.meta.dirname, "..", "..", "src", "players");
const SANDBOX_DIR = join(import.meta.dirname, "..", "..", "src", "sandbox");
const FIXTURE = join(
  import.meta.dirname,
  "..",
  "fixtures",
  "no-ranking-violation.txt"
);
const FIXTURE_CAMEL = join(
  import.meta.dirname,
  "..",
  "fixtures",
  "no-ranking-violation-camel.txt"
);

/**
 * `multi-player-session` (Không phân hạng bé) và `sandbox-free-play` (không
 * điểm số, không đúng/sai): nguồn của hai thư mục này không được có khái niệm
 * thứ hạng, điểm so sánh, người thắng.
 */
const FORBIDDEN: readonly RegExp[] = [
  /\brank(ing|ed|s)?\b/i,
  /\bleaderboard\b/i,
  /\bwinner\b/i,
  /\bscore(s|board)?\b/i,
  /\bloser\b/i,
];

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

/** Tách camelCase (`totalScore` → `total Score`) để `\b` bắt được từ ghép trong tên. */
function splitCamelCase(code: string): string {
  return code.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
}

function violations(source: string): string[] {
  const code = splitCamelCase(stripComments(source));
  return FORBIDDEN.filter((p) => p.test(code)).map((p) => p.source);
}

function listTs(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".ts"))
    .map((f) => join(dir, f));
}

describe("kernel không xếp hạng, không điểm (engine-kernel 4.3, 5.1)", () => {
  it("nguồn thật của players/ và sandbox/ sạch", () => {
    const files = [...listTs(PLAYERS_DIR), ...listTs(SANDBOX_DIR)];
    expect(files.length).toBeGreaterThanOrEqual(5);
    const offenders = files
      .map((file) => ({
        file,
        found: violations(readFileSync(file, "utf8")),
      }))
      .filter((r) => r.found.length > 0);
    expect(offenders).toEqual([]);
  });

  it("ca âm: mẫu vi phạm làm cổng đỏ ở mọi luật", () => {
    expect(violations(readFileSync(FIXTURE, "utf8"))).toHaveLength(
      FORBIDDEN.length
    );
  });

  it("ca âm: tên camelCase (playerRank, totalScore...) cũng làm cổng đỏ ở mọi luật", () => {
    expect(violations(readFileSync(FIXTURE_CAMEL, "utf8"))).toHaveLength(
      FORBIDDEN.length
    );
  });
});
