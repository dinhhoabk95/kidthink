import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { FlashRules, FlashSchema } from "./flash-rules.js";
import { GoNoGoRules, GoNoGoSchema } from "./go-rules.js";
import { SwitchRules, SwitchSchema } from "./switch-rules.js";
import type { TimingRules } from "./timing-rules.js";

export const TIMING_VARIANTS = [
  "flash-recall",
  "go-no-go",
  "rule-switch",
] as const;
export type TimingVariant = (typeof TIMING_VARIANTS)[number];

/** Hợp đồng tham số của primitive `timing`, phân biệt theo `variant`. */
export const TimingParamsSchema = z.union([
  FlashSchema,
  GoNoGoSchema,
  SwitchSchema,
]);

export type TimingParams = z.input<typeof TimingParamsSchema>;
type ParsedTimingParams = z.output<typeof TimingParamsSchema>;

function buildRules(params: ParsedTimingParams): TimingRules {
  switch (params.variant) {
    case "flash-recall":
      return new FlashRules(params);
    case "go-no-go":
      return new GoNoGoRules(params);
    case "rule-switch":
      return new SwitchRules(params);
    default:
      return params satisfies never;
  }
}

/**
 * Primitive `timing`: thuần headless (không Canvas, không đồng hồ, không RNG). Thời gian do bên
 * ngoài đẩy vào qua `tick(deltaMs)`, giống `pair/flip-cards`; thứ tự lượt/vật là việc của
 * adapter. Dùng `FlashTimer` (chớp nhớ), `InhibitionSystem` (go/no-go) và `RuleSystem` (đổi
 * luật) của `play-rules`.
 *
 * Hành động: `flash-recall` nhận `start_flash`, `replay_flash`, `select_value` (số);
 * `go-no-go` nhận `start_trials`, `tap_stimulus`/`tap_card`/`select_item`,
 * `pass`/`skip`/`confirm_nogo`; `rule-switch` nhận `select_item`/`tap_card` `{ item_id }`.
 *
 * Lệch có chủ đích so với legacy (action legacy không bao giờ sinh): xem `FlashRules.commit`.
 */
export class TimingPrimitive {
  readonly params: ParsedTimingParams;
  private readonly rules: TimingRules;

  constructor(params: TimingParams) {
    this.params = TimingParamsSchema.parse(params);
    this.rules = buildRules(this.params);
  }

  get variant(): TimingVariant {
    return this.params.variant;
  }

  get isWon(): boolean {
    return this.rules.isWon;
  }

  get isClosed(): boolean {
    return this.rules.isClosed;
  }

  get wrongAttempts(): number {
    return this.rules.wrongAttempts;
  }

  /** Luật chớp nhớ (`flash-recall`); biến thể khác -> `null`. */
  get flash(): FlashRules | null {
    return this.rules instanceof FlashRules ? this.rules : null;
  }

  /** Luật go/no-go; biến thể khác -> `null`. */
  get goNoGo(): GoNoGoRules | null {
    return this.rules instanceof GoNoGoRules ? this.rules : null;
  }

  /** Luật đổi luật; biến thể khác -> `null`. */
  get ruleSwitch(): SwitchRules | null {
    return this.rules instanceof SwitchRules ? this.rules : null;
  }

  reset(): void {
    this.rules.reset();
  }

  /** Đẩy thời gian đã trôi qua (ms). Trả phán quyết của lượt vừa hết giờ (`go-no-go`). */
  tick(deltaMs: number): ActionResult | null {
    return this.rules.tick(deltaMs);
  }

  isAcceptingInput(): boolean {
    return this.rules.isAcceptingInput();
  }

  /** Bước 2 pipeline: kiểm tra thuần. */
  validateAction(action: GameAction): ActionResult {
    return this.rules.isAcceptingInput()
      ? this.rules.validate(action)
      : ACTION_IGNORED;
  }

  /** Bước 3 pipeline: ghi trạng thái. Gọi sau `validateAction`, kể cả khi sai. */
  commit(action: GameAction): void {
    if (this.rules.isAcceptingInput()) {
      this.rules.commit(action);
    }
  }

  checkWinCondition(): boolean {
    return this.rules.isWon;
  }

  /** Pipeline đầy đủ cho input đã là `GameAction` (cùng `runActionPipeline`). */
  dispatch(action: GameAction): ActionResult {
    if (!this.rules.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    const verdict = this.rules.validate(action);
    this.rules.commit(action);
    return verdict;
  }
}
