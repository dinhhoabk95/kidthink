/** Ma trận affine tối thiểu (DOMMatrix thoả cấu trúc này). */
export interface AffineMatrix {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
}

/** Phần của SVGSVGElement cần dùng; phần tử thật thoả cấu trúc này. */
export interface ScreenCtmSource {
  getScreenCTM?: () => { inverse: () => AffineMatrix } | null;
}

export interface ViewBoxPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * Đổi toạ độ màn hình (clientX/Y) sang toạ độ viewBox bằng getScreenCTM().inverse():
 * đúng với viền, tỉ lệ và preserveAspectRatio. Khi không có CTM (SSR, happy-dom)
 * thì coi client là toạ độ viewBox.
 */
export function clientToViewBox(
  svg: ScreenCtmSource | null,
  clientX: number,
  clientY: number
): ViewBoxPoint {
  const ctm =
    svg && typeof svg.getScreenCTM === "function" ? svg.getScreenCTM() : null;
  if (!ctm) {
    return { x: clientX, y: clientY };
  }
  const m = ctm.inverse();
  return {
    x: m.a * clientX + m.c * clientY + m.e,
    y: m.b * clientX + m.d * clientY + m.f,
  };
}
