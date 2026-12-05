import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  type BalanceState,
  computeTiltAngle,
  getBalanceState,
  sumWeights,
} from "@mindkid/play-rules/systems/balance-system";
import { z } from "zod";
import type { DialRules } from "./dial-rules.js";

const MAX_WEIGHT = 10;
const MAX_PAN_ITEMS = 4;
const MAX_TRAY_ITEMS = 6;

const itemSchema = z.object({
  id: z.string().min(1),
  weight: z.number().int().min(1).max(MAX_WEIGHT),
});

export type ScaleItem = z.output<typeof itemSchema>;
export type ScalePan = "left" | "right";

function sum(items: readonly ScaleItem[]): number {
  return sumWeights(items.map((i) => ({ item_id: i.id, weight: i.weight })));
}

/**
 * Có cách đặt các vật ở khay (mỗi vật vào đĩa trái, đĩa phải hoặc giữ lại) để hai đĩa bằng nhau
 * và nặng hơn 0 không. Hợp đồng cần chặt hơn `canAchieveBalance` của legacy: hàm đó coi
 * "0 = 0" là đạt nên nhận cả màn không bao giờ cân được.
 */
function canWinBalance(
  left: readonly ScaleItem[],
  right: readonly ScaleItem[],
  tray: readonly ScaleItem[]
): boolean {
  const search = (index: number, l: number, r: number): boolean => {
    const item = tray[index];
    if (!item) {
      return l === r && l > 0;
    }
    return (
      search(index + 1, l + item.weight, r) ||
      search(index + 1, l, r + item.weight) ||
      search(index + 1, l, r)
    );
  };
  return search(0, sum(left), sum(right));
}

/**
 * Biến thể `scale`: cân hai đĩa (GT-014). `balance`: đặt vật từ khay sao cho hai đĩa bằng nhau
 * (nặng hơn 0); `pick_heavier`/`pick_lighter`: chạm đĩa nặng hơn/nhẹ hơn. Vật có sẵn trên đĩa
 * không bỏ ra được; vật đặt từ khay trả lại được.
 */
export const ScaleSchema = z
  .object({
    variant: z.literal("scale"),
    goal: z
      .enum(["balance", "pick_heavier", "pick_lighter"])
      .default("balance"),
    left: z.array(itemSchema).max(MAX_PAN_ITEMS).default([]),
    right: z.array(itemSchema).max(MAX_PAN_ITEMS).default([]),
    /** Khay vật đặt thêm; chỉ `balance` dùng (các mục tiêu so sánh bỏ qua khay). */
    tray: z.array(itemSchema).max(MAX_TRAY_ITEMS).default([]),
    /** `false`: một lần chọn đĩa sai đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const ids = [...params.left, ...params.right, ...params.tray].map(
      (i) => i.id
    );
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["left"],
        message: "id vật trùng nhau giữa hai đĩa và khay.",
      });
    }
    const leftW = sum(params.left);
    const rightW = sum(params.right);
    if (params.goal !== "balance") {
      if (leftW === rightW) {
        ctx.addIssue({
          code: "custom",
          path: ["goal"],
          message: "Mục tiêu so sánh cần hai đĩa nặng khác nhau ngay từ đầu.",
        });
      }
      return;
    }
    if (params.tray.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["tray"],
        message: "Mục tiêu cân bằng cần ít nhất một vật ở khay.",
      });
      return;
    }
    if (leftW === rightW && leftW > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["left"],
        message: "Hai đĩa đã cân bằng sẵn: màn thắng ngay từ đầu.",
      });
      return;
    }
    if (!canWinBalance(params.left, params.right, params.tray)) {
      ctx.addIssue({
        code: "custom",
        path: ["tray"],
        message:
          "Không có cách đặt vật từ khay để hai đĩa bằng nhau: màn không thắng được.",
      });
    }
  });

export type ScaleParams = z.output<typeof ScaleSchema>;

/** Đĩa đúng của mục tiêu so sánh; `balance` dùng cùng công thức như legacy (`!== lighter`). */
function expectedSide(
  goal: ScaleParams["goal"],
  leftW: number,
  rightW: number
): ScalePan {
  return (goal === "pick_lighter" ? leftW < rightW : leftW > rightW)
    ? "left"
    : "right";
}

function readPan(raw: GameAction["data"]): ScalePan | null {
  return raw === "left" || raw === "right" ? raw : null;
}

/** `item_id` rồi đĩa theo khoá `panKey`; thiếu đĩa thì suy từ `left` khi được truyền vào. */
function extractPanItem(
  data: GameAction["data"],
  panKey: "target_pan" | "from_pan",
  left?: readonly ScaleItem[]
): { readonly itemId: string; readonly pan: ScalePan } | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const itemId = Reflect.get(data, "item_id");
  if (typeof itemId !== "string" || !itemId) {
    return null;
  }
  const pan = readPan(Reflect.get(data, panKey));
  if (pan) {
    return { itemId, pan };
  }
  if (left) {
    return {
      itemId,
      pan: left.some((i) => i.id === itemId) ? "left" : "right",
    };
  }
  return null;
}

export class ScaleRules implements DialRules {
  private readonly params: ScaleParams;
  private left: ScaleItem[] = [];
  private right: ScaleItem[] = [];
  private tray: ScaleItem[] = [];
  private initialLeftIds = new Set<string>();
  private initialRightIds = new Set<string>();
  private selectedSide: ScalePan | null = null;
  private won = false;
  private closed = false;
  private wrongCount = 0;

  constructor(params: ScaleParams) {
    this.params = params;
    this.reset();
  }

  reset(): void {
    this.left = [...this.params.left];
    this.right = [...this.params.right];
    this.tray = this.params.goal === "balance" ? [...this.params.tray] : [];
    this.initialLeftIds = new Set(this.params.left.map((i) => i.id));
    this.initialRightIds = new Set(this.params.right.map((i) => i.id));
    this.selectedSide = null;
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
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

  get leftWeight(): number {
    return sum(this.left);
  }

  get rightWeight(): number {
    return sum(this.right);
  }

  get tiltAngle(): number {
    return computeTiltAngle(this.leftWeight, this.rightWeight);
  }

  get balanceState(): BalanceState {
    return getBalanceState(this.leftWeight, this.rightWeight);
  }

  get leftIds(): readonly string[] {
    return this.left.map((i) => i.id);
  }

  get rightIds(): readonly string[] {
    return this.right.map((i) => i.id);
  }

  get trayIds(): readonly string[] {
    return this.tray.map((i) => i.id);
  }

  get selected(): ScalePan | null {
    return this.selectedSide;
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed);
  }

  checkWin(): boolean {
    const leftW = this.leftWeight;
    const rightW = this.rightWeight;
    if (this.params.goal === "balance") {
      return leftW === rightW && leftW > 0;
    }
    return (
      this.selectedSide !== null &&
      this.selectedSide === expectedSide(this.params.goal, leftW, rightW)
    );
  }

  private canReturn(itemId: string, pan: ScalePan): boolean {
    const initial = pan === "left" ? this.initialLeftIds : this.initialRightIds;
    const items = pan === "left" ? this.left : this.right;
    return !initial.has(itemId) && items.some((i) => i.id === itemId);
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    if (action.type === "place_item") {
      const place = extractPanItem(action.data, "target_pan");
      return place && this.tray.some((i) => i.id === place.itemId)
        ? ACTION_CORRECT
        : ACTION_RETRY;
    }
    if (action.type === "return_item") {
      const ret = extractPanItem(action.data, "from_pan", this.left);
      return ret &&
        this.params.goal === "balance" &&
        this.canReturn(ret.itemId, ret.pan)
        ? ACTION_CORRECT
        : ACTION_RETRY;
    }
    if (action.type === "select_side") {
      const expected = expectedSide(
        this.params.goal,
        this.leftWeight,
        this.rightWeight
      );
      return action.data === expected ? ACTION_CORRECT : ACTION_RETRY;
    }
    return ACTION_IGNORED;
  }

  private winIfReady(): boolean {
    if (!this.checkWin()) {
      return false;
    }
    this.won = true;
    return true;
  }

  private transfer(
    from: ScaleItem[],
    to: ScaleItem[],
    itemId: string
  ): boolean {
    if (!this.isAcceptingInput()) {
      return false;
    }
    const index = from.findIndex((i) => i.id === itemId);
    const item = index >= 0 ? from.splice(index, 1)[0] : undefined;
    if (!item) {
      return false;
    }
    to.push(item);
    this.winIfReady();
    return true;
  }

  private selectSide(side: ScalePan): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    this.selectedSide = side;
    if (this.winIfReady()) {
      return;
    }
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  commit(action: GameAction): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    if (action.type === "place_item") {
      const place = extractPanItem(action.data, "target_pan");
      if (place) {
        this.transfer(
          this.tray,
          place.pan === "left" ? this.left : this.right,
          place.itemId
        );
      }
      return;
    }
    if (action.type === "return_item") {
      const ret = extractPanItem(action.data, "from_pan", this.left);
      if (ret && this.canReturn(ret.itemId, ret.pan)) {
        this.transfer(
          ret.pan === "left" ? this.left : this.right,
          this.tray,
          ret.itemId
        );
      }
      return;
    }
    if (action.type === "select_side") {
      const side = readPan(action.data);
      if (side) {
        this.selectSide(side);
      }
    }
  }

  /** Không có luật theo thời gian: legacy `update` chỉ làm mượt góc nghiêng và hiệu ứng. */
  tick(_deltaMs: number): void {
    // Không có gì để làm.
  }
}
