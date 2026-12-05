import type { SkillDataset } from "@mindkid/shared";

function toneDataset(
  skillCode: string,
  glyphs: readonly string[]
): SkillDataset {
  return {
    skill_code: skillCode,
    concept_label: "fixture thanh điệu",
    surface: "game",
    items: glyphs.map((glyph, index) => ({
      id: `fixture_${index}`,
      label: `tiếng ${glyph}`,
      glyph,
    })),
    ladder: [],
    phrasing: { prompt_template: "Nghe và chọn tiếng đúng." },
  };
}

/** Thiếu hoàn toàn thanh nặng và thanh ngã. */
export const MISSING_NANG_NGA_FIXTURE: Readonly<Record<string, SkillDataset>> =
  {
    "C5.TON.01": toneDataset("C5.TON.01", ["ba", "bà", "bá", "bả"]),
  };

/** Đủ sáu thanh. */
export const FULL_SIX_TONES_FIXTURE: Readonly<Record<string, SkillDataset>> = {
  "C5.TON.01": toneDataset("C5.TON.01", ["ba", "bà", "bá"]),
  "C5.TON.02": toneDataset("C5.TON.02", ["bả", "bã", "bạ"]),
};

/** Thanh nằm ngoài strand C5.TON thì không được tính. */
export const TONE_OUTSIDE_STRAND_FIXTURE: Readonly<
  Record<string, SkillDataset>
> = {
  "C5.PHO.01": toneDataset("C5.PHO.01", ["ba", "bà", "bá", "bả", "bã", "bạ"]),
};
