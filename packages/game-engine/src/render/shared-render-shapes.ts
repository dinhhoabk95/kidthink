import type { Slot } from "#src/layout/types";
import { designTokens } from "#src/systems/designTokens";
import type { RenderSystem } from "#src/systems/render-system";
import {
  getCachedGradient,
  getContextGeneration,
  PRIMITIVE_GRADIENTS,
  setCachedGradient,
} from "./cache.js";
import { alpha } from "./color-utils.js";
import type { RenderAsset, SceneBox } from "./types.js";

/**
 * Bàn chơi riêng của từng engine — mê cung, cân, đồng hồ, khối lập phương,
 * trục đối xứng, đường đồ.
 *
 * Mỗi hàm nhận một **hộp** (`SceneBox`) đo từ khung logic hoặc từ slot của
 * layout, rồi tự chia ô bên trong. Không hàm nào đọc `960`/`540` trực tiếp:
 * kích thước luôn đi vào qua tham số, nên đổi khung logic là bố cục theo cùng.
 */

export const BOARD_LINE_PX = 3;
export const WALL_LINE_PX = 6;

/** Hộp con canh giữa trong một hộp cha, chừa lề theo tỉ lệ. */
export function insetBox(box: SceneBox, ratio: number): SceneBox {
  const dx = box.w * ratio;
  const dy = box.h * ratio;
  return { x: box.x + dx, y: box.y + dy, w: box.w - dx * 2, h: box.h - dy * 2 };
}

/** Hộp vuông lớn nhất nằm gọn trong hộp cha, canh giữa. */
export function squareBox(box: SceneBox): SceneBox {
  const side = Math.min(box.w, box.h);
  return {
    x: box.x + (box.w - side) / 2,
    y: box.y + (box.h - side) / 2,
    w: side,
    h: side,
  };
}

/** Hộp bao quanh một nhóm slot — dùng khi engine vẽ bàn chơi lên vùng slot. */
export function boxFromSlots(slots: readonly Slot[]): SceneBox | null {
  if (slots.length === 0) {
    return null;
  }
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const s of slots) {
    minX = Math.min(minX, s.x - s.w / 2);
    minY = Math.min(minY, s.y - s.h / 2);
    maxX = Math.max(maxX, s.x + s.w / 2);
    maxY = Math.max(maxY, s.y + s.h / 2);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

// ── Mê cung (GT-013) ────────────────────────────────────────────────

/**
 * Toạ độ trong `content_pack` là **dữ liệu**, không phải hằng số trong mã:
 * hợp đồng khai `x`/`y` trong khoảng khung logic. Hàm này ánh xạ chúng vào một
 * hộp con để cảnh chia đôi (GT-025) hay thu nhỏ vẫn giữ đúng bố cục tương đối.
 */
export interface PositionedObject {
  readonly id: string;
  readonly asset?: RenderAsset | null;
  readonly x?: number;
  readonly y?: number;
}

const SCENE_ITEM_PX = 72;

export function slotAtPoint(x: number, y: number, size = SCENE_ITEM_PX): Slot {
  return {
    index: 0,
    x,
    y,
    w: size,
    h: size,
    hitW: size,
    hitH: size,
    page: 0,
    role: "target",
  };
}

/** Ô mà một vật cảnh được vẽ vào: theo toạ độ content trong `box`, không có thì `fallback`. */
export function sceneObjectSlot(
  rs: RenderSystem,
  box: SceneBox,
  obj: PositionedObject,
  fallback: Slot | undefined
): Slot | undefined {
  return obj.x === undefined || obj.y === undefined
    ? fallback
    : slotAtPoint(
        box.x + (obj.x / rs.LOGIC_WIDTH) * box.w,
        box.y + (obj.y / rs.LOGIC_HEIGHT) * box.h
      );
}

// ── Đĩa gỗ tròn & Đĩa đậy nắp Cloche (GT-002, GT-012) ────────────────
export function drawWoodenPlate(
  ctx: CanvasRenderingContext2D,
  slot: Slot,
  isSelected = false
): void {
  const r = Math.min(slot.w, slot.h) / 2;
  const cx = slot.x;
  const cy = slot.y;

  ctx.save();
  // 1. Ambient drop shadow
  ctx.save();
  ctx.shadowColor = isSelected
    ? alpha(designTokens.colors.montessori.amber, 0.45)
    : alpha(designTokens.colors.montessori.woodBorder, 0.22);
  ctx.shadowBlur = isSelected ? 18 : 10;
  ctx.shadowOffsetY = isSelected ? 8 : 4;
  ctx.fillStyle = isSelected
    ? designTokens.colors.montessori.amber
    : designTokens.colors.montessori.woodBorder;
  ctx.beginPath();
  ctx.arc(cx, cy + (isSelected ? -4 : 0), r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. 3D Bottom Wood Slab
  ctx.save();
  ctx.translate(0, 5);
  ctx.fillStyle = designTokens.colors.montessori.woodBorder;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Plate Rim (Warm Oak Wood)
  const gen = getContextGeneration(ctx);
  let plateGrad = getCachedGradient(
    ctx,
    gen,
    PRIMITIVE_GRADIENTS.PLATE_RIM,
    slot.index
  );
  if (!plateGrad) {
    plateGrad = ctx.createRadialGradient(
      cx - r * 0.3,
      cy - r * 0.3,
      r * 0.1,
      cx,
      cy,
      r
    );
    plateGrad.addColorStop(0, designTokens.colors.montessori.plateLight);
    plateGrad.addColorStop(0.7, designTokens.colors.montessori.plateMid);
    plateGrad.addColorStop(1, designTokens.colors.montessori.plateEdge);
    setCachedGradient(
      ctx,
      gen,
      PRIMITIVE_GRADIENTS.PLATE_RIM,
      slot.index,
      plateGrad
    );
  }
  ctx.fillStyle = plateGrad;
  ctx.strokeStyle = isSelected
    ? designTokens.colors.montessori.amber
    : designTokens.colors.montessori.woodBevel;
  ctx.lineWidth = isSelected ? 4 : 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 4. Inner Indented Recess
  const innerR = r * 0.75;
  let innerGrad = getCachedGradient(
    ctx,
    gen,
    PRIMITIVE_GRADIENTS.PLATE_INNER,
    slot.index
  );
  if (!innerGrad) {
    innerGrad = ctx.createRadialGradient(cx, cy, innerR * 0.2, cx, cy, innerR);
    innerGrad.addColorStop(0, designTokens.colors.montessori.plateInner);
    innerGrad.addColorStop(1, designTokens.colors.montessori.plateInnerEdge);
    setCachedGradient(
      ctx,
      gen,
      PRIMITIVE_GRADIENTS.PLATE_INNER,
      slot.index,
      innerGrad
    );
  }
  ctx.fillStyle = innerGrad;
  ctx.strokeStyle = alpha(designTokens.colors.montessori.woodBorder, 0.35);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 5. Specular highlight curve
  ctx.strokeStyle = alpha(designTokens.colors.surface[0], 0.85);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.88, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  ctx.restore();
}

// ── Khay thả hình học Montessori (GT-008) ────────────────────────────
export function drawShapeTray(
  ctx: CanvasRenderingContext2D,
  box: SceneBox
): void {
  const padX = 22;
  const padY = 16;
  const trayX = box.x - padX;
  const trayY = box.y - padY;
  const trayW = box.w + padX * 2;
  const trayH = box.h + padY * 2;
  const radius = 24;

  ctx.save();
  // 1. Ambient drop shadow
  ctx.save();
  ctx.shadowColor = alpha(designTokens.colors.montessori.woodBorder, 0.16);
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = designTokens.colors.surface[100];
  ctx.beginPath();
  ctx.roundRect(trayX, trayY, trayW, trayH, radius);
  ctx.fill();
  ctx.restore();

  // 2. 3D Bottom Wood Rim
  ctx.save();
  ctx.translate(0, 4);
  ctx.fillStyle = designTokens.colors.montessori.woodBorder;
  ctx.beginPath();
  ctx.roundRect(trayX, trayY, trayW, trayH, radius);
  ctx.fill();
  ctx.restore();

  // 3. Main Tray Inset Body
  ctx.fillStyle = designTokens.colors.surface[50];
  ctx.strokeStyle = designTokens.colors.montessori.woodBevel;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(trayX, trayY, trayW, trayH, radius);
  ctx.fill();
  ctx.stroke();

  // 4. Subtle Top Highlight
  ctx.strokeStyle = alpha(designTokens.colors.surface[0], 0.85);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(trayX + radius, trayY + 4);
  ctx.lineTo(trayX + trayW - radius, trayY + 4);
  ctx.stroke();

  ctx.restore();
}

// ── Đoàn tàu & Đường ray gỗ (GT-006) ─────────────────────────────────
export function drawTrainRailway(
  ctx: CanvasRenderingContext2D,
  box: SceneBox
): void {
  const y = box.y + box.h * 0.75;
  const left = box.x + 20;
  const right = box.x + box.w - 20;

  ctx.save();
  // Ray gỗ (Thanh tà vẹt)
  ctx.strokeStyle = designTokens.colors.montessori.woodBorder;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(left, y - 8);
  ctx.lineTo(right, y - 8);
  ctx.moveTo(left, y + 8);
  ctx.lineTo(right, y + 8);
  ctx.stroke();

  // Tà vẹt ngang
  ctx.lineWidth = 4;
  for (let x = left; x <= right; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x, y + 16);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLocomotive(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  // Thân đầu tàu gỗ
  ctx.fillStyle = designTokens.colors.montessori.amber;
  ctx.strokeStyle = designTokens.colors.montessori.amberDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 12);
  ctx.fill();
  ctx.stroke();

  // Ống khói
  ctx.fillStyle = designTokens.colors.montessori.coral;
  ctx.fillRect(x + w * 0.2, y - h * 0.85, w * 0.2, h * 0.4);

  // Khói trắng
  ctx.fillStyle = alpha(designTokens.colors.surface[0], 0.85);
  ctx.beginPath();
  ctx.arc(x + w * 0.3, y - h * 0.95, 8, 0, Math.PI * 2);
  ctx.arc(x + w * 0.38, y - h * 1.15, 12, 0, Math.PI * 2);
  ctx.fill();

  // Bánh xe
  ctx.fillStyle = designTokens.colors.montessori.woodBorder;
  ctx.beginPath();
  ctx.arc(x - w * 0.25, y + h * 0.5, 10, 0, Math.PI * 2);
  ctx.arc(x + w * 0.25, y + h * 0.5, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ── Bướm đối xứng Montessori (GT-021) ────────────────────────────────
/** Tỉ lệ rộng/cao tối đa của bướm (khung dẹt không kéo cánh bè ngang). */
const BUTTERFLY_MAX_ASPECT = 1.05;
/** Tỉ lệ cao/rộng tối đa (khung cao không kéo cánh quá dài). */
const BUTTERFLY_MAX_TALL = 1.7;
export function drawButterflyWingsBoard(
  ctx: CanvasRenderingContext2D,
  box: SceneBox
): void {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  // Giữ tỉ lệ cánh: khung dẹt (desktop) không kéo cánh bè ngang qua ô mẫu và
  // ô đích; khung cao (điện thoại) không kéo cánh dài quá (`BR-E021-09`).
  const maxW = box.w * 0.85;
  const maxH = box.h * 0.82;
  const w = Math.min(maxW, maxH * BUTTERFLY_MAX_ASPECT);
  const h = Math.min(maxH, maxW * BUTTERFLY_MAX_TALL);

  ctx.save();
  // Cánh bướm gỗ cắt hình đối xứng
  ctx.save();
  ctx.shadowColor = alpha(designTokens.colors.montessori.woodBorder, 0.18);
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = designTokens.colors.surface[100];
  ctx.beginPath();
  // Mỗi cánh một nét riêng: `moveTo` tới điểm đầu của cung, nếu không canvas nối
  // đường thẳng từ cánh trước sang cánh sau.
  const wing = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    rotation: number
  ): void => {
    ctx.moveTo(x + rx * Math.cos(rotation), y + rx * Math.sin(rotation));
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  };
  // Cánh trái
  wing(cx - w * 0.24, cy - h * 0.18, w * 0.22, h * 0.28, -0.2);
  wing(cx - w * 0.22, cy + h * 0.22, w * 0.18, h * 0.22, 0.3);
  // Cánh phải
  wing(cx + w * 0.24, cy - h * 0.18, w * 0.22, h * 0.28, 0.2);
  wing(cx + w * 0.22, cy + h * 0.22, w * 0.18, h * 0.22, -0.3);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = designTokens.colors.montessori.woodBevel;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Thân bướm gỗ sồi đậm
  ctx.fillStyle = designTokens.colors.montessori.amberDark;
  ctx.beginPath();
  ctx.roundRect(cx - 10, cy - h * 0.45, 20, h * 0.9, 10);
  ctx.fill();

  // Trục gương nét đứt ở giữa
  ctx.strokeStyle = designTokens.colors.montessori.amber;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(cx, box.y + 10);
  ctx.lineTo(cx, box.y + box.h - 10);
  ctx.stroke();

  ctx.restore();
}

export function drawAudioSpeakerIcon(
  ctx: CanvasRenderingContext2D,
  s: Slot
): void {
  const r = Math.max(10, Math.min(s.w, s.h) * 0.36);
  const w = Math.max(6, r * 0.55);
  const h = Math.max(8, r * 0.72);
  const lx = s.x - r * 0.48;
  ctx.save();
  ctx.fillStyle = designTokens.colors.brand[500];
  ctx.strokeStyle = designTokens.colors.brand[700];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, s.y - h * 0.28);
  ctx.lineTo(lx + w * 0.45, s.y - h * 0.28);
  ctx.lineTo(lx + w, s.y - h * 0.58);
  ctx.lineTo(lx + w, s.y + h * 0.58);
  ctx.lineTo(lx + w * 0.45, s.y + h * 0.28);
  ctx.lineTo(lx, s.y + h * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = designTokens.colors.cta[500];
  ctx.lineWidth = 2.2;
  for (const ratio of [0.34, 0.58]) {
    ctx.beginPath();
    ctx.arc(lx + w * 0.82, s.y, Math.max(4, r * ratio), -0.9, 0.9);
    ctx.stroke();
  }
  ctx.restore();
}
