import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "@mindkid/config/paths";
import { toSpokenVietnameseScript } from "@mindkid/shared/voice-path";
import { z } from "zod";

/**
 * Cổng `BR-PNR-05` — mọi `audio_path` tĩnh trong nội dung phải trỏ tới mp3
 * có thật trong `apps/web/public`, và `voice-catalog.json` không chứa câu dài
 * quá 18 từ hay lỗi đọc dải số `"giữa ... trừ ..."`.
 */
export const PUBLIC_DIR = join(REPO_ROOT, "apps/web/public");
export const CONTENT_SRC_DIR = join(REPO_ROOT, "packages/content/src");
export const VOICE_CATALOG_PATH = join(
  REPO_ROOT,
  "packages/content-build/src/voice/voice-catalog.json"
);

const AUDIO_PATH_RE = /audio_path:\s*"([^"]+)"/g;
const RANGE_SUBTRACTION_BUG_RE = /giữa\s+[^.]*\s+trừ\s+/iu;
const WHITESPACE_RE = /\s+/;
const MAX_CATALOG_WORDS = 18;

const VoiceCatalogDiskSchema = z.object({
  items: z.record(z.string(), z.string()),
});

export interface VoiceCoverageViolation {
  readonly kind: "audio_path" | "catalog_too_long" | "spoken_range_bug";
  readonly subject: string;
  readonly expectedPath: string | null;
}

function publicFileExists(urlPath: string): boolean {
  return existsSync(join(PUBLIC_DIR, urlPath));
}

function listTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listTsFiles(full));
    } else if (entry.name.endsWith(".ts")) {
      out.push(full);
    }
  }
  return out.sort();
}

export function findDeadAudioPaths(dir: string): VoiceCoverageViolation[] {
  const out: VoiceCoverageViolation[] = [];
  for (const file of listTsFiles(dir)) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(AUDIO_PATH_RE)) {
      const audioPath = match[1] ?? "";
      if (!publicFileExists(audioPath)) {
        out.push({
          kind: "audio_path",
          subject: `${file}: ${audioPath}`,
          expectedPath: audioPath,
        });
      }
    }
  }
  return out;
}

export function findCatalogHygieneViolations(
  catalogPath: string
): VoiceCoverageViolation[] {
  const parsed = VoiceCatalogDiskSchema.parse(
    JSON.parse(readFileSync(catalogPath, "utf8"))
  );
  const out: VoiceCoverageViolation[] = [];
  for (const [hash, packed] of Object.entries(parsed.items)) {
    const rawText = packed.split("\t").slice(2).join("\t").trim();
    const wordCount = rawText
      .split(WHITESPACE_RE)
      .filter((w) => w.length > 0).length;
    if (wordCount > MAX_CATALOG_WORDS) {
      out.push({
        kind: "catalog_too_long",
        subject: `${hash} (${wordCount} words): ${rawText}`,
        expectedPath: null,
      });
    }
    const spoken = toSpokenVietnameseScript(rawText);
    if (RANGE_SUBTRACTION_BUG_RE.test(spoken)) {
      out.push({
        kind: "spoken_range_bug",
        subject: `${hash}: ${rawText} -> ${spoken}`,
        expectedPath: null,
      });
    }
  }
  return out;
}
