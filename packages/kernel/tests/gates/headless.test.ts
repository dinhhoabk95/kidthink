import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC_DIR = join(import.meta.dirname, "..", "..", "src");
const FIXTURE = join(
  import.meta.dirname,
  "..",
  "fixtures",
  "violation-sample.txt"
);

/**
 * Kernel headless (spec `kernel-session`): không DOM, Canvas, Web Audio, module
 * lõi Node; không tự đọc đồng hồ hệ thống, không hẹn giờ, không ngẫu nhiên
 * không tất định. Test spy `Date.now` chỉ phủ đường code được chạy — cổng này
 * quét toàn bộ nguồn.
 */
const FORBIDDEN: readonly {
  readonly name: string;
  readonly pattern: RegExp;
}[] = [
  { name: "import node:*", pattern: /from\s+["']node:/ },
  {
    name: "import engine/rules/ui",
    pattern: /from\s+["']@mindkid\/(game-engine|play-rules|ui|db|play)\b/,
  },
  { name: "window", pattern: /\bwindow\b/ },
  { name: "document", pattern: /\bdocument\./ },
  { name: "Canvas", pattern: /CanvasRenderingContext2D|HTMLCanvasElement/ },
  { name: "Web Audio", pattern: /\b(Offline)?AudioContext\b/ },
  { name: "Date.now", pattern: /\bDate\.now\s*\(/ },
  { name: "performance.now", pattern: /\bperformance\.now\s*\(/ },
  { name: "Math.random", pattern: /\bMath\.random\s*\(/ },
  {
    name: "timer",
    pattern: /\b(setTimeout|setInterval|requestAnimationFrame)\s*\(/,
  },
];

/** Bỏ comment để chữ trong văn xuôi không bị tính là vi phạm. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function findViolations(source: string): string[] {
  const code = stripComments(source);
  return FORBIDDEN.filter((rule) => rule.pattern.test(code)).map(
    (rule) => rule.name
  );
}

function listTs(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      return listTs(full);
    }
    return full.endsWith(".ts") ? [full] : [];
  });
}

describe("kernel headless (engine-kernel 2.2)", () => {
  it("nguồn thật không đụng DOM/Canvas/Web Audio/node:*, đồng hồ hệ thống, timer, Math.random", () => {
    const files = listTs(SRC_DIR);
    expect(files.length).toBeGreaterThan(10);
    const offenders = files
      .map((file) => ({
        file,
        found: findViolations(readFileSync(file, "utf8")),
      }))
      .filter((r) => r.found.length > 0);
    expect(offenders).toEqual([]);
  });

  it("ca âm: mẫu vi phạm làm cổng đỏ ở mọi luật", () => {
    const found = findViolations(readFileSync(FIXTURE, "utf8"));
    expect(found).toEqual(FORBIDDEN.map((rule) => rule.name));
  });
});
