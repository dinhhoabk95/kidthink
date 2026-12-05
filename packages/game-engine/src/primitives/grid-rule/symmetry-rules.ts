import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { MirrorSystem } from "@mindkid/play-rules/systems/mirror-system";
import {
  WRONG_FLASH_MS,
  WrongFlashMap,
} from "@mindkid/play-rules/systems/wrong-flash";
import { z } from "zod";
import type { GridRules } from "./grid-rule-rules.js";

/**
 * Biến thể `symmetry`: hoàn thiện nửa đối xứng. Mỗi ô đích có một hình mong đợi (`expectedRef`);
 * trẻ đặt một vật (có `assetRef`) vào ô đích, đúng khi `assetRef` của vật trùng hình mong đợi
 * (hai vật cùng `assetRef` thay nhau được) (GT-021). Đặt sai ở lại `wrongFlashMs` rồi tự gỡ
 * khỏi ô (do `tick`); ô đã đúng thì khoá. Trục đối xứng và hình mẫu là việc của adapter/render.
 */
export const SymmetrySchema = z
  .object({
    variant: z.literal("symmetry"),
    targets: z
      .array(
        z.object({ id: z.string().min(1), expectedRef: z.string().min(1) })
      )
      .min(1)
      .max(6),
    options: z
      .array(z.object({ id: z.string().min(1), assetRef: z.string().min(1) }))
      .min(2)
      .max(8),
    /** Đặt sai tự gỡ sau chừng này ms (do `tick`). */
    wrongFlashMs: z.number().int().min(1).default(WRONG_FLASH_MS),
    /** `false`: một lần đặt sai đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    if (
      new Set(params.targets.map((t) => t.id)).size !== params.targets.length
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["targets"],
        message: "id ô đích trùng nhau.",
      });
    }
    if (
      new Set(params.options.map((o) => o.id)).size !== params.options.length
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "id vật trùng nhau.",
      });
    }
    const refs = new Set(params.options.map((o) => o.assetRef));
    params.targets.forEach((target, index) => {
      if (!refs.has(target.expectedRef)) {
        ctx.addIssue({
          code: "custom",
          path: ["targets", index],
          message: `Không vật nào mang hình '${target.expectedRef}' của ô '${target.id}': màn không thắng được.`,
        });
      }
    });
  });

export type SymmetryParams = z.output<typeof SymmetrySchema>;

const PLACE_ACTIONS: ReadonlySet<string> = new Set([
  "place_item",
  "drop_item",
  "tap_tap_item",
]);

interface Placement {
  readonly itemId: string;
  readonly targetId: string;
}

/** `item_id` và `target_id` (hoặc `target_slot_id` khi `target_id` vắng/null): cả hai chuỗi không rỗng. */
function readPlacement(action: GameAction): Placement | null {
  if (!PLACE_ACTIONS.has(action.type)) {
    return null;
  }
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const itemId = Reflect.get(data, "item_id");
  const targetId =
    Reflect.get(data, "target_id") ?? Reflect.get(data, "target_slot_id");
  return typeof itemId === "string" &&
    itemId !== "" &&
    typeof targetId === "string" &&
    targetId !== ""
    ? { itemId, targetId }
    : null;
}

export class SymmetryRules implements GridRules {
  private readonly mirror = new MirrorSystem();
  private readonly wrongFlashes: WrongFlashMap;
  private closed = false;
  private won = false;
  private logicMs = 0;
  private wrongCount = 0;

  private readonly params: SymmetryParams;

  constructor(params: SymmetryParams) {
    this.params = params;
    this.wrongFlashes = new WrongFlashMap(params.wrongFlashMs);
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

  /** Hình đang nằm ở ô đích (đúng hoặc sai chờ gỡ); chưa đặt -> `undefined`. */
  getPlacement(targetId: string): string | undefined {
    return this.mirror.getPlacement(targetId);
  }

  reset(): void {
    this.mirror.init(
      this.params.targets.map((t, index) => ({
        referenceSlotId: `ref-${index}`,
        targetSlotId: t.id,
        expectedAssetRef: t.expectedRef,
      }))
    );
    this.wrongFlashes.clearAll();
    this.closed = false;
    this.won = false;
    this.logicMs = 0;
    this.wrongCount = 0;
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed);
  }

  private isTargetFilledCorrectly(targetId: string): boolean {
    const target = this.params.targets.find((t) => t.id === targetId);
    return (
      target !== undefined &&
      this.mirror.getPlacement(targetId) === target.expectedRef
    );
  }

  private resolve(
    action: GameAction
  ): { assetRef: string; targetId: string; expectedRef: string } | null {
    const placement = readPlacement(action);
    if (
      !(placement && this.isAcceptingInput()) ||
      this.isTargetFilledCorrectly(placement.targetId)
    ) {
      return null;
    }
    const option = this.params.options.find((o) => o.id === placement.itemId);
    const target = this.params.targets.find((t) => t.id === placement.targetId);
    return option && target
      ? {
          assetRef: option.assetRef,
          targetId: target.id,
          expectedRef: target.expectedRef,
        }
      : null;
  }

  validate(action: GameAction): ActionResult {
    const resolved = this.resolve(action);
    if (!resolved) {
      return ACTION_IGNORED;
    }
    return resolved.assetRef === resolved.expectedRef
      ? ACTION_CORRECT
      : ACTION_RETRY;
  }

  commit(action: GameAction): void {
    const resolved = this.resolve(action);
    if (!resolved) {
      return;
    }
    this.wrongFlashes.clear(resolved.targetId);
    const isCorrect = this.mirror.place(resolved.targetId, resolved.assetRef);
    if (isCorrect) {
      if (this.mirror.isComplete()) {
        this.won = true;
        this.wrongFlashes.clearAll();
      }
      return;
    }
    this.wrongCount += 1;
    this.wrongFlashes.trigger(resolved.targetId, this.logicMs);
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  tick(deltaMs: number): void {
    this.logicMs += Math.max(0, deltaMs);
    for (const targetId of this.wrongFlashes.drainExpired(this.logicMs)) {
      if (!this.isTargetFilledCorrectly(targetId)) {
        this.mirror.remove(targetId);
      }
    }
  }
}
