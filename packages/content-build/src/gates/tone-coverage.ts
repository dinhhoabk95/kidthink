/**
 * Cổng độ phủ thanh điệu (`input-voice-pronunciation`, "Thanh điệu tiếng Việt").
 *
 * Strand `C5.TON` thuộc `language.phonological-awareness` phải có ít nhất một kỹ năng
 * cho mỗi trong sáu thanh điệu. Thanh của một item đọc từ `glyph` (âm tiết hoặc chữ
 * mang dấu) qua dấu kết hợp Unicode, không đoán từ `label`.
 */

import type { SkillDataset } from "@mindkid/shared";
import { STRANDS_CATALOG } from "@mindkid/shared";
import type { GateIssue } from "#src/types";

export const VIETNAMESE_TONES = [
  "ngang",
  "huyen",
  "sac",
  "hoi",
  "nga",
  "nang",
] as const;

export type VietnameseTone = (typeof VIETNAMESE_TONES)[number];

export const TONE_STRAND_CODE = "C5.TON";
export const TONE_TAXONOMY_KEY = "language.phonological-awareness";

const COMBINING_TONE_MARKS: Readonly<Record<string, VietnameseTone>> = {
  "̀": "huyen",
  "́": "sac",
  "̉": "hoi",
  "̃": "nga",
  "̣": "nang",
};

const LETTER = /\p{L}/u;

/** Thanh của một âm tiết; `null` nếu không có chữ cái nào. Âm tiết không dấu thanh là `ngang`. */
export function toneOfSyllable(syllable: string): VietnameseTone | null {
  if (!LETTER.test(syllable)) {
    return null;
  }
  for (const char of syllable.normalize("NFD")) {
    const tone = COMBINING_TONE_MARKS[char];
    if (tone) {
      return tone;
    }
  }
  return "ngang";
}

export interface ToneCoverageReport {
  readonly covered: readonly VietnameseTone[];
  readonly missing: readonly VietnameseTone[];
  readonly skillsByTone: Readonly<Record<VietnameseTone, readonly string[]>>;
  readonly issues: readonly GateIssue[];
}

function isToneStrandDataset(skillCode: string): boolean {
  return skillCode.startsWith(`${TONE_STRAND_CODE}.`);
}

export function toneStrandIsPhonological(): boolean {
  return STRANDS_CATALOG.some(
    (strand) =>
      strand.code === TONE_STRAND_CODE &&
      strand.taxonomy_key === TONE_TAXONOMY_KEY
  );
}

export function checkToneCoverage(
  datasets: Readonly<Record<string, SkillDataset>>
): ToneCoverageReport {
  const skillsByTone: Record<VietnameseTone, string[]> = {
    ngang: [],
    huyen: [],
    sac: [],
    hoi: [],
    nga: [],
    nang: [],
  };
  for (const dataset of Object.values(datasets)) {
    if (!isToneStrandDataset(dataset.skill_code)) {
      continue;
    }
    for (const item of dataset.items) {
      const tone = item.glyph ? toneOfSyllable(item.glyph) : null;
      if (tone && !skillsByTone[tone].includes(dataset.skill_code)) {
        skillsByTone[tone].push(dataset.skill_code);
      }
    }
  }
  const covered = VIETNAMESE_TONES.filter(
    (tone) => skillsByTone[tone].length > 0
  );
  const missing = VIETNAMESE_TONES.filter(
    (tone) => skillsByTone[tone].length === 0
  );
  const issues: GateIssue[] = missing.map((tone) => ({
    code: "TONE_NOT_COVERED",
    message: `Strand ${TONE_STRAND_CODE} (${TONE_TAXONOMY_KEY}) thiếu thanh "${tone}": chưa có kỹ năng nào dạy thanh này.`,
  }));
  if (!toneStrandIsPhonological()) {
    issues.push({
      code: "TONE_STRAND_MISPLACED",
      message: `Strand ${TONE_STRAND_CODE} không còn thuộc ${TONE_TAXONOMY_KEY}.`,
    });
  }
  return { covered, missing, skillsByTone, issues };
}
