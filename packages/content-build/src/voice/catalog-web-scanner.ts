import fs from "node:fs";
import path from "node:path";
import { repoPath } from "@mindkid/config/paths";
import {
  GT001_STORY_LINE,
  GT001_THEME_STORIES,
  GT002_ALL_STORY_LINES,
  GT002_DEFAULT_STORY_LINE,
  GT002_THEME_STORIES,
} from "@mindkid/game-engine";
import { ENGINE_STORY_LINES } from "@mindkid/game-engine/story-lines";
import {
  COMPETENCY_CATALOG,
  CONTENT_THEMES,
  MASCOT_GEAR_CATALOG,
  TOYBOX_TOOLS,
} from "@mindkid/shared";
import { collectSeedSpokenLabels } from "#src/voice/seed-spoken-labels";
import type { VoiceCategory } from "#src/voice/types";

export interface VoiceCatalogSink {
  add(rawText: string, category: VoiceCategory, sourceRef: string): void;
}

const HAS_LETTER_RE = /[a-zA-Zà-ỹÀ-Ỹ]/;
const DIRECT_SPEAK_CALL_RE =
  /(?:speakVi|speakPrompt|\.speak)\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
const LABEL_VI_PROP_RE =
  /\b(?:labelVi|spoken_intro_vi|spoken_vi)\s*:\s*(["'])((?:\\.|(?!\1)[^\\])*)\1/g;
const ARRAY_BLOCK_RE =
  /\b(?:GREETINGS|COUNT_WORDS_VI)\b[^=]*=\s*\[([\s\S]*?)\]/g;
const QUOTED_LITERAL_RE = /(["'])((?:\\.|(?!\1)[^\\])+)\1/g;
const FALLBACK_GREETING_RE =
  /greeting_vi\s*\?\?\s*(["'])((?:\\.|(?!\1)[^\\])+)\1/g;
const BUBBLE_ASSIGN_RE =
  /customBubble\.value\s*=\s*(["'])((?:\\.|(?!\1)[^\\])+)\1/g;

function listSourceFilesRecursively(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) {
    return [];
  }
  const results: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...listSourceFilesRecursively(full));
    } else if (entry.name.endsWith(".vue") || entry.name.endsWith(".ts")) {
      results.push(full);
    }
  }
  return results.sort();
}

function isPlausibleSpokenVietnameseLiteral(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 260) {
    return false;
  }
  if (
    trimmed.includes("${") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("i-lucide-")
  ) {
    return false;
  }
  return HAS_LETTER_RE.test(trimmed);
}

function collectSharedKidUiConstants(collector: VoiceCatalogSink): void {
  for (const gear of MASCOT_GEAR_CATALOG) {
    collector.add(gear.spoken_vi, "kid_ui", `mascot_gear:${gear.code}`);
  }
  for (const tool of TOYBOX_TOOLS) {
    collector.add(tool.spoken_intro_vi, "kid_ui", `toybox:${tool.slug}`);
  }
  for (const comp of COMPETENCY_CATALOG) {
    collector.add(
      `${comp.name}. ${comp.short}`,
      "kid_ui",
      `island:${comp.code}`
    );
  }
  for (const theme of CONTENT_THEMES) {
    collector.add(`Chủ đề ${theme.label_vi}`, "kid_ui", `theme:${theme.code}`);
  }
  for (const seed of collectSeedSpokenLabels()) {
    collector.add(seed.label, "kid_ui", `spoken_label:${seed.source}`);
  }
  collector.add(GT001_STORY_LINE, "kid_ui", "gt001:story:default");
  for (const [themeCode, storyText] of Object.entries(GT001_THEME_STORIES)) {
    collector.add(storyText, "kid_ui", `gt001:story:${themeCode}`);
  }
  collector.add(GT002_DEFAULT_STORY_LINE, "kid_ui", "gt002:story:default");
  for (const [themeCode, storyText] of Object.entries(GT002_THEME_STORIES)) {
    collector.add(storyText, "kid_ui", `gt002:story:${themeCode}`);
  }
  for (const [idx, storyText] of GT002_ALL_STORY_LINES.entries()) {
    collector.add(storyText, "kid_ui", `gt002:story_line:${idx + 1}`);
  }
  for (const [idx, storyText] of ENGINE_STORY_LINES.entries()) {
    collector.add(storyText, "kid_ui", `engine:story_line:${idx + 1}`);
  }
}

function scanSingleWebSourceFile(
  collector: VoiceCatalogSink,
  filePath: string,
  relRef: string
): void {
  const source = fs.readFileSync(filePath, "utf8");
  const patterns = [
    DIRECT_SPEAK_CALL_RE,
    LABEL_VI_PROP_RE,
    FALLBACK_GREETING_RE,
    BUBBLE_ASSIGN_RE,
  ];

  for (const regex of patterns) {
    for (const match of source.matchAll(regex)) {
      const text = match[2] ?? "";
      if (isPlausibleSpokenVietnameseLiteral(text)) {
        collector.add(text, "kid_ui", `web:${relRef}`);
      }
    }
  }

  for (const blockMatch of source.matchAll(ARRAY_BLOCK_RE)) {
    const body = blockMatch[1] ?? "";
    for (const itemMatch of body.matchAll(QUOTED_LITERAL_RE)) {
      const text = itemMatch[2] ?? "";
      if (isPlausibleSpokenVietnameseLiteral(text)) {
        collector.add(text, "kid_ui", `web:${relRef}:array`);
      }
    }
  }
}

export function extractKidUiFromWebFiles(collector: VoiceCatalogSink): void {
  collectSharedKidUiConstants(collector);

  const webAppRoot = repoPath("apps/web/app");
  const scanDirs = [
    repoPath("apps/web/app/components/kid"),
    repoPath("apps/web/app/pages/play"),
    repoPath("apps/web/app/composables/play"),
  ];

  for (const dir of scanDirs) {
    for (const filePath of listSourceFilesRecursively(dir)) {
      scanSingleWebSourceFile(
        collector,
        filePath,
        path.relative(webAppRoot, filePath)
      );
    }
  }
}
