import { designTokens } from "#src/systems/designTokens";
import { alpha } from "./color-utils.js";

export interface FlashcardComparisonCue {
  readonly kind: "length" | "height" | "size" | "weight" | "capacity";
  readonly glyphScale: number;
  readonly barRatio: number;
}

const VI_LONG_RE =
  /(?:^|\s)(rất dài|dài nhất|dài hơn|dài|rộng nhất|rộng hơn|rộng|xa nhất|xa hơn|xa)(?:$|\s)/i;
const VI_SHORT_RE =
  /(?:^|\s)(rất ngắn|ngắn nhất|ngắn hơn|ngắn|hẹp nhất|hẹp hơn|hẹp|gần nhất|gần hơn|gần)(?:$|\s)/i;
const VI_TALL_RE = /(?:^|\s)(rất cao|cao nhất|cao hơn|cao)(?:$|\s)/i;
const VI_LOW_RE = /(?:^|\s)(rất thấp|thấp nhất|thấp hơn|thấp|lùn)(?:$|\s)/i;
const VI_BIG_RE =
  /(?:^|\s)(rất to|to lớn|khổng lồ|to nhất|to hơn|lớn nhất|lớn hơn|to|lớn|dày nhất|dày hơn|dày)(?:$|\s)/i;
const VI_SMALL_RE =
  /(?:^|\s)(nhỏ xíu|rất nhỏ|bé xíu|tí hon|nhỏ nhất|nhỏ hơn|bé nhất|bé hơn|nhỏ|bé|mỏng nhất|mỏng hơn|mỏng)(?:$|\s)/i;
const VI_HEAVY_RE = /(?:^|\s)(rất nặng|nặng nhất|nặng hơn|nặng)(?:$|\s)/i;
const VI_LIGHT_RE = /(?:^|\s)(rất nhẹ|nhẹ nhất|nhẹ hơn|nhẹ)(?:$|\s)/i;
const VI_FULL_RE =
  /(?:^|\s)(đầy tràn|rất đầy|đầy nước|đầy|nhiều nước)(?:$|\s)/i;
const VI_EMPTY_RE = /(?:^|\s)(vơi|cạn|rỗng|ít nước|trống)(?:$|\s)/i;

function ratioFromValue(val: number | undefined, fallback: number): number {
  if (val === undefined || !Number.isFinite(val)) {
    return fallback;
  }
  const clamped = Math.max(1, Math.min(5, val));
  return 0.24 + ((clamped - 1) / 4) * 0.62;
}

function scaleFromRatio(ratio: number): number {
  return 0.68 + ratio * 0.56;
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: clear multi-attribute comparison detector
export function resolveFlashcardComparisonCue(asset: {
  asset_id: string;
  label: string;
  value?: number;
  contrast_group?: string;
}): FlashcardComparisonCue | null {
  const group = (asset.contrast_group ?? "").toLowerCase();
  const text = `${asset.label} ${asset.asset_id.replaceAll("_", " ")}`;

  if (group === "length" || VI_LONG_RE.test(text) || VI_SHORT_RE.test(text)) {
    const fallback = VI_SHORT_RE.test(text) ? 0.28 : 0.82;
    const barRatio = ratioFromValue(asset.value, fallback);
    return {
      kind: "length",
      glyphScale: scaleFromRatio(barRatio),
      barRatio,
    };
  }
  if (group === "height" || VI_TALL_RE.test(text) || VI_LOW_RE.test(text)) {
    const fallback = VI_LOW_RE.test(text) ? 0.3 : 0.82;
    const barRatio = ratioFromValue(asset.value, fallback);
    return {
      kind: "height",
      glyphScale: scaleFromRatio(barRatio),
      barRatio,
    };
  }
  if (group === "capacity" || VI_FULL_RE.test(text) || VI_EMPTY_RE.test(text)) {
    const fallback = VI_EMPTY_RE.test(text) ? 0.24 : 0.84;
    const barRatio = ratioFromValue(asset.value, fallback);
    return {
      kind: "capacity",
      glyphScale: 0.86 + barRatio * 0.26,
      barRatio,
    };
  }
  if (group === "weight" || VI_HEAVY_RE.test(text) || VI_LIGHT_RE.test(text)) {
    const fallback = VI_LIGHT_RE.test(text) ? 0.28 : 0.82;
    const barRatio = ratioFromValue(asset.value, fallback);
    return {
      kind: "weight",
      glyphScale: scaleFromRatio(barRatio),
      barRatio,
    };
  }
  if (group === "size" || VI_BIG_RE.test(text) || VI_SMALL_RE.test(text)) {
    const fallback = VI_SMALL_RE.test(text) ? 0.28 : 0.84;
    const barRatio = ratioFromValue(asset.value, fallback);
    return {
      kind: "size",
      glyphScale: scaleFromRatio(barRatio),
      barRatio,
    };
  }
  return null;
}

export function drawFlashcardComparisonCue(
  ctx: CanvasRenderingContext2D,
  cue: FlashcardComparisonCue,
  cardW: number,
  x: number,
  y: number
): void {
  ctx.save();
  if (cue.kind === "length" || cue.kind === "weight") {
    const maxBarW = Math.min(cardW * 0.74, 230);
    const barH = cue.kind === "weight" ? 16 : 14;
    const barY = y + 32;
    const trackLeft = x - maxBarW / 2;
    const fillW = Math.max(24, Math.round(maxBarW * cue.barRatio));

    ctx.fillStyle = designTokens.colors.surface[100];
    ctx.strokeStyle = designTokens.colors.surface[300];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(trackLeft, barY, maxBarW, barH, barH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle =
      cue.kind === "weight"
        ? designTokens.colors.brand[500]
        : designTokens.colors.cta[500];
    ctx.beginPath();
    ctx.roundRect(trackLeft, barY, fillW, barH, barH / 2);
    ctx.fill();
  } else if (cue.kind === "height" || cue.kind === "capacity") {
    const rodW = 16;
    const maxRodH = 110;
    const rodX = x + Math.min(cardW * 0.3, 96);
    const rodBottom = y + 40;
    const rodTop = rodBottom - maxRodH;
    const fillH = Math.max(20, Math.round(maxRodH * cue.barRatio));

    ctx.fillStyle = designTokens.colors.surface[100];
    ctx.strokeStyle = designTokens.colors.surface[300];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rodX, rodTop, rodW, maxRodH, rodW / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle =
      cue.kind === "capacity"
        ? designTokens.colors.brand[400]
        : designTokens.colors.semantic.success[500];
    ctx.beginPath();
    ctx.roundRect(rodX, rodBottom - fillH, rodW, fillH, rodW / 2);
    ctx.fill();
  } else if (cue.kind === "size") {
    const ringRadius = Math.round(26 + 38 * cue.barRatio);
    ctx.fillStyle = alpha(designTokens.colors.montessori.amberLight, 0.45);
    ctx.strokeStyle = designTokens.colors.montessori.amber;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y - 28, ringRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
