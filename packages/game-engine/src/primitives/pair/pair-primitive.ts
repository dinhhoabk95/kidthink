import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { FlipRules, FlipSchema } from "./flip-rules.js";
import { MatchRules, MatchSchema } from "./match-rules.js";
import type { PairRules } from "./pair-rules.js";

export const PAIR_VARIANTS = ["match", "flip-cards"] as const;
export type PairVariant = (typeof PAIR_VARIANTS)[number];

function unique(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}

/** Hợp đồng tham số của primitive `pair`, phân biệt theo `variant`. */
export const PairParamsSchema = z
  .discriminatedUnion("variant", [MatchSchema, FlipSchema])
  .superRefine((params, ctx) => {
    if (params.variant === "match") {
      if (
        !(
          unique(params.pairs.map((p) => p.id)) &&
          unique(params.pairs.map((p) => p.leftId)) &&
          unique(params.pairs.map((p) => p.rightId))
        )
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["pairs"],
          message: "id cặp, id vật trái và id vật phải đều phải khác nhau.",
        });
      }
      return;
    }
    const ids = params.cards.map((c) => c.id);
    if (!unique(ids)) {
      ctx.addIssue({
        code: "custom",
        path: ["cards"],
        message: "id thẻ trùng nhau.",
      });
    }
    const perKey = new Map<string, number>();
    for (const card of params.cards) {
      perKey.set(card.pairKey, (perKey.get(card.pairKey) ?? 0) + 1);
    }
    if ([...perKey.values()].some((n) => n !== 2)) {
      ctx.addIssue({
        code: "custom",
        path: ["cards"],
        message:
          "Mỗi pairKey phải có đúng hai thẻ (không thì có thẻ lẻ, màn không thắng được).",
      });
    }
  });

export type PairParams = z.input<typeof PairParamsSchema>;
type ParsedPairParams = z.output<typeof PairParamsSchema>;

/**
 * Primitive `pair`: thuần headless (không Canvas, không đồng hồ, không RNG; thời gian do bên
 * ngoài đẩy vào qua `tick`, thứ tự bày thẻ là việc của adapter). `match` (nối trái-phải) dùng
 * `PairingMechanic`, `flip-cards` (lật thẻ nhớ) dùng `CardSystem` của `play-rules`.
 *
 * Hành động: `match` nhận `match_pair { left_item_id, right_item_id }`; `flip-cards` nhận
 * `tap_card`/`flip_card { card_id }`. Phán quyết `ACTION_IGNORED` khi chưa nhận input.
 *
 * Lệch có chủ đích so với legacy (action legacy không bao giờ sinh): `GT-020` ghi `commit`
 * cả khi đang xem trước thẻ (shell chặn bằng `isAcceptingInput` nên không tới), primitive bỏ qua.
 */
export class PairPrimitive {
  readonly params: ParsedPairParams;
  private readonly rules: PairRules;
  private readonly matchRules: MatchRules | null;
  private readonly flipRules: FlipRules | null;

  constructor(params: PairParams) {
    this.params = PairParamsSchema.parse(params);
    if (this.params.variant === "match") {
      this.matchRules = new MatchRules(this.params);
      this.flipRules = null;
      this.rules = this.matchRules;
    } else {
      this.flipRules = new FlipRules(this.params);
      this.matchRules = null;
      this.rules = this.flipRules;
    }
  }

  get variant(): PairVariant {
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

  get matchCount(): number {
    return this.rules.getMatchCount();
  }

  /** `match`: vật trái đã ghép -> vật phải; `flip-cards`: rỗng. */
  getMatchedPairs(): ReadonlyMap<string, string> {
    return this.matchRules?.getMatchedPairs() ?? new Map();
  }

  /** `flip-cards`: trạng thái một thẻ; `match`: luôn `undefined`. */
  getCardState(id: string): "face_down" | "face_up" | "matched" | undefined {
    return this.flipRules?.getCardState(id);
  }

  get isPeeking(): boolean {
    return this.flipRules?.isPeeking ?? false;
  }

  reset(): void {
    this.rules.reset();
  }

  /** Đẩy thời gian đã trôi qua (ms): hết xem trước, úp lại cặp lệch (`flip-cards`). */
  tick(deltaMs: number): void {
    this.rules.tick(deltaMs);
  }

  /** Giống `isAcceptingInput` của session legacy. */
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
