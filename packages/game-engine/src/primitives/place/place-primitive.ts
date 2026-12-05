import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { PlacementMechanic } from "@mindkid/play-rules/mechanics/placement-mechanic";
import { z } from "zod";
import { readDataString } from "../shared.js";
import { ValuedBondRules, ValuedCandySplitRules } from "./bond-rules.js";
import { OrientedRules, OrientedSchema } from "./oriented-rules.js";
import type { PlaceRules } from "./place-rules.js";
import { RemoveRules, RemoveSchema } from "./remove-rules.js";
import {
  ValuedSchema,
  ValuedTotalRules,
  ValuedUnitsRules,
} from "./valued-rules.js";

export const PLACE_VARIANTS = [
  "single-target",
  "groups",
  "slot",
  "valued",
  "remove",
] as const;
export type PlaceVariant = (typeof PLACE_VARIANTS)[number];

const itemSchema = z.object({
  id: z.string().min(1),
  /** Đích đúng của vật (đích đơn: cùng một đích cho mọi vật). */
  targetId: z.string().min(1),
  /** `false`: vật gây nhiễu — thả vào đích vẫn bị từ chối. Mặc định đúng. */
  isCorrect: z.boolean().optional(),
  /**
   * Biến thể `slot`: hai vật cùng `shapeKey` là một hình, đặt thay nhau được
   * (GT-023 `BR-E023-04`).
   */
  shapeKey: z.string().min(1).optional(),
});

type Items = z.output<typeof itemSchema>[];

function issue(
  ctx: z.RefinementCtx,
  path: readonly string[],
  message: string
): void {
  ctx.addIssue({ code: "custom", path: [...path], message });
}

/** id không trùng, đích nằm trong `targets`, có ít nhất một vật đặt đúng được. */
function checkItems(
  params: { items: Items; targets: string[] },
  ctx: z.RefinementCtx
): void {
  const ids = new Set<string>();
  for (const item of params.items) {
    if (ids.has(item.id)) {
      issue(ctx, ["items"], `id trùng: '${item.id}'.`);
    }
    ids.add(item.id);
    if (!params.targets.includes(item.targetId)) {
      issue(
        ctx,
        ["items"],
        `'${item.id}' trỏ tới đích '${item.targetId}' không có trong targets.`
      );
    }
  }
  if (!params.items.some((item) => item.isCorrect !== false)) {
    issue(
      ctx,
      ["items"],
      "Không có vật nào đặt đúng được — màn không thắng được."
    );
  }
}

/**
 * Biến thể `slot`: mỗi ô có đúng một vật đúng. Điều kiện thắng là mọi ô đã có vật đúng
 * (GT-008 mọi ô khớp `expected_item_id`, GT-023 mọi neo có mảnh được nhận), nên ô không có
 * vật đúng nào làm màn không thắng được.
 */
function checkOneCorrectPerSlot(
  params: { items: Items; targets: string[] },
  ctx: z.RefinementCtx
): void {
  const slotTargets = new Set<string>();
  for (const item of params.items) {
    if (item.isCorrect === false) {
      continue;
    }
    if (slotTargets.has(item.targetId)) {
      issue(
        ctx,
        ["items"],
        `Ô '${item.targetId}' có hai vật đúng — mỗi ô chỉ nhận một vật.`
      );
    }
    slotTargets.add(item.targetId);
  }
  for (const slot of params.targets) {
    if (!slotTargets.has(slot)) {
      issue(
        ctx,
        ["targets"],
        `Ô '${slot}' không có vật đúng nào — màn không thắng được.`
      );
    }
  }
}

/** Hợp đồng tham số của primitive `place`. */
export const PlaceParamsSchema = z
  .object({
    variant: z.enum(PLACE_VARIANTS),
    /** Bắt buộc với `single-target`/`groups`/`slot`; `valued`/`remove` mang tham số riêng. */
    items: z.array(itemSchema).default([]),
    /** Mọi đích hợp lệ (rổ/nhóm/ô). Đích ngoài danh sách bị bỏ qua. */
    targets: z.array(z.string().min(1)).default([]),
    allowRetry: z.boolean().default(true),
    /**
     * Biến thể `slot`. `slot` (mặc định, GT-008): `place_item`/`drop_to_slot` với `slot_id`,
     * thiếu payload là sai. `anchor` (GT-023): `place_item`/`drop_item`/`tap_tap_item` với
     * `target_id`; thiếu payload, vật/đích lạ, đích đã đầy, vật đã đặt đều bị bỏ qua.
     */
    slotStyle: z.enum(["slot", "anchor"]).default("slot"),
    /** Biến thể `valued`: gộp giá trị (`total`) hoặc đặt đơn vị rồi chọn số đo (`units`). */
    valued: ValuedSchema.optional(),
    /** Biến thể `remove`: bớt vật khỏi nhóm rồi chọn số còn lại. */
    remove: RemoveSchema.optional(),
    /**
     * Biến thể `slot` có hướng mảnh (GT-019): mang `pieces`/`slots` riêng (thay `items`/
     * `targets`); `rotate_piece`/`flip_piece` đổi hướng, ô chỉ nhận mảnh đúng hướng.
     */
    oriented: OrientedSchema.optional(),
  })
  .superRefine((params, ctx) => {
    if (params.slotStyle === "anchor" && params.variant !== "slot") {
      issue(
        ctx,
        ["slotStyle"],
        "slotStyle 'anchor' chỉ dùng với biến thể 'slot'."
      );
    }
    if (params.oriented && params.variant !== "slot") {
      issue(ctx, ["oriented"], "oriented chỉ dùng với biến thể 'slot'.");
      return;
    }
    if (params.oriented) {
      if (params.slotStyle === "anchor") {
        issue(
          ctx,
          ["slotStyle"],
          "oriented không đi cùng slotStyle 'anchor' (nó có luật nhận riêng)."
        );
      }
      return;
    }
    if (params.variant === "valued" || params.variant === "remove") {
      const own = params.variant === "valued" ? params.valued : params.remove;
      if (!own) {
        issue(
          ctx,
          [params.variant],
          `Biến thể '${params.variant}' cần tham số '${params.variant}'.`
        );
      }
      return;
    }
    if (params.items.length === 0 || params.targets.length === 0) {
      issue(ctx, ["items"], "Cần ít nhất một vật và một đích.");
      return;
    }
    checkItems(params, ctx);
    if (params.variant === "single-target" && params.targets.length !== 1) {
      issue(ctx, ["targets"], "Biến thể 'single-target' cần đúng 1 đích.");
    }
    if (params.variant === "slot") {
      checkOneCorrectPerSlot(params, ctx);
    }
  });

export type PlaceParams = z.input<typeof PlaceParamsSchema>;
type ParsedPlaceParams = z.output<typeof PlaceParamsSchema>;

const SLOT_ACTIONS = new Set(["place_item", "drop_to_slot"]);
const ANCHOR_ACTIONS = new Set(["place_item", "drop_item", "tap_tap_item"]);
const REVERT_ACTION = "revert_item";

/**
 * Primitive `place`: thuần headless. `single-target` và `groups` dùng chung
 * `PlacementMechanic` của `play-rules`; `slot` thêm luật mỗi ô một vật; `valued` và
 * `remove` có luật riêng (`valued-rules.ts`, `remove-rules.ts`).
 *
 * Hành động: `drop_item`/`tap_tap_item`/`sort_item`/`place_item` với
 * `{ item_id, container_id | group_id | target_id }`; biến thể `slot` nhận
 * `place_item`/`drop_to_slot` với `{ item_id, slot_id }` và `revert_item { slot_id }`
 * (gỡ vật khỏi ô); kiểu `anchor` nhận `place_item`/`drop_item`/`tap_tap_item` với
 * `{ item_id, target_id }`; kiểu `oriented` (GT-019) nhận thêm `rotate_piece { piece_id,
 * direction }` / `flip_piece { piece_id, axis }`. `valued/total`: `deposit_coin`/`remove_coin`/`pay`;
 * `valued/units`: `place_unit`/`remove_unit`/`select_option`; `remove`:
 * `remove_item`/`select_option`.
 */
export class PlacePrimitive {
  readonly params: ParsedPlaceParams;
  private readonly mechanic = new PlacementMechanic();
  private readonly rules: PlaceRules | null;
  /** Ô -> vật đã đặt đúng (biến thể `slot`). */
  private readonly filledSlots = new Map<string, string>();
  private won = false;
  private closed = false;
  private wrongCount = 0;

  constructor(params: PlaceParams) {
    this.params = PlaceParamsSchema.parse(params);
    this.rules = this.buildRules();
  }

  private buildRules(): PlaceRules | null {
    const { variant, valued, remove, oriented, allowRetry } = this.params;
    if (variant === "slot" && oriented) {
      return new OrientedRules(oriented, allowRetry);
    }
    if (variant === "valued" && valued) {
      switch (valued.rule) {
        case "total":
          return new ValuedTotalRules(valued, allowRetry);
        case "units":
          return new ValuedUnitsRules(valued, allowRetry);
        case "bond":
          return new ValuedBondRules(valued, allowRetry);
        case "candy-split":
          return new ValuedCandySplitRules(valued, allowRetry);
        default:
          return null;
      }
    }
    if (variant === "remove" && remove) {
      return new RemoveRules(remove, allowRetry);
    }
    return null;
  }

  get variant(): PlaceVariant {
    return this.params.variant;
  }

  get isClosed(): boolean {
    return this.rules ? this.rules.isClosed : this.closed;
  }

  get wrongAttempts(): number {
    return this.rules ? this.rules.wrongAttempts : this.wrongCount;
  }

  get isWon(): boolean {
    return this.rules ? this.rules.isWon : this.won;
  }

  /** `slot` có hướng mảnh: hướng hiện tại của mảnh (`undefined` nếu không phải biến thể này). */
  getPieceTransform(
    pieceId: string
  ): { readonly rotation: number; readonly flip: string } | undefined {
    return this.rules instanceof OrientedRules
      ? this.rules.getTransform(pieceId)
      : undefined;
  }

  getPlacements(): ReadonlyMap<string, string> {
    return this.rules
      ? this.rules.getPlacements()
      : this.mechanic.getPlacements();
  }

  /** `valued/total`: tổng giá trị đã nạp; `valued/units`: số đơn vị đã đặt; `remove`: số vật đã bớt. */
  getProgress(): number {
    return this.rules
      ? this.rules.getProgress()
      : this.mechanic.getPlacements().size;
  }

  reset(): void {
    this.rules?.reset();
    this.mechanic.reset();
    this.filledSlots.clear();
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  /** Bước 2 pipeline: kiểm tra thuần. */
  validateAction(action: GameAction): ActionResult {
    if (this.isWon || this.isClosed) {
      return ACTION_IGNORED;
    }
    if (this.rules) {
      return this.rules.validate(action);
    }
    if (this.params.variant === "slot") {
      return this.validateSlot(action);
    }
    if (
      action.type === "sort_item" &&
      this.params.variant === "groups" &&
      this.alreadyPlaced(action)
    ) {
      return ACTION_IGNORED;
    }
    const targets = new Set(this.params.targets);
    return this.mechanic.validate(action, this.params.items, (targetId) =>
      targets.has(targetId)
    );
  }

  private alreadyPlaced(action: GameAction): boolean {
    const itemId = readDataString(action, "item_id");
    return itemId !== null && this.mechanic.getPlacements().has(itemId);
  }

  /** Vật `candidateId` có được ô `slotId` nhận không (đúng vật khai báo, hoặc cùng `shapeKey`). */
  private slotAccepts(slotId: string, candidateId: string): boolean {
    const expected = this.params.items.find(
      (item) => item.targetId === slotId && item.isCorrect !== false
    );
    if (!expected) {
      return false;
    }
    if (expected.id === candidateId) {
      return true;
    }
    const candidate = this.params.items.find((item) => item.id === candidateId);
    return (
      candidate?.shapeKey !== undefined &&
      candidate.shapeKey === expected.shapeKey
    );
  }

  private validateSlot(action: GameAction): ActionResult {
    return this.params.slotStyle === "anchor"
      ? this.validateAnchor(action)
      : this.validateSlotDrop(action);
  }

  private validateAnchor(action: GameAction): ActionResult {
    if (!ANCHOR_ACTIONS.has(action.type)) {
      return ACTION_IGNORED;
    }
    const itemId = readDataString(action, "item_id");
    const slotId = readDataString(action, "target_id");
    if (!(itemId && slotId)) {
      return ACTION_IGNORED;
    }
    const knownItem = this.params.items.some((item) => item.id === itemId);
    const knownSlot = this.params.targets.includes(slotId);
    const itemPlaced = [...this.filledSlots.values()].includes(itemId);
    if (
      !(knownItem && knownSlot) ||
      this.filledSlots.has(slotId) ||
      itemPlaced
    ) {
      return ACTION_IGNORED;
    }
    return this.slotAccepts(slotId, itemId) ? ACTION_CORRECT : ACTION_RETRY;
  }

  private validateSlotDrop(action: GameAction): ActionResult {
    if (!SLOT_ACTIONS.has(action.type)) {
      return ACTION_IGNORED;
    }
    const itemId = readDataString(action, "item_id");
    const slotId = readDataString(action, "slot_id");
    if (!(itemId && slotId)) {
      return ACTION_RETRY;
    }
    if (this.filledSlots.has(slotId)) {
      return ACTION_IGNORED;
    }
    return this.slotAccepts(slotId, itemId) ? ACTION_CORRECT : ACTION_RETRY;
  }

  /** Bước 3 pipeline: ghi trạng thái. Gọi sau `validateAction`, kể cả khi sai. */
  commit(action: GameAction): void {
    if (this.isWon || this.isClosed) {
      return;
    }
    if (this.rules) {
      this.rules.commit(action);
      return;
    }
    if (action.type === REVERT_ACTION) {
      this.commitRevert(action);
      return;
    }
    const verdict = this.validateAction(action);
    if (verdict === ACTION_IGNORED) {
      return;
    }
    const itemId = readDataString(action, "item_id");
    const targetId = readDataString(
      action,
      "slot_id",
      "target_id",
      "container_id",
      "group_id"
    );
    if (!(itemId && targetId)) {
      return;
    }
    if (verdict.valid) {
      this.mechanic.place(itemId, targetId);
      if (this.params.variant === "slot") {
        this.filledSlots.set(targetId, itemId);
      }
      if (this.isPlacementComplete()) {
        this.won = true;
      }
      return;
    }
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  /** `slot`: mọi ô đã có vật đúng (vật cùng hình thay nhau được); còn lại theo `PlacementMechanic`. */
  private isPlacementComplete(): boolean {
    if (this.params.variant === "slot") {
      return this.params.targets.every((slot) => this.filledSlots.has(slot));
    }
    return this.mechanic.isPlacementComplete(this.params.items);
  }

  /**
   * Biến thể `slot`: kéo vật đã đặt về khay (`revert_item { slot_id }`) gỡ vật khỏi ô.
   * Phán quyết luôn `ACTION_IGNORED` (không phải lần thử), giống `revert_item` của GT-008.
   */
  private commitRevert(action: GameAction): void {
    if (this.params.variant !== "slot") {
      return;
    }
    const slotId = readDataString(action, "slot_id");
    const itemId = slotId === null ? undefined : this.filledSlots.get(slotId);
    if (!(slotId && itemId)) {
      return;
    }
    this.filledSlots.delete(slotId);
    this.mechanic.remove(itemId);
  }

  checkWinCondition(): boolean {
    return this.isWon;
  }

  /** Pipeline đầy đủ cho input đã là `GameAction` (cùng `runActionPipeline`). */
  dispatch(action: GameAction): ActionResult {
    if (this.isWon || this.isClosed) {
      return ACTION_IGNORED;
    }
    const verdict = this.validateAction(action);
    this.commit(action);
    return verdict;
  }
}
