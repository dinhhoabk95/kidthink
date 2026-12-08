import type { FallbackPaletteToken } from "@mindkid/curriculum";

export interface PaletteStyle {
  /** Lớp nền + viền cho khung chứa. */
  readonly container: string;
  /** Lớp tô + viền cho hình SVG. */
  readonly svg: string;
  /** Lớp nét (stroke) cho polyline/đường vẽ. */
  readonly stroke: string;
  /** Lớp nền đặc + viền cho ô màu (swatch). */
  readonly swatch: string;
}

export const PALETTE_CLASS_MAP: Readonly<
  Record<FallbackPaletteToken, PaletteStyle>
> = {
  "warm-sun": {
    container: "bg-retry-50 border-retry-300",
    svg: "fill-retry-200 stroke-retry-600",
    stroke: "stroke-retry-500",
    swatch: "bg-retry-400 border-retry-700",
  },
  "meadow-green": {
    container: "bg-success-50 border-success-300",
    svg: "fill-success-200 stroke-success-600",
    stroke: "stroke-success-500",
    swatch: "bg-success-400 border-success-700",
  },
  "sky-blue": {
    container: "bg-brand-50 border-brand-300",
    svg: "fill-brand-200 stroke-brand-600",
    stroke: "stroke-art-blue-500",
    swatch: "bg-art-blue-400 border-art-blue-700",
  },
  "coral-peach": {
    container: "bg-cta-50 border-cta-300",
    svg: "fill-cta-200 stroke-cta-600",
    stroke: "stroke-cta-500",
    swatch: "bg-cta-400 border-cta-700",
  },
  "lavender-soft": {
    container: "bg-brand-50 border-brand-200",
    svg: "fill-brand-100 stroke-brand-500",
    stroke: "stroke-art-purple-500",
    swatch: "bg-art-purple-400 border-art-purple-700",
  },
  "berry-rose": {
    container: "bg-cta-50 border-cta-200",
    svg: "fill-cta-100 stroke-cta-500",
    stroke: "stroke-art-pink-500",
    swatch: "bg-art-pink-400 border-art-pink-700",
  },
  "sand-cream": {
    container: "bg-surface-100 border-surface-300",
    svg: "fill-surface-200 stroke-surface-600",
    stroke: "stroke-surface-500",
    swatch: "bg-surface-300 border-surface-600",
  },
};

/** Nhãn tiếng Việt cho từng màu (dùng cho aria-label). */
export const PALETTE_LABEL_VI: Readonly<Record<FallbackPaletteToken, string>> =
  {
    "warm-sun": "vàng nắng",
    "meadow-green": "xanh lá",
    "sky-blue": "xanh dương",
    "coral-peach": "cam đào",
    "lavender-soft": "tím nhạt",
    "berry-rose": "hồng dâu",
    "sand-cream": "kem cát",
  };

/**
 * Bảng pha màu hợp màu sắc: kết quả luôn khác cả hai màu vào.
 * Cặp không có trong bảng pha ra màu trung tính "sand-cream".
 */
export const MIX_TABLE: Readonly<Record<string, FallbackPaletteToken>> = {
  "sky-blue+warm-sun": "meadow-green",
  "berry-rose+warm-sun": "coral-peach",
  "berry-rose+sky-blue": "lavender-soft",
  "coral-peach+sky-blue": "sand-cream",
};

/** Pha hai màu palette thành một màu palette (không phụ thuộc thứ tự). */
export function mixPaletteTokens(
  first: FallbackPaletteToken,
  second: FallbackPaletteToken
): FallbackPaletteToken {
  if (first === second) {
    return first;
  }
  // Pha với kem cát chỉ làm nhạt màu còn lại.
  if (first === "sand-cream") {
    return second;
  }
  if (second === "sand-cream") {
    return first;
  }
  const key = [first, second].sort().join("+");
  return MIX_TABLE[key] ?? "sand-cream";
}
