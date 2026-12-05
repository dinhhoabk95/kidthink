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

/** Thứ luật chơi thuần không được đụng: engine cũ, render, DOM, Canvas, đồng hồ hệ thống. */
const FORBIDDEN: readonly {
  readonly name: string;
  readonly pattern: RegExp;
}[] = [
  { name: "import game-engine", pattern: /from\s+["']@mindkid\/game-engine/ },
  {
    name: "import #src/render|templates",
    pattern: /from\s+["']#src\/(render|templates)/,
  },
  { name: "window", pattern: /\bwindow\b(?!\s+in\s)/ },
  { name: "document", pattern: /\bdocument\./ },
  { name: "Canvas", pattern: /CanvasRenderingContext2D|HTMLCanvasElement/ },
  { name: "Date.now", pattern: /\bDate\.now\s*\(/ },
  { name: "performance.now", pattern: /\bperformance\.now\s*\(/ },
  { name: "requestAnimationFrame", pattern: /\brequestAnimationFrame\b/ },
  { name: "Web Audio", pattern: /\b(Offline)?AudioContext\b/ },
  { name: "Math.random", pattern: /\bMath\.random\s*\(/ },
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

describe("play-rules thuần (engine-kernel 3.1)", () => {
  it("nguồn thật không import engine/render/templates, không đụng DOM/Canvas/đồng hồ hệ thống", () => {
    const files = listTs(SRC_DIR);
    expect(files.length).toBeGreaterThan(20);
    const offenders = files
      .map((file) => ({
        file,
        found: findViolations(readFileSync(file, "utf8")),
      }))
      .filter((r) => r.found.length > 0);
    expect(offenders).toEqual([]);
  });

  it("ca âm: mẫu vi phạm làm cổng đỏ", () => {
    const found = findViolations(readFileSync(FIXTURE, "utf8"));
    expect(found).toEqual(
      expect.arrayContaining([
        "import game-engine",
        "import #src/render|templates",
        "window",
        "Date.now",
        "Web Audio",
        "Math.random",
      ])
    );
  });
});
