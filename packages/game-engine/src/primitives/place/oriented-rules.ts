import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  type FlipAxis,
  isPieceTransformMatch,
  type PieceTransform,
  type RotationAngle90,
  rotatePiece90,
  togglePieceFlip,
} from "@mindkid/play-rules/systems/rotation-system";
import { z } from "zod";
import { readRawString } from "../shared.js";
import type { PlaceRules } from "./place-rules.js";

const rotationSchema = z.union([
  z.literal(0),
  z.literal(90),
  z.literal(180),
  z.literal(270),
]);
const flipSchema = z.enum(["none", "horizontal", "vertical"]);

/**
 * Biến thể `slot` có hướng mảnh (GT-019): mảnh có hướng ban đầu (xoay 90 độ, lật), `rotate_piece`
 * / `flip_piece` đổi hướng, ô chỉ nhận mảnh của nó khi đúng hướng ô yêu cầu.
 * Hướng ban đầu do adapter tính (legacy xáo bằng hạt giống), primitive nhận số đã tính.
 */
export const OrientedSchema = z
  .object({
    pieces: z
      .array(
        z.object({
          id: z.string().min(1),
          /** Ô đúng của mảnh. */
          slotId: z.string().min(1),
          initialRotation: rotationSchema.default(0),
          initialFlip: flipSchema.default("none"),
        })
      )
      .min(1),
    slots: z
      .array(
        z.object({
          id: z.string().min(1),
          targetRotation: rotationSchema.default(0),
          targetFlip: flipSchema.default("none"),
        })
      )
      .min(1),
    /** `false`: `flip_piece` bị bỏ qua (legacy `allow_flip`). */
    allowFlip: z.boolean().default(false),
  })
  .superRefine((params, ctx) => {
    const slotIds = params.slots.map((s) => s.id);
    const pieceIds = params.pieces.map((p) => p.id);
    if (new Set(slotIds).size !== slotIds.length) {
      ctx.addIssue({
        code: "custom",
        path: ["slots"],
        message: "id ô trùng nhau.",
      });
    }
    if (new Set(pieceIds).size !== pieceIds.length) {
      ctx.addIssue({
        code: "custom",
        path: ["pieces"],
        message: "id mảnh trùng nhau.",
      });
    }
    for (const piece of params.pieces) {
      const slot = params.slots.find((s) => s.id === piece.slotId);
      if (!slot) {
        ctx.addIssue({
          code: "custom",
          path: ["pieces"],
          message: `Mảnh '${piece.id}' trỏ tới ô '${piece.slotId}' không có trong slots.`,
        });
        continue;
      }
      // Không lật được thì hướng lật không bao giờ đổi: lệch hướng ô là màn không thắng được.
      if (!params.allowFlip && piece.initialFlip !== slot.targetFlip) {
        ctx.addIssue({
          code: "custom",
          path: ["pieces"],
          message: `Mảnh '${piece.id}' cần lật '${slot.targetFlip}' nhưng allowFlip=false — không thắng được.`,
        });
      }
    }
  });

export type OrientedParams = z.output<typeof OrientedSchema>;

const PLACE_ACTIONS: ReadonlySet<string> = new Set([
  "place_item",
  "drop_item",
  "tap_tap_item",
]);

/** `readGT019ActionStr`: chuỗi (kể cả rỗng) hoặc `null`. */
function str(action: GameAction, key: string): string | null {
  return readRawString(action, key) ?? null;
}

export class OrientedRules implements PlaceRules {
  private readonly transforms = new Map<string, PieceTransform>();
  private readonly placements = new Map<string, string>();
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: OrientedParams;
  private readonly allowRetry: boolean;

  constructor(params: OrientedParams, allowRetry: boolean) {
    this.params = params;
    this.allowRetry = allowRetry;
    this.reset();
  }

  get isWon(): boolean {
    return this.won;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  get wrongAttempts(): number {
    return this.wrongCount;
  }

  getPlacements(): ReadonlyMap<string, string> {
    return this.placements;
  }

  getProgress(): number {
    return this.placements.size;
  }

  /** Hướng hiện tại của mảnh (`undefined` nếu id lạ). */
  getTransform(pieceId: string): PieceTransform | undefined {
    return this.transforms.get(pieceId);
  }

  reset(): void {
    this.placements.clear();
    this.transforms.clear();
    for (const piece of this.params.pieces) {
      this.transforms.set(piece.id, {
        rotation: piece.initialRotation,
        flip: piece.initialFlip,
      });
    }
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  private slot(id: string): OrientedParams["slots"][number] | undefined {
    return this.params.slots.find((s) => s.id === id);
  }

  /** Mảnh `piece` đang đúng hướng ô của nó chưa. */
  private facesItsSlot(piece: OrientedParams["pieces"][number]): boolean {
    const slot = this.slot(piece.slotId);
    const current = this.transforms.get(piece.id) ?? {
      rotation: 0,
      flip: "none",
    };
    return (
      slot !== undefined &&
      isPieceTransformMatch(current, {
        rotation: slot.targetRotation,
        flip: slot.targetFlip,
      })
    );
  }

  private canTransform(pieceId: string | null): pieceId is string {
    return (
      Boolean(pieceId) &&
      this.transforms.has(pieceId ?? "") &&
      !this.placements.has(pieceId ?? "")
    );
  }

  validate(action: GameAction): ActionResult {
    if (action.type === "rotate_piece") {
      return this.canTransform(str(action, "piece_id"))
        ? ACTION_CORRECT
        : ACTION_IGNORED;
    }
    if (action.type === "flip_piece") {
      return this.params.allowFlip && this.canTransform(str(action, "piece_id"))
        ? ACTION_CORRECT
        : ACTION_IGNORED;
    }
    if (!PLACE_ACTIONS.has(action.type)) {
      return ACTION_IGNORED;
    }
    // Cùng `PlacementMechanic.validate`: không xét vật đã đặt, đích lạ vẫn tính là sai.
    const itemId = str(action, "item_id");
    const targetId =
      str(action, "target_id") ||
      str(action, "container_id") ||
      str(action, "group_id");
    if (!(itemId && targetId)) {
      return ACTION_IGNORED;
    }
    const piece = this.params.pieces.find((p) => p.id === itemId);
    if (!piece) {
      return ACTION_IGNORED;
    }
    return piece.slotId === targetId && this.facesItsSlot(piece)
      ? ACTION_CORRECT
      : ACTION_RETRY;
  }

  commit(action: GameAction): void {
    if (PLACE_ACTIONS.has(action.type)) {
      const pieceId = str(action, "piece_id") ?? str(action, "item_id");
      const slotId = str(action, "target_slot_id") ?? str(action, "target_id");
      if (pieceId && slotId) {
        this.place(pieceId, slotId);
      }
      return;
    }
    const pieceId = str(action, "piece_id");
    if (!pieceId) {
      return;
    }
    if (action.type === "rotate_piece") {
      this.rotate(pieceId, str(action, "direction") === "ccw" ? "ccw" : "cw");
    } else if (action.type === "flip_piece") {
      this.flip(
        pieceId,
        str(action, "axis") === "vertical" ? "vertical" : "horizontal"
      );
    }
  }

  private rotate(pieceId: string, direction: "cw" | "ccw"): void {
    const current = this.transforms.get(pieceId);
    if (!(current && this.canTransform(pieceId))) {
      return;
    }
    const rotation: RotationAngle90 = rotatePiece90(
      current.rotation,
      direction
    );
    this.transforms.set(pieceId, { ...current, rotation });
  }

  private flip(pieceId: string, axis: "horizontal" | "vertical"): void {
    const current = this.transforms.get(pieceId);
    if (!(this.params.allowFlip && current && this.canTransform(pieceId))) {
      return;
    }
    const flip: FlipAxis = togglePieceFlip(current.flip, axis);
    this.transforms.set(pieceId, { ...current, flip });
  }

  /** Ô nhận mảnh khi đúng ô và đúng hướng; sai thì ghi lần sai (đóng màn nếu không thử lại). */
  private place(pieceId: string, slotId: string): void {
    const piece = this.params.pieces.find((p) => p.id === pieceId);
    if (!(piece && this.slot(slotId)) || this.placements.has(pieceId)) {
      return;
    }
    const correct = piece.slotId === slotId && this.facesItsSlot(piece);
    if (!correct) {
      this.wrongCount += 1;
      if (!this.allowRetry) {
        this.closed = true;
      }
      return;
    }
    this.placements.set(pieceId, slotId);
    if (this.params.pieces.every((p) => this.placements.has(p.id))) {
      this.won = true;
    }
  }
}
