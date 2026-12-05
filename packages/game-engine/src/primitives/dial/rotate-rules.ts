import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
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
import type { DialRules } from "./dial-rules.js";

const rotationSchema = z.union([
  z.literal(0),
  z.literal(90),
  z.literal(180),
  z.literal(270),
]);
const flipSchema = z.enum(["none", "horizontal", "vertical"]);

/**
 * Biến thể `rotate` (GIẢ ĐỊNH, chưa có template legacy nào để so; xem design "đợt H"): một đến
 * bốn mặt quay, mỗi mặt xoay từng nấc 90 độ (`rotate_piece`, cùng `rotatePiece90` của GT-019)
 * và tuỳ chọn lật (`flip_piece`) cho tới khi khớp hướng đích; thắng ngay khi MỌI mặt cùng khớp
 * (không cần nút nộp, không có lần sai, nên không có `allowRetry`). Khác `place/slot` có hướng
 * (GT-019): không có ô để đặt, hướng là việc duy nhất phải làm.
 */
export const RotateSchema = z
  .object({
    variant: z.literal("rotate"),
    dials: z
      .array(
        z.object({
          id: z.string().min(1),
          startRotation: rotationSchema.default(0),
          targetRotation: rotationSchema,
          startFlip: flipSchema.default("none"),
          targetFlip: flipSchema.default("none"),
        })
      )
      .min(1)
      .max(4),
    /** `false`: `flip_piece` bị bỏ qua (cùng `allow_flip` của GT-019). */
    allowFlip: z.boolean().default(false),
  })
  .superRefine((params, ctx) => {
    const ids = params.dials.map((d) => d.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["dials"],
        message: "id mặt quay trùng nhau.",
      });
    }
    for (const dial of params.dials) {
      // Không lật được thì hướng lật không bao giờ đổi: lệch hướng lật là màn không thắng được.
      if (!params.allowFlip && dial.startFlip !== dial.targetFlip) {
        ctx.addIssue({
          code: "custom",
          path: ["dials"],
          message: `Mặt quay '${dial.id}' cần lật '${dial.targetFlip}' nhưng allowFlip=false — không thắng được.`,
        });
      }
    }
    if (
      params.dials.every(
        (d) =>
          d.startRotation === d.targetRotation && d.startFlip === d.targetFlip
      )
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["dials"],
        message:
          "Mọi mặt quay đã khớp sẵn: màn thắng ngay, không có gì để làm.",
      });
    }
  });

export type RotateParams = z.output<typeof RotateSchema>;

export class RotateRules implements DialRules {
  private readonly params: RotateParams;
  private readonly transforms = new Map<string, PieceTransform>();
  private won = false;

  constructor(params: RotateParams) {
    this.params = params;
    this.reset();
  }

  get isWon(): boolean {
    return this.won;
  }

  /** Không có cách đóng màn: xoay không bao giờ sai. */
  get isClosed(): boolean {
    return false;
  }

  /** Luôn 0: xoay không có lần sai. */
  get wrongAttempts(): number {
    return 0;
  }

  /** Hướng hiện tại của mặt quay (`undefined` nếu id lạ). */
  getTransform(id: string): PieceTransform | undefined {
    return this.transforms.get(id);
  }

  reset(): void {
    this.transforms.clear();
    for (const dial of this.params.dials) {
      this.transforms.set(dial.id, {
        rotation: dial.startRotation,
        flip: dial.startFlip,
      });
    }
    this.won = false;
  }

  isAcceptingInput(): boolean {
    return !this.won;
  }

  checkWin(): boolean {
    return this.won;
  }

  /** Mọi mặt quay đang khớp hướng đích, trong đó `override` thay hướng của một mặt. */
  private allMatch(override?: {
    readonly id: string;
    readonly transform: PieceTransform;
  }): boolean {
    return this.params.dials.every((dial) => {
      const current =
        override?.id === dial.id
          ? override.transform
          : this.transforms.get(dial.id);
      return (
        current !== undefined &&
        isPieceTransformMatch(current, {
          rotation: dial.targetRotation,
          flip: dial.targetFlip,
        })
      );
    });
  }

  /** Hướng sau khi áp action lên mặt quay, hoặc `null` nếu action không áp được. */
  private next(
    action: GameAction
  ): { readonly id: string; readonly transform: PieceTransform } | null {
    const id = readRawString(action, "piece_id");
    const current = id === undefined ? undefined : this.transforms.get(id);
    if (id === undefined || current === undefined) {
      return null;
    }
    if (action.type === "rotate_piece") {
      const direction =
        readRawString(action, "direction") === "ccw" ? "ccw" : "cw";
      const rotation: RotationAngle90 = rotatePiece90(
        current.rotation,
        direction
      );
      return { id, transform: { ...current, rotation } };
    }
    if (action.type === "flip_piece" && this.params.allowFlip) {
      const axis =
        readRawString(action, "axis") === "vertical"
          ? "vertical"
          : "horizontal";
      const flip: FlipAxis = togglePieceFlip(current.flip, axis);
      return { id, transform: { ...current, flip } };
    }
    return null;
  }

  validate(action: GameAction): ActionResult {
    if (this.won) {
      return ACTION_IGNORED;
    }
    const change = this.next(action);
    if (change === null) {
      return ACTION_IGNORED;
    }
    return this.allMatch(change) ? ACTION_CORRECT : ACTION_QUIET_OK;
  }

  commit(action: GameAction): void {
    if (this.won) {
      return;
    }
    const change = this.next(action);
    if (change === null) {
      return;
    }
    this.transforms.set(change.id, change.transform);
    if (this.allMatch()) {
      this.won = true;
    }
  }

  /** Không có luật theo thời gian. */
  tick(_deltaMs: number): void {
    // Không có gì để làm.
  }
}
