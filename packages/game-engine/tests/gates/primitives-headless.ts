import fs from "node:fs";
import path from "node:path";

export interface HeadlessViolation {
  readonly file: string;
  readonly token: string;
}

const FORBIDDEN: readonly { token: string; pattern: RegExp }[] = [
  { token: "Date.now", pattern: /\bDate\.now\b/ },
  { token: "performance.now", pattern: /\bperformance\.now\b/ },
  { token: "Math.random", pattern: /\bMath\.random\b/ },
  { token: "window", pattern: /\bwindow\b/ },
  { token: "document", pattern: /\bdocument\./ },
  {
    token: "Canvas",
    pattern: /\b(?:CanvasRenderingContext2D|HTMLCanvasElement)\b/,
  },
];

const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//g;
const LINE_COMMENT = /\/\/.*$/gm;

/** Bỏ chú thích (văn xuôi tiếng Việt có thể nhắc tên API) trước khi quét. */
function stripComments(source: string): string {
  return source.replace(BLOCK_COMMENT, "").replace(LINE_COMMENT, "");
}

export function findHeadlessViolations(
  file: string,
  source: string
): HeadlessViolation[] {
  const code = stripComments(source);
  return FORBIDDEN.filter(({ pattern }) => pattern.test(code)).map(
    ({ token }) => ({ file, token })
  );
}

export function listSourceFiles(dir: string): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        return listSourceFiles(full);
      }
      return full.endsWith(".ts") ? [full] : [];
    })
    .sort();
}
