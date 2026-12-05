import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  type SelectionCompletionRule,
  SelectionMechanic,
} from "@mindkid/play-rules/mechanics/selection-mechanic";
import { z } from "zod";
import { readDataString, readRawNumber, readRawString } from "../shared.js";

// --- Biến thể `scene` kiểu hunt (GT-037). Nằm cùng file để gói điểm vào chỉ kéo một file primitive. ---

/**
 * Biến thể `scene` kiểu tìm-hết-đích trên bảng ký hiệu (GT-037): bảng có `slots` theo thứ tự ô,
 * mỗi ô mang một ký hiệu; ô `isTarget` là đích, ô khác là nhiễu. Trẻ chạm ô (địa chỉ là CHỈ SỐ Ô,
 * không phải id ký hiệu: cùng một ký hiệu xuất hiện nhiều ô). Hai chế độ kết thúc:
 * - `auto`: tìm đủ đích là thắng ngay (lần tìm cuối ra phản hồi `level_celebrate`);
 * - `declare`: tìm đủ chưa thắng, trẻ phải nộp (`commit_declare`); nộp thiếu là một lần sai.
 * Chạm ký hiệu nhiễu là một "commission" (sai); `allowRetry=false` thì lần sai đầu đóng màn.
 *
 * Adapter dựng bảng (từ hạt giống) rồi đưa vào đây; ô có tài sản hỏng đánh dấu `broken` (không
 * chạm được, không tính vào số đích cần tìm), giống `isBrokenGT037Symbol` của legacy.
 */
export const HuntSchema = z
  .object({
    slots: z
      .array(
        z.object({
          symbolId: z.string().min(1),
          isTarget: z.boolean(),
          broken: z.boolean().default(false),
        })
      )
      .min(2),
    finishMode: z.enum(["auto", "declare"]).default("auto"),
  })
  .superRefine((params, ctx) => {
    const reachable = params.slots.filter((s) => s.isTarget && !s.broken);
    if (reachable.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["slots"],
        message:
          "Không có ô đích nào chạm được (thiếu đích hoặc mọi đích đều hỏng): màn không thắng được.",
      });
    }
  });

export type HuntParams = z.output<typeof HuntSchema>;

/** Phản hồi khi tìm đủ đích / nộp đủ — như `GT037Session` (ăn mừng cả màn). */
const ACTION_LEVEL_CELEBRATE: ActionResult = Object.freeze({
  valid: true,
  feedback: "level_celebrate",
});

export interface HuntPick {
  readonly slotIndex: number;
  readonly symbolId: string;
}

export interface HuntOrderStep extends HuntPick {
  readonly isTarget: boolean;
}

interface TapPayload {
  readonly slotIndex: number;
  readonly symbolId: string;
}

/** `slotIndex` hữu hạn và `symbolId` chuỗi; thiếu một trong hai thì hành động không hợp lệ. */
function parseTap(action: GameAction): TapPayload | null {
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const slotIndex = Reflect.get(data, "slotIndex");
  const symbolId = Reflect.get(data, "symbolId");
  if (typeof slotIndex !== "number" || !Number.isFinite(slotIndex)) {
    return null;
  }
  return typeof symbolId === "string" ? { slotIndex, symbolId } : null;
}

export class HuntRules {
  private readonly params: HuntParams;
  private readonly allowRetry: boolean;
  private readonly required: number;
  private readonly found = new Set<number>();
  private readonly pickOrder: HuntOrderStep[] = [];
  private readonly wrongPicks: HuntPick[] = [];
  private readonly declared: boolean[] = [];
  private won = false;
  private closed = false;

  constructor(params: HuntParams, allowRetry: boolean) {
    this.params = params;
    this.allowRetry = allowRetry;
    this.required = params.slots.filter((s) => s.isTarget && !s.broken).length;
  }

  get isWon(): boolean {
    return this.won;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  /** Lần chạm nhiễu cộng lần nộp thiếu. */
  get wrongAttempts(): number {
    return this.wrongPicks.length + this.declared.filter((ok) => !ok).length;
  }

  /** Số đích cần tìm (không tính ô hỏng). */
  get requiredFoundCount(): number {
    return this.required;
  }

  /** Chỉ số ô đã tìm thấy, theo thứ tự tìm. */
  getFoundSlots(): readonly number[] {
    return [...this.found];
  }

  /** Mọi lần chạm hợp lệ theo thứ tự (đích lẫn nhiễu). */
  getOrder(): readonly HuntOrderStep[] {
    return this.pickOrder.map((step) => ({ ...step }));
  }

  /** Các lần chạm nhầm ký hiệu nhiễu theo thứ tự. */
  getCommissions(): readonly HuntPick[] {
    return this.wrongPicks.map((pick) => ({ ...pick }));
  }

  /** Kết quả từng lần nộp (`true` = nộp đủ). */
  getDeclarations(): readonly boolean[] {
    return [...this.declared];
  }

  reset(): void {
    this.found.clear();
    this.pickOrder.length = 0;
    this.wrongPicks.length = 0;
    this.declared.length = 0;
    this.won = false;
    this.closed = false;
  }

  private get isOpen(): boolean {
    return !(this.won || this.closed);
  }

  validate(action: GameAction): ActionResult {
    if (!this.isOpen) {
      return ACTION_IGNORED;
    }
    if (action.type === "tap_symbol") {
      const payload = parseTap(action);
      return payload ? this.validateTap(payload.slotIndex) : ACTION_IGNORED;
    }
    if (action.type === "commit_declare") {
      return this.found.size >= this.required
        ? ACTION_LEVEL_CELEBRATE
        : ACTION_RETRY;
    }
    return ACTION_IGNORED;
  }

  private validateTap(slotIndex: number): ActionResult {
    if (this.found.has(slotIndex)) {
      return ACTION_IGNORED;
    }
    const slot = this.params.slots[slotIndex];
    if (!slot || slot.broken) {
      return ACTION_IGNORED;
    }
    if (!slot.isTarget) {
      return ACTION_RETRY;
    }
    const completes = this.found.size + 1 >= this.required;
    return completes && this.params.finishMode === "auto"
      ? ACTION_LEVEL_CELEBRATE
      : ACTION_CORRECT;
  }

  commit(action: GameAction): void {
    if (!this.isOpen) {
      return;
    }
    if (action.type === "tap_symbol") {
      const payload = parseTap(action);
      if (payload) {
        this.commitTap(payload.slotIndex);
      }
    } else if (action.type === "commit_declare") {
      this.commitDeclare();
    }
  }

  private commitTap(slotIndex: number): void {
    if (this.found.has(slotIndex)) {
      return;
    }
    const slot = this.params.slots[slotIndex];
    if (!slot || slot.broken) {
      return;
    }
    this.pickOrder.push({
      slotIndex,
      symbolId: slot.symbolId,
      isTarget: slot.isTarget,
    });
    if (slot.isTarget) {
      this.found.add(slotIndex);
      if (
        this.params.finishMode === "auto" &&
        this.found.size >= this.required
      ) {
        this.won = true;
      }
      return;
    }
    this.wrongPicks.push({ slotIndex, symbolId: slot.symbolId });
    if (!this.allowRetry) {
      this.closed = true;
    }
  }

  private commitDeclare(): void {
    const complete = this.found.size >= this.required;
    this.declared.push(complete);
    if (complete) {
      this.won = true;
    } else if (!this.allowRetry) {
      this.closed = true;
    }
  }
}

export const SELECT_VARIANTS = [
  "single",
  "multi",
  "multi-confirm",
  "scene",
] as const;
export type SelectVariant = (typeof SELECT_VARIANTS)[number];

// --- Biến thể `scene` kiểu tìm điểm khác biệt (GT-025) ---
// Nằm cùng file với `SelectPrimitive` là lựa chọn tổ chức, không phải để né cổng: tách file
// thì vẫn chỉ vào chunk nạp lười. Ca âm của `entry-weight-bytes` (fixture import tĩnh
// `select-primitive.ts`) khẳng định đúng MỘT vi phạm, nên tách file thì phải sửa kỳ vọng đó.

export type SpotSide = "left" | "right";

/**
 * Biến thể `scene` kiểu tìm điểm khác biệt (GT-025): hai bức tranh trái/phải, mỗi lựa chọn có
 * hai địa chỉ (`left:<id>` và `right:<id>`), một điểm khác biệt nối một vật trái với một vật
 * phải. Chạm đúng một trong hai vật là tìm thấy; chạm bất kỳ vật nào khác (kể cả id lạ) là sai.
 * Adapter đã lọc điểm khác biệt hợp lệ của vòng (bỏ cặp có tài sản hỏng) và tính sẵn
 * `requiredFoundCount` (legacy: `min(target_count, số khác biệt hợp lệ)`).
 */
export const SpotSchema = z
  .object({
    differences: z
      .array(
        z.object({
          id: z.string().min(1),
          leftId: z.string().min(1),
          rightId: z.string().min(1),
        })
      )
      .min(1),
    requiredFoundCount: z.number().int().min(1),
  })
  .superRefine((params, ctx) => {
    if (params.requiredFoundCount > params.differences.length) {
      ctx.addIssue({
        code: "custom",
        path: ["requiredFoundCount"],
        message:
          "requiredFoundCount lớn hơn số điểm khác biệt — không thắng được.",
      });
    }
    const ids = params.differences.map((d) => d.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["differences"],
        message: "id điểm khác biệt trùng nhau.",
      });
    }
    if (countReachable(params.differences) < params.requiredFoundCount) {
      ctx.addIssue({
        code: "custom",
        path: ["differences"],
        message:
          "Điểm khác biệt trùng cả vật trái lẫn vật phải với điểm trước nó thì không chạm tới được — không đủ requiredFoundCount.",
      });
    }
  });

/**
 * Số điểm khác biệt chạm tới được: chạm một vật (có phía) chỉ trúng điểm ĐẦU TIÊN mang vật đó,
 * nên điểm có `leftId` lẫn `rightId` đều đã thuộc điểm đứng trước thì không bao giờ tìm thấy.
 */
function countReachable(
  differences: readonly {
    readonly id: string;
    readonly leftId: string;
    readonly rightId: string;
  }[]
): number {
  const firstByLeft = new Map<string, number>();
  const firstByRight = new Map<string, number>();
  for (const [index, d] of differences.entries()) {
    if (!firstByLeft.has(d.leftId)) {
      firstByLeft.set(d.leftId, index);
    }
    if (!firstByRight.has(d.rightId)) {
      firstByRight.set(d.rightId, index);
    }
  }
  return differences.filter(
    (d, index) =>
      firstByLeft.get(d.leftId) === index ||
      firstByRight.get(d.rightId) === index
  ).length;
}

export type SpotParams = z.output<typeof SpotSchema>;

const SPOT_ACTIONS: ReadonlySet<string> = new Set([
  "tap_object",
  "select_item",
]);

interface Target {
  readonly id: string;
  readonly side: SpotSide | undefined;
}

/** `left:`/`right:` ở đầu id ghi đè phía khai trong `side`. */
function parseTarget(raw: string, side: SpotSide | undefined): Target {
  if (raw.startsWith("left:")) {
    return { id: raw.slice(5), side: "left" };
  }
  if (raw.startsWith("right:")) {
    return { id: raw.slice(6), side: "right" };
  }
  return { id: raw, side };
}

/** Đọc đích chạm: `object_id` rồi `item_id` (không nhảy sang `item_id` khi `object_id` có mặt). */
function readTarget(action: GameAction): Target | null {
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const raw: string | number | boolean | object | null | undefined =
    Reflect.get(data, "object_id") ?? Reflect.get(data, "item_id");
  if (typeof raw !== "string") {
    return null;
  }
  const side: string | number | boolean | object | null | undefined =
    Reflect.get(data, "side");
  return parseTarget(
    raw,
    side === "left" || side === "right" ? side : undefined
  );
}

export class SpotRules {
  private readonly found = new Set<string>();
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: SpotParams;
  private readonly allowRetry: boolean;

  constructor(params: SpotParams, allowRetry: boolean) {
    this.params = params;
    this.allowRetry = allowRetry;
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

  /** Id các điểm khác biệt đã tìm thấy. */
  getFoundIds(): readonly string[] {
    return [...this.found];
  }

  reset(): void {
    this.found.clear();
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  private findDifference(
    target: Target
  ): SpotParams["differences"][number] | undefined {
    const diffs = this.params.differences;
    if (target.side === "left") {
      return diffs.find((d) => d.leftId === target.id);
    }
    if (target.side === "right") {
      return diffs.find((d) => d.rightId === target.id);
    }
    return diffs.find((d) => d.leftId === target.id || d.rightId === target.id);
  }

  validate(action: GameAction): ActionResult {
    const target = SPOT_ACTIONS.has(action.type) ? readTarget(action) : null;
    if (!target) {
      return ACTION_IGNORED;
    }
    const diff = this.findDifference(target);
    if (diff && this.found.has(diff.id)) {
      return ACTION_IGNORED;
    }
    return diff ? ACTION_CORRECT : ACTION_RETRY;
  }

  commit(action: GameAction): void {
    if (!SPOT_ACTIONS.has(action.type)) {
      return;
    }
    const read = readTarget(action);
    if (!read) {
      return;
    }
    // Như legacy: `onTapObject` phân tích lại id đã tách tiền tố một lần nữa.
    const target = parseTarget(read.id, read.side);
    const diff = this.findDifference(target);
    if (!diff) {
      this.wrongCount += 1;
      if (!this.allowRetry) {
        this.closed = true;
      }
      return;
    }
    if (this.found.has(diff.id)) {
      return;
    }
    this.found.add(diff.id);
    if (this.found.size >= this.params.requiredFoundCount) {
      this.won = true;
    }
  }
}

const optionSchema = z.object({
  id: z.string().min(1),
  isCorrect: z.boolean(),
  /** Biến thể `scene`: vật ẩn sau lớp phủ, phải `reveal_object` để lộ (GT-022). */
  hidden: z.boolean().optional(),
});

/**
 * Hành động hỏi thêm manh mối: hợp lệ (không có phản hồi đúng/sai) khi mang đúng id/chỉ số,
 * bị bỏ qua khi không; KHÔNG đổi trạng thái chọn (GT-009 `reveal_clue`/`toggle_eliminate`,
 * GT-010 `look_up_rule`, GT-011 `inspect_cell`).
 */
/** Mọi hành động chọn/xác nhận của `select`; probe không được trùng (sẽ chặn lần chọn). */
const CHOICE_ACTIONS: ReadonlySet<string> = new Set([
  "tap_option",
  "select_item",
  "toggle_item",
  "submit_selection",
  "tap_object",
  "reveal_object",
  "select_value",
]);

const probeSchema = z.object({
  actionType: z.string().min(1),
  /** Khoá trong `data` chứa id/chỉ số; vắng = chính `data` là id (GT-010). */
  key: z.string().min(1).optional(),
  kind: z.enum(["id", "index"]),
  /** `kind: "id"`: các id hợp lệ. */
  ids: z.array(z.string().min(1)).default([]),
  /** `kind: "index"`: chỉ số nguyên hợp lệ nằm trong [0, count). */
  count: z.number().int().min(0).default(0),
});

type ParsedProbe = z.output<typeof probeSchema>;

/** Hợp đồng tham số của primitive `select` (spec: tham số kiểm tra bằng hợp đồng). */
/** `spot`/`hunt` chỉ dùng với biến thể `scene`, không đi cùng `options` và không đi cùng nhau. */
function refineSceneKind(
  params: {
    readonly variant: SelectVariant;
    readonly options: readonly z.output<typeof optionSchema>[];
    readonly spot?: SpotParams;
    readonly hunt?: HuntParams;
  },
  ctx: z.RefinementCtx
): void {
  if (
    params.variant !== "scene" ||
    params.options.length > 0 ||
    (params.spot && params.hunt)
  ) {
    ctx.addIssue({
      code: "custom",
      path: [params.spot ? "spot" : "hunt"],
      message:
        "spot/hunt chỉ dùng với biến thể 'scene', không đi cùng options và không đi cùng nhau.",
    });
  }
}

export const SelectParamsSchema = z
  .object({
    variant: z.enum(SELECT_VARIANTS),
    /** Bắt buộc (>= 1) trừ khi dùng `spot`, vì `spot` tự mang các điểm khác biệt. */
    options: z.array(optionSchema).default([]),
    selectionRule: z.enum(["all_matching", "exact_count"]).optional(),
    requiredSelectCount: z.number().int().min(1).optional(),
    /** `false`: một lần chọn sai đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
    /**
     * `item` (mặc định): chọn bằng `select_item`/`tap_option` với `item_id`.
     * `value` (GT-010, chỉ biến thể `single`): chọn bằng `select_value` mang `data` là số,
     * id lựa chọn là chính số đó dạng chuỗi; số lạ hay không phải số đều tính là chọn sai.
     */
    answerStyle: z.enum(["item", "value"]).default("item"),
    probes: z.array(probeSchema).default([]),
    /** Biến thể `scene` kiểu tìm điểm khác biệt hai bức tranh (GT-025); thay `options`. */
    spot: SpotSchema.optional(),
    /** Biến thể `scene` kiểu tìm hết đích trên bảng ký hiệu (GT-037); thay `options`. */
    hunt: HuntSchema.optional(),
  })
  .superRefine((params, ctx) => {
    if (params.spot || params.hunt) {
      refineSceneKind(params, ctx);
      return;
    }
    if (params.options.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Cần ít nhất một lựa chọn.",
      });
    }
    const ids = new Set<string>();
    for (const option of params.options) {
      if (ids.has(option.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: `id trùng: '${option.id}'.`,
        });
      }
      ids.add(option.id);
    }
    const correct = params.options.filter((o) => o.isCorrect).length;
    if (correct === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Không có lựa chọn đúng nào — màn không thắng được.",
      });
    }
    if (params.variant === "single" && correct !== 1) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: `Biến thể 'single' cần đúng 1 lựa chọn đúng (có ${correct}).`,
      });
    }
    if (params.answerStyle === "value" && params.variant !== "single") {
      ctx.addIssue({
        code: "custom",
        path: ["answerStyle"],
        message: "answerStyle 'value' chỉ dùng với biến thể 'single'.",
      });
    }
    if (
      params.answerStyle === "value" &&
      params.options.some((o) => String(Number(o.id)) !== o.id)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message:
          "answerStyle 'value': id lựa chọn phải là số dạng chuỗi chuẩn (String(số)), không thì không chọn được.",
      });
    }
    for (const probe of params.probes) {
      if (CHOICE_ACTIONS.has(probe.actionType)) {
        ctx.addIssue({
          code: "custom",
          path: ["probes"],
          message: `probe '${probe.actionType}' trùng hành động chọn — sẽ nuốt mất lần chọn.`,
        });
      }
    }
    if (
      params.requiredSelectCount !== undefined &&
      params.selectionRule !== "exact_count"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["requiredSelectCount"],
        message:
          "requiredSelectCount chỉ dùng với selectionRule 'exact_count'.",
      });
    }
  });

export type SelectParams = z.input<typeof SelectParamsSchema>;
type ParsedSelectParams = z.output<typeof SelectParamsSchema>;

const SELECT_ACTIONS = new Set(["tap_option", "select_item"]);
const SCENE_ACTIONS = new Set(["tap_object", "select_item"]);
const REVEAL_ACTION = "reveal_object";
const VALUE_ACTION = "select_value";

/**
 * Primitive `select`: thuần headless (không Canvas, không đồng hồ, không RNG).
 * Dùng chung `SelectionMechanic` của `play-rules`, nên cùng luật với session legacy.
 *
 * Hành động: `select_item`/`tap_option` (chọn), `toggle_item` (bật/tắt, biến thể đa),
 * `submit_selection` (xác nhận, chỉ `multi-confirm`), `tap_object` (cảnh nhiều vật),
 * `reveal_object` (cảnh: lộ vật ẩn, chưa tính là tìm thấy).
 */
export class SelectPrimitive {
  readonly params: ParsedSelectParams;
  private readonly mechanic: SelectionMechanic;
  private readonly spot: SpotRules | null;
  private readonly huntRules: HuntRules | null;
  private readonly found = new Set<string>();
  private readonly revealed = new Set<string>();
  private won = false;
  private closed = false;
  private wrongCount = 0;

  constructor(params: SelectParams) {
    this.params = SelectParamsSchema.parse(params);
    this.spot = this.params.spot
      ? new SpotRules(this.params.spot, this.params.allowRetry)
      : null;
    this.huntRules = this.params.hunt
      ? new HuntRules(this.params.hunt, this.params.allowRetry)
      : null;
    this.mechanic = new SelectionMechanic({
      mode: this.params.variant === "single" ? "single" : "multi",
      selectionRule: this.params.selectionRule,
      requiredSelectCount: this.params.requiredSelectCount,
    });
  }

  get variant(): SelectVariant {
    return this.params.variant;
  }

  get isClosed(): boolean {
    if (this.huntRules) {
      return this.huntRules.isClosed;
    }
    return this.spot ? this.spot.isClosed : this.closed;
  }

  get wrongAttempts(): number {
    if (this.huntRules) {
      return this.huntRules.wrongAttempts;
    }
    return this.spot ? this.spot.wrongAttempts : this.wrongCount;
  }

  /** Luật tìm-hết-đích (chỉ có khi khai `hunt`): trạng thái nội bộ cho test và adapter. */
  get hunt(): HuntRules | null {
    return this.huntRules;
  }

  getSelectedIds(): readonly string[] {
    if (this.huntRules) {
      return this.huntRules.getFoundSlots().map(String);
    }
    if (this.spot) {
      return this.spot.getFoundIds();
    }
    return this.params.variant === "scene"
      ? Array.from(this.found)
      : this.mechanic.getSelectedIds();
  }

  reset(): void {
    this.spot?.reset();
    this.huntRules?.reset();
    this.mechanic.reset();
    this.found.clear();
    this.revealed.clear();
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  private hasOption(id: string | null): id is string {
    return id !== null && this.params.options.some((o) => o.id === id);
  }

  /** Bước 2 pipeline: kiểm tra thuần. */
  validateAction(action: GameAction): ActionResult {
    if (this.isWon || this.isClosed) {
      return ACTION_IGNORED;
    }
    if (this.huntRules) {
      return this.huntRules.validate(action);
    }
    if (this.spot) {
      return this.spot.validate(action);
    }
    const probe = this.findProbe(action);
    if (probe) {
      return this.probeHits(probe, action) ? ACTION_QUIET_OK : ACTION_IGNORED;
    }
    switch (this.params.variant) {
      case "single":
        if (this.params.answerStyle === "value") {
          return this.validateValue(action);
        }
        return SELECT_ACTIONS.has(action.type)
          ? this.mechanic.validate(action, this.params.options)
          : ACTION_IGNORED;
      case "multi":
      case "multi-confirm":
        return this.validateMulti(action);
      case "scene":
        return this.validateScene(action);
      default:
        return ACTION_IGNORED;
    }
  }

  private findProbe(action: GameAction): ParsedProbe | undefined {
    return this.params.probes.find((p) => p.actionType === action.type);
  }

  private probeHits(probe: ParsedProbe, action: GameAction): boolean {
    const raw =
      probe.key === undefined ? action.data : this.field(action, probe.key);
    if (probe.kind === "index") {
      return (
        typeof raw === "number" &&
        Number.isInteger(raw) &&
        raw >= 0 &&
        raw < probe.count
      );
    }
    return typeof raw === "string" && probe.ids.includes(raw);
  }

  private field(action: GameAction, key: string): string | number | undefined {
    return readRawString(action, key) ?? readRawNumber(action, key);
  }

  /** `select_value` mang số: đúng thì CORRECT, mọi trường hợp khác (kể cả không phải số) là RETRY. */
  private validateValue(action: GameAction): ActionResult {
    if (action.type !== VALUE_ACTION) {
      return ACTION_IGNORED;
    }
    const option = this.valueOption(action);
    return option?.isCorrect ? ACTION_CORRECT : ACTION_RETRY;
  }

  private valueOption(
    action: GameAction
  ): ParsedSelectParams["options"][number] | undefined {
    return typeof action.data === "number"
      ? this.params.options.find((o) => o.id === String(action.data))
      : undefined;
  }

  private commitValue(action: GameAction): void {
    if (action.type !== VALUE_ACTION || typeof action.data !== "number") {
      return;
    }
    const option = this.valueOption(action);
    if (option?.isCorrect) {
      this.mechanic.select(option.id);
      this.won = true;
      return;
    }
    this.noteWrong();
  }

  private validateMulti(action: GameAction): ActionResult {
    if (action.type === "toggle_item") {
      return this.hasOption(readDataString(action, "item_id"))
        ? ACTION_QUIET_OK
        : ACTION_IGNORED;
    }
    const isSubmit = action.type === "submit_selection";
    if (isSubmit && this.params.variant !== "multi-confirm") {
      return ACTION_IGNORED;
    }
    if (!(isSubmit || SELECT_ACTIONS.has(action.type))) {
      return ACTION_IGNORED;
    }
    return this.mechanic.validate(action, this.params.options, this.rule());
  }

  private validateScene(action: GameAction): ActionResult {
    const id = readDataString(action, "item_id");
    if (action.type === REVEAL_ACTION) {
      return this.canReveal(id) ? ACTION_CORRECT : ACTION_IGNORED;
    }
    if (!SCENE_ACTIONS.has(action.type)) {
      return ACTION_IGNORED;
    }
    const option = this.params.options.find((o) => o.id === id);
    if (!option || this.found.has(option.id)) {
      return ACTION_IGNORED;
    }
    return option.isCorrect ? ACTION_CORRECT : ACTION_RETRY;
  }

  /** Bước 3 pipeline: ghi trạng thái. Gọi sau `validateAction`, kể cả khi sai. */
  commit(action: GameAction): void {
    if (this.isWon || this.isClosed) {
      return;
    }
    if (this.huntRules) {
      this.huntRules.commit(action);
      return;
    }
    if (this.spot) {
      this.spot.commit(action);
      return;
    }
    if (this.findProbe(action)) {
      return;
    }
    if (this.params.answerStyle === "value") {
      this.commitValue(action);
      return;
    }
    const id = readDataString(action, "item_id");
    if (this.params.variant === "scene") {
      this.commitScene(action, id);
      return;
    }
    if (action.type === "submit_selection") {
      this.commitSubmit();
      return;
    }
    if (!this.hasOption(id)) {
      return;
    }
    if (action.type === "toggle_item") {
      this.mechanic.toggle(id);
      if (this.params.variant === "multi" && this.selectionMatches()) {
        this.won = true;
      }
      return;
    }
    if (!SELECT_ACTIONS.has(action.type)) {
      return;
    }
    this.mechanic.select(id);
    const correct = this.params.options.find((o) => o.id === id)?.isCorrect;
    if (this.params.variant === "single" && correct === false) {
      this.noteWrong();
    }
    if (
      (this.params.variant === "multi" || this.params.variant === "single") &&
      this.selectionMatches()
    ) {
      this.won = true;
    }
  }

  private commitSubmit(): void {
    if (this.params.variant !== "multi-confirm") {
      return;
    }
    if (this.mechanic.isSelectionComplete(this.params.options, this.rule())) {
      this.won = true;
      return;
    }
    this.noteWrong();
  }

  /** Vật ẩn chưa lộ (cùng luật `validateRevealObject` của GT-022). */
  private canReveal(id: string | null): id is string {
    return (
      id !== null &&
      !this.revealed.has(id) &&
      this.params.options.some((o) => o.id === id && o.hidden === true)
    );
  }

  private commitScene(action: GameAction, id: string | null): void {
    if (action.type === REVEAL_ACTION) {
      if (this.canReveal(id)) {
        this.revealed.add(id);
      }
      return;
    }
    if (!(SCENE_ACTIONS.has(action.type) && id)) {
      return;
    }
    const option = this.params.options.find((o) => o.id === id);
    if (!option || this.found.has(id)) {
      return;
    }
    if (option.isCorrect) {
      this.found.add(id);
      if (this.selectionMatches()) {
        this.won = true;
      }
      return;
    }
    this.noteWrong();
  }

  private noteWrong(): void {
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  private rule(): {
    selectionRule?: SelectionCompletionRule;
    requiredSelectCount?: number;
  } {
    return {
      selectionRule: this.params.selectionRule,
      requiredSelectCount: this.params.requiredSelectCount,
    };
  }

  /** Điều kiện thắng của phiên: đã thắng (chấp nhận xong, khớp cả quy tắc nộp). */
  checkWinCondition(): boolean {
    return this.isWon;
  }

  /** Tập đã chọn/đã tìm khớp đáp án (chưa tính bước xác nhận). */
  private selectionMatches(): boolean {
    if (this.closed) {
      return false;
    }
    if (this.params.variant === "scene") {
      return this.params.options
        .filter((o) => o.isCorrect)
        .every((o) => this.found.has(o.id));
    }
    return this.mechanic.isSelectionComplete(this.params.options, this.rule());
  }

  get isWon(): boolean {
    if (this.huntRules) {
      return this.huntRules.isWon;
    }
    return this.spot ? this.spot.isWon : this.won;
  }

  /**
   * Pipeline đầy đủ cho input đã là `GameAction`: bỏ qua khi đã thắng/đóng,
   * validate, rồi commit vô điều kiện (cùng `runActionPipeline` của kernel).
   */
  dispatch(action: GameAction): ActionResult {
    if (this.isWon || this.isClosed) {
      return ACTION_IGNORED;
    }
    const verdict = this.validateAction(action);
    this.commit(action);
    return verdict;
  }
}
