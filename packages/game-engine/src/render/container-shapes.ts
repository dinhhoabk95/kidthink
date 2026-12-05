import type { Slot } from "#src/layout/types";
import { designTokens } from "#src/systems/designTokens";
import { alpha } from "./color-utils.js";
import type { ContainerBox } from "./container-effects.js";
import { legibleFontPx } from "./type-scale.js";

// ── Đèn giao thông của trò chơi đèn xanh/đèn đỏ (GT-026, `BR-E026-12`) ──

export type TrafficLamp = "red" | "green";

const LAMP_ON_MS = 220;
const LIGHT_WIDTH_RATIO = 0.34;
const LIGHT_GAP_PX = 12;

export function trafficLampGlow(
  elapsedMs: number,
  reducedMotion: boolean
): number {
  if (reducedMotion) {
    return 1;
  }
  return Math.min(1, Math.max(0, elapsedMs / LAMP_ON_MS));
}

export function trafficLightBox(slot: Slot): ContainerBox {
  return {
    x: slot.x - slot.w / 2,
    y: slot.y - slot.h / 2,
    w: slot.w * LIGHT_WIDTH_RATIO,
    h: slot.h,
  };
}

export function trafficStimulusSlot(slot: Slot): Slot {
  const light = trafficLightBox(slot);
  const left = light.x + light.w + LIGHT_GAP_PX;
  const w = Math.max(1, slot.x + slot.w / 2 - left);
  const size = Math.min(w, slot.h);
  return { ...slot, x: left + w / 2, w: size, h: size };
}

function drawLamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  glow: number
): void {
  ctx.save();
  ctx.fillStyle = alpha(color, 0.18 + 0.82 * glow);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  if (glow > 0) {
    ctx.strokeStyle = alpha(color, 0.45 * glow);
    ctx.lineWidth = Math.max(2, radius * 0.25);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (1 + 0.2 * glow), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = alpha(designTokens.colors.surface[0], 0.55 * glow);
    ctx.beginPath();
    ctx.arc(
      cx - radius * 0.3,
      cy - radius * 0.3,
      radius * 0.22,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();
}

export function drawTrafficLight(
  ctx: CanvasRenderingContext2D,
  box: ContainerBox,
  lit: TrafficLamp,
  glow: number
): void {
  const radius = Math.min(box.w * 0.34, box.h * 0.22);
  const cx = box.x + box.w / 2;
  ctx.save();
  ctx.fillStyle = designTokens.colors.surface[800];
  ctx.strokeStyle = designTokens.colors.surface[950];
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, box.w * 0.3);
  ctx.fill();
  ctx.stroke();
  drawLamp(
    ctx,
    cx,
    box.y + box.h * 0.28,
    radius,
    designTokens.colors.montessori.coral,
    lit === "red" ? glow : 0
  );
  drawLamp(
    ctx,
    cx,
    box.y + box.h * 0.72,
    radius,
    designTokens.colors.montessori.emeraldBright,
    lit === "green" ? glow : 0
  );
  ctx.restore();
}

// ── Rổ rung nhẹ khi vật rơi vào (GT-003, `BR-E003-09`) ────────────────

export const BASKET_SHAKE_MS = 320;
const BASKET_SHAKE_AMPLITUDE_PX = 5;
const BASKET_SHAKE_CYCLES = 3;

export function basketShakeOffset(
  elapsedMs: number,
  reducedMotion: boolean
): number {
  if (reducedMotion || elapsedMs < 0 || elapsedMs >= BASKET_SHAKE_MS) {
    return 0;
  }
  const t = elapsedMs / BASKET_SHAKE_MS;
  return (
    BASKET_SHAKE_AMPLITUDE_PX *
    (1 - t) *
    Math.sin(Math.PI * 2 * BASKET_SHAKE_CYCLES * t)
  );
}

// ── Khay phân loại kèm thẻ kiểm tra hình (GT-004, `BR-E004-05`) ───────

export interface TrayRect {
  readonly h: number;
  readonly w: number;
  readonly x: number;
  readonly y: number;
}

export interface SortTrayGeometry {
  readonly body: TrayRect;
  readonly card: TrayRect;
  readonly front: TrayRect;
  readonly handle: TrayRect;
  readonly label: TrayRect;
}

const TRAY_FRONT_RATIO = 0.45;

export function sortTrayGeometry(slot: Slot): SortTrayGeometry {
  const w = slot.w * 0.9;
  const h = slot.h * 0.75;
  const body: TrayRect = { x: slot.x - w / 2, y: slot.y - h / 2, w, h };
  const frontH = h * TRAY_FRONT_RATIO;
  const front: TrayRect = {
    x: body.x,
    y: body.y + h - frontH,
    w,
    h: frontH,
  };
  const side = Math.max(20, frontH * 0.8);
  const pad = (frontH - side) / 2;
  const card: TrayRect = {
    x: front.x + Math.max(6, w * 0.08),
    y: front.y + pad,
    w: side,
    h: side,
  };
  const handleX = card.x + side + w * 0.1;
  const handleH = Math.max(6, frontH * 0.2);
  const handle: TrayRect = {
    x: handleX,
    y: front.y + (frontH - handleH) / 2,
    w: Math.max(12, body.x + w - Math.max(6, w * 0.08) - handleX),
    h: handleH,
  };
  const fontPx = legibleFontPx(15);
  const ribbonH = fontPx + 13;
  const label: TrayRect = {
    x: slot.x - w * 0.35,
    y: slot.y - h * 0.55,
    w: w * 0.7,
    h: ribbonH,
  };
  return { body, card, front, handle, label };
}

// Re-export giữ tương thích mọi import hiện có vào `#src/render/container-shapes`
// biome-ignore lint/performance/noBarrelFile: giữ tương thích import sau khi tách file dưới 800 dòng
export * from "./container-effects.js";
