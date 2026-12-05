import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { repoPath } from "@mindkid/config/paths";
import type { CoverageEntry, LessonSource } from "#src/index";

/** Đọc mọi file `.json` dưới một thư mục (đệ quy); thư mục không tồn tại coi như rỗng. */
export function readJsonFiles(dir: string): LessonSource[] {
  if (!existsSync(dir)) {
    return [];
  }
  const out: LessonSource[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...readJsonFiles(full));
    } else if (entry.name.endsWith(".json")) {
      out.push({
        source: full,
        raw: JSON.parse(readFileSync(full, "utf8")) as object,
      });
    }
  }
  return out.sort((a, b) => a.source.localeCompare(b.source));
}

/** Thư mục lesson thật theo hợp đồng mới: `packages/content/src/lessons/<kind>/*.json`. */
export const REAL_LESSONS_DIR = repoPath(
  "packages",
  "content",
  "src",
  "lessons"
);

/** Fixture lesson dùng chung với test hợp đồng ở `packages/shared`. */
export const LESSON_FIXTURES_DIR = repoPath(
  "packages",
  "shared",
  "tests",
  "fixtures",
  "lessons"
);

const LEGACY_IDENTITY =
  /IDENTITY: SkillIdentity = \{\s*code: "([^"]+)",\s*taxonomy_key:\s*"([^"]+)",[\s\S]*?age_min: (\d+),\s*age_max: (\d+)/;

export interface LegacySkillIdentity {
  readonly code: string;
  readonly key: string;
  readonly ageMin: number;
  readonly ageMax: number;
}

/** Quét nguồn thật: mọi skill legacy trong `packages/content/src/skills` (mã cũ, khóa mới, tuổi). */
export function readLegacySkillIdentities(): LegacySkillIdentity[] {
  const root = repoPath("packages", "content", "src", "skills");
  const out: LegacySkillIdentity[] = [];
  for (const comp of readdirSync(root, { withFileTypes: true })) {
    if (!comp.isDirectory()) {
      continue;
    }
    for (const strand of readdirSync(join(root, comp.name), {
      withFileTypes: true,
    })) {
      if (!strand.isDirectory()) {
        continue;
      }
      for (const file of readdirSync(join(root, comp.name, strand.name))) {
        if (!file.endsWith(".ts")) {
          continue;
        }
        const text = readFileSync(
          join(root, comp.name, strand.name, file),
          "utf8"
        );
        const m = LEGACY_IDENTITY.exec(text);
        if (m?.[1] && m[2] && m[3] && m[4]) {
          out.push({
            code: m[1],
            key: m[2],
            ageMin: Number(m[3]),
            ageMax: Number(m[4]),
          });
        }
      }
    }
  }
  return out;
}

/** Skill legacy dưới dạng đơn vị đóng góp độ phủ. */
export function readLegacySkillCoverage(): CoverageEntry[] {
  return readLegacySkillIdentities().map((i) => ({
    key: i.key,
    ageMin: i.ageMin,
    ageMax: i.ageMax,
  }));
}
