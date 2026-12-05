import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { BuildRules, BuildSchema } from "./build-rules.js";
import { FillRules, FillSchema } from "./fill-rules.js";
import type { GridRules } from "./grid-rule-rules.js";
import { MotifRules, MotifSchema } from "./motif-rules.js";
import { SymmetryRules, SymmetrySchema } from "./symmetry-rules.js";
import { WeaveRules, WeaveSchema } from "./weave-rules.js";

export const GRID_RULE_VARIANTS = [
  "fill",
  "pattern",
  "symmetry",
  "build",
] as const;
export type GridRuleVariant = (typeof GRID_RULE_VARIANTS)[number];

/**
 * Hợp đồng tham số của primitive `grid-rule`. `pattern` có hai luật (`rule: "motif"` xâu dãy
 * lặp, `rule: "weave"` lưới dệt): mỗi luật là một nhánh riêng của hợp.
 */
export const GridRuleParamsSchema = z.union([
  FillSchema,
  MotifSchema,
  WeaveSchema,
  SymmetrySchema,
  BuildSchema,
]);

export type GridRuleParams = z.input<typeof GridRuleParamsSchema>;
type ParsedGridRuleParams = z.output<typeof GridRuleParamsSchema>;

function buildRules(params: ParsedGridRuleParams): GridRules {
  switch (params.variant) {
    case "fill":
      return new FillRules(params);
    case "symmetry":
      return new SymmetryRules(params);
    case "build":
      return new BuildRules(params);
    case "pattern":
      return params.rule === "motif"
        ? new MotifRules(params)
        : new WeaveRules(params);
    default:
      return params satisfies never;
  }
}

/**
 * Primitive `grid-rule`: thuần headless (không Canvas, không đồng hồ, không RNG; thời gian do
 * bên ngoài đẩy vào qua `tick`, thứ tự bày và lời giải là việc của adapter). Dùng
 * `constraint-system` (fill), `rule-detection-system` (pattern/motif), `mirror-system`
 * (symmetry) và `isometric-system` (build) của `play-rules`.
 *
 * Hành động: `fill` nhận `fill_cell`/`move_cell`/`clear_cell`; `pattern/motif` nhận
 * `select_palette`/`place_element`/`remove_element`/`clear_track`/`submit_creation`;
 * `pattern/weave` nhận `select_palette`/`place_yarn`/`remove_yarn`; `symmetry` nhận
 * `place_item`/`drop_item`/`tap_tap_item`; `build` nhận `select_option`/`rotate_model`.
 *
 * Lệch có chủ đích so với legacy (action legacy không bao giờ sinh): `motif`/`weave` từ chối
 * hạt/sợi ngoài bảng màu và chỉ số ô không nguyên (legacy chấp nhận id lạ trong payload).
 */
export class GridRulePrimitive {
  readonly params: ParsedGridRuleParams;
  private readonly rules: GridRules;

  constructor(params: GridRuleParams) {
    this.params = GridRuleParamsSchema.parse(params);
    this.rules = buildRules(this.params);
  }

  get variant(): GridRuleVariant {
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

  /** Luật `fill`; biến thể khác -> `null`. */
  get fill(): FillRules | null {
    return this.rules instanceof FillRules ? this.rules : null;
  }

  /** Luật `pattern/motif`; khác -> `null`. */
  get motif(): MotifRules | null {
    return this.rules instanceof MotifRules ? this.rules : null;
  }

  /** Luật `pattern/weave`; khác -> `null`. */
  get weave(): WeaveRules | null {
    return this.rules instanceof WeaveRules ? this.rules : null;
  }

  /** Luật `symmetry`; khác -> `null`. */
  get symmetry(): SymmetryRules | null {
    return this.rules instanceof SymmetryRules ? this.rules : null;
  }

  /** Luật `build`; khác -> `null`. */
  get build(): BuildRules | null {
    return this.rules instanceof BuildRules ? this.rules : null;
  }

  reset(): void {
    this.rules.reset();
  }

  /** Đẩy thời gian đã trôi qua (ms); `symmetry` (đặt sai tự gỡ) và `build` (chọn sai tự bỏ chọn) dùng. */
  tick(deltaMs: number): void {
    this.rules.tick(deltaMs);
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
