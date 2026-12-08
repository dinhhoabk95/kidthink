import { FALLBACK_PALETTE_TOKENS } from "@mindkid/curriculum";
import { describe, expect, it } from "vitest";
import {
  MIX_TABLE,
  mixPaletteTokens,
  PALETTE_CLASS_MAP,
  PALETTE_LABEL_VI,
} from "~/utils/curriculum-palette";

describe("curriculum-palette", () => {
  it("mỗi màu có swatch và stroke khác nhau (không trùng màu hiển thị)", () => {
    const swatches = FALLBACK_PALETTE_TOKENS.map(
      (token) => PALETTE_CLASS_MAP[token].swatch
    );
    const strokes = FALLBACK_PALETTE_TOKENS.map(
      (token) => PALETTE_CLASS_MAP[token].stroke
    );
    expect(new Set(swatches).size).toBe(swatches.length);
    expect(new Set(strokes).size).toBe(strokes.length);
  });

  it("mọi màu có nhãn tiếng Việt, không lộ slug tiếng Anh", () => {
    for (const token of FALLBACK_PALETTE_TOKENS) {
      expect(PALETTE_LABEL_VI[token]).toBeTruthy();
      expect(PALETTE_LABEL_VI[token]).not.toContain("-");
    }
  });

  it("kết quả pha của mọi cặp trong bảng khác cả hai màu vào", () => {
    for (const [pair, result] of Object.entries(MIX_TABLE)) {
      const [first, second] = pair.split("+");
      expect(result).not.toBe(first);
      expect(result).not.toBe(second);
    }
  });

  it("mọi cặp màu (không tính kem cát) pha ra màu khác hai màu vào, không phụ thuộc thứ tự", () => {
    const tokens = FALLBACK_PALETTE_TOKENS.filter((t) => t !== "sand-cream");
    for (const a of tokens) {
      for (const b of tokens) {
        if (a === b) {
          continue;
        }
        const mixed = mixPaletteTokens(a, b);
        expect(mixed).not.toBe(a);
        expect(mixed).not.toBe(b);
        expect(mixPaletteTokens(b, a)).toBe(mixed);
      }
    }
  });
});
