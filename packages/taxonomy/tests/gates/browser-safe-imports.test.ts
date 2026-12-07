import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { repoPath } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";

const TAXONOMY_SRC_DIR = repoPath("packages", "taxonomy", "src");
const BARE_SHARED_IMPORT_RE = /from\s+["']@mindkid\/shared["']/;
const NODE_BUILTIN_IMPORT_RE = /from\s+["'](?:node:[^"']+|buffer)["']/;

function collectTsFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(fullPath));
    } else if (entry.name.endsWith(".ts")) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("taxonomy: browser-safe imports", () => {
  const sourceFiles = collectTsFiles(TAXONOMY_SRC_DIR);

  it("does not import the server barrel @mindkid/shared directly", () => {
    const offending: string[] = [];
    for (const file of sourceFiles) {
      const content = readFileSync(file, "utf8");
      if (BARE_SHARED_IMPORT_RE.test(content)) {
        offending.push(relative(TAXONOMY_SRC_DIR, file));
      }
    }
    expect(offending).toEqual([]);
  });

  it("does not import Node builtins in packages/taxonomy/src", () => {
    const offending: string[] = [];
    for (const file of sourceFiles) {
      const content = readFileSync(file, "utf8");
      if (NODE_BUILTIN_IMPORT_RE.test(content)) {
        offending.push(relative(TAXONOMY_SRC_DIR, file));
      }
    }
    expect(offending).toEqual([]);
  });
});
