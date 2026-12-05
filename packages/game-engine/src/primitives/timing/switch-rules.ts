import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  type RuleDefinition,
  RuleSystem,
} from "@mindkid/play-rules/systems/rule-system";
import { z } from "zod";
import type { TimingRules } from "./timing-rules.js";

const DIMENSIONS = ["color", "shape", "size"] as const;

const itemSchema = z.object({
  id: z.string().min(1),
  color: z.string(),
  shape: z.string(),
  size: z.string().optional(),
});

const ruleSchema = z.object({
  id: z.string().min(1),
  dimension: z.enum(DIMENSIONS),
  targetValue: z.string(),
});

type SwitchItem = z.output<typeof itemSchema>;
type SwitchRule = z.output<typeof ruleSchema>;

function matches(rule: SwitchRule, item: SwitchItem): boolean {
  return item[rule.dimension] === rule.targetValue;
}

/**
 * Biến thể `rule-switch`: luật chọn (theo màu, hình hay cỡ) đổi sau mỗi `switchAfterTrials`
 * lần chọn đúng; lúc báo đổi luật (`signalDurationMs`) chưa nhận chạm (GT-027). Thắng khi
 * chọn đúng `rules.length * switchAfterTrials` lần.
 */
export const SwitchSchema = z
  .object({
    variant: z.literal("rule-switch"),
    rules: z.array(ruleSchema).min(2).max(4),
    items: z.array(itemSchema).min(2).max(12),
    switchAfterTrials: z.number().int().min(1).max(6).default(2),
    signalDurationMs: z.number().int().min(500).max(4000).default(2000),
    /** `false`: một lần chọn sai đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    if (new Set(params.items.map((i) => i.id)).size !== params.items.length) {
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: "id vật trùng nhau.",
      });
    }
    if (new Set(params.rules.map((r) => r.id)).size !== params.rules.length) {
      ctx.addIssue({
        code: "custom",
        path: ["rules"],
        message: "id luật trùng nhau.",
      });
    }
    // Mỗi luật được dùng đúng `switchAfterTrials` lần: thiếu vật khớp thì kẹt ở luật đó.
    params.rules.forEach((rule, index) => {
      if (!params.items.some((item) => matches(rule, item))) {
        ctx.addIssue({
          code: "custom",
          path: ["rules", index],
          message: `Không vật nào khớp luật '${rule.id}': màn không thắng được.`,
        });
      }
    });
  });

export type SwitchParams = z.output<typeof SwitchSchema>;

/** `item_id`, rồi `id`; khác chuỗi -> `undefined` (như legacy `extractGT027ItemId`). */
function readItemId(data: GameAction["data"]): string | undefined {
  if (typeof data !== "object" || data === null) {
    return undefined;
  }
  const itemId = Reflect.get(data, "item_id");
  if (typeof itemId === "string") {
    return itemId;
  }
  const id = Reflect.get(data, "id");
  return typeof id === "string" ? id : undefined;
}

const PICK_ACTIONS: ReadonlySet<string> = new Set(["select_item", "tap_card"]);

export class SwitchRules implements TimingRules {
  private system: RuleSystem<SwitchItem>;
  private successCount = 0;
  private closed = false;
  private wrongCount = 0;
  /** Vật đã chọn đúng trong luật hiện tại (xoá khi đổi luật), như trạng thái `correct` của GT-027. */
  private readonly pickedInRule = new Set<string>();

  private readonly params: SwitchParams;

  constructor(params: SwitchParams) {
    this.params = params;
    this.system = this.buildSystem();
  }

  private buildSystem(): RuleSystem<SwitchItem> {
    const rules: RuleDefinition<SwitchItem>[] = this.params.rules.map((r) => ({
      id: r.id,
      name: r.id,
      description: r.id,
      signalText: r.id,
      validator: (item: SwitchItem) => matches(r, item),
    }));
    return new RuleSystem<SwitchItem>({
      rules,
      switchAfterTrials: this.params.switchAfterTrials,
      signalDurationMs: this.params.signalDurationMs,
    });
  }

  /** Số lần chọn đúng cần để thắng. */
  get targetTotal(): number {
    return this.params.rules.length * this.params.switchAfterTrials;
  }

  get isWon(): boolean {
    return !this.closed && this.successCount >= this.targetTotal;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  get wrongAttempts(): number {
    return this.wrongCount;
  }

  get successfulTrials(): number {
    return this.successCount;
  }

  get isSignaling(): boolean {
    return this.system.isSignaling();
  }

  get activeRuleId(): string {
    return this.system.getActiveRule().id;
  }

  get totalSwitches(): number {
    return this.system.getTotalSwitches();
  }

  reset(): void {
    this.system = this.buildSystem();
    this.successCount = 0;
    this.closed = false;
    this.wrongCount = 0;
    this.pickedInRule.clear();
  }

  isAcceptingInput(): boolean {
    return !(this.isWon || this.closed || this.system.isSignaling());
  }

  /**
   * Chạm lại vật đã chọn đúng trong luật hiện tại chỉ được nhận khi không còn vật đúng nào
   * khác chưa chọn (`toAction` của GT-027 không sinh action trong trường hợp ngược lại): trẻ
   * không thắng được bằng cách chạm mãi một thẻ.
   */
  private isRepeatBlocked(item: SwitchItem): boolean {
    if (!this.pickedInRule.has(item.id)) {
      return false;
    }
    const rule = this.system.getActiveRule();
    return this.params.items.some(
      (other) => !this.pickedInRule.has(other.id) && rule.validator(other)
    );
  }

  private findItem(action: GameAction): SwitchItem | undefined {
    if (!PICK_ACTIONS.has(action.type)) {
      return undefined;
    }
    const itemId = readItemId(action.data);
    const item =
      itemId === undefined
        ? undefined
        : this.params.items.find((i) => i.id === itemId);
    return item && !this.isRepeatBlocked(item) ? item : undefined;
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    const item = this.findItem(action);
    if (!item) {
      return ACTION_IGNORED;
    }
    return this.system.getActiveRule().validator(item)
      ? ACTION_CORRECT
      : ACTION_RETRY;
  }

  commit(action: GameAction): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    const item = this.findItem(action);
    if (!item) {
      return;
    }
    const result = this.system.evaluate(item);
    if (result.valid) {
      this.successCount += 1;
      if (result.triggeredSwitch) {
        this.pickedInRule.clear();
      } else {
        this.pickedInRule.add(item.id);
      }
      return;
    }
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  tick(deltaMs: number): ActionResult | null {
    this.system.tick(deltaMs);
    return null;
  }
}
