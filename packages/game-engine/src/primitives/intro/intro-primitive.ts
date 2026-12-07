import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { ConceptRules } from "./concept-rules.js";
import { ConceptSchema } from "./concept-step-helpers.js";
import type { IntroVoice } from "./intro-voice.js";

export const INTRO_VARIANTS = ["storybook", "concept"] as const;
export type IntroVariant = (typeof INTRO_VARIANTS)[number];

const MAX_PAGES = 12;

/**
 * Biến thể `storybook`: sổ truyện tuyến tính, mỗi trang là một bước `present` (chạm để lật,
 * nghe lại, quay lại trang trước). CÁCH HIỂU của tác giả: spec chỉ nêu tên "sổ truyện"; hành vi
 * lấy từ bước `present` của GT-000 (xem design "đợt G").
 */
const StorybookSchema = z
  .object({
    variant: z.literal("storybook"),
    pages: z
      .array(z.object({ id: z.string().min(1) }))
      .min(1)
      .max(MAX_PAGES),
  })
  .superRefine((params, ctx) => {
    const ids = params.pages.map((p) => p.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["pages"],
        message: "id trang trùng nhau.",
      });
    }
  });

/** Hợp đồng tham số của primitive `intro`, phân biệt theo `variant`. */
export const IntroParamsSchema = z.union([StorybookSchema, ConceptSchema]);

export type IntroParams = z.input<typeof IntroParamsSchema>;
type ParsedIntroParams = z.output<typeof IntroParamsSchema>;

/** Thứ chạy lúc chơi, không thuộc nội dung: cổng giọng đọc inject. */
export interface IntroOptions {
  /** Mặc định `NO_VOICE`: không có giọng, input không bao giờ bị khoá chờ đọc. */
  readonly voice?: IntroVoice;
}

function buildRules(
  params: ParsedIntroParams,
  options: IntroOptions
): ConceptRules {
  switch (params.variant) {
    case "storybook":
      return new ConceptRules({
        steps: params.pages.map((page) => ({
          action: "present",
          targetId: page.id,
        })),
        startStep: 0,
        requiresReintro: false,
        voice: options.voice,
      });
    case "concept":
      return new ConceptRules({ ...params, voice: options.voice });
    default:
      return params satisfies never;
  }
}

/**
 * Primitive `intro`: thuần headless (không Canvas, không đồng hồ, không giọng đọc). Giọng đọc,
 * thẻ hình, nút "Tiếp tục" và việc chờ đọc xong mới cho chạm là việc của adapter/render:
 * primitive chỉ nhận action đã quy ra ý định.
 *
 * Hành động: mọi action đều đọc `data`: `intent` `prev`/`replay`/`advance`; `item_id`/`asset_id`
 * (chọn vật ở `recognise`/`recall`); `source_id` + `target_id` (nối ở `link`). `type` của action
 * không có tác dụng (giống legacy).
 */
export class IntroPrimitive {
  readonly params: ParsedIntroParams;
  private readonly rules: ConceptRules;

  constructor(params: IntroParams, options: IntroOptions = {}) {
    this.params = IntroParamsSchema.parse(params);
    this.rules = buildRules(this.params, options);
  }

  get variant(): IntroVariant {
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

  /** Luật chuỗi bước (cả `storybook` lẫn `concept`). */
  get steps(): ConceptRules {
    return this.rules;
  }

  reset(): void {
    this.rules.reset();
  }

  /**
   * Một nhịp thời gian: chạy bước tiến bị hoãn sau câu trả lời `recall` sai, rồi tính thời gian
   * chờ câu hỏi đọc xong (quá trần thì tự mở khoá). Không có luật thời gian nào khác.
   */
  tick(deltaMs: number): null {
    this.rules.tick(deltaMs);
    return null;
  }

  /** `false` khi đang chờ bước tiến bị hoãn hoặc câu hỏi của bước còn đọc (`BR-E000-12`). */
  isAcceptingInput(): boolean {
    return this.rules.isAcceptingInput();
  }

  /** Chạm vào thẻ present/echo -> action (nghe lại khi chưa đọc xong, `BR-E000-14`); `null` = nuốt. */
  cardTapAction(): GameAction | null {
    return this.rules.cardTapAction();
  }

  /** Nút Tiếp/Quay lại/Nghe lại (cử chỉ `commit`) -> action. */
  commitGestureAction(intent?: string): GameAction {
    return this.rules.commitGestureAction(intent);
  }

  /** Trẻ bấm Loa: đọc lại thẻ hoặc câu hỏi của bước. */
  replayStepVoice(): void {
    this.rules.replayStepVoice();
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
    return this.rules.checkWin();
  }

  /** Pipeline đầy đủ cho input đã là `GameAction` (cùng `runActionPipeline`, kể cả chặn khi đã thắng). */
  dispatch(action: GameAction): ActionResult {
    if (!this.rules.isAcceptingInput() || this.rules.checkWin()) {
      return ACTION_IGNORED;
    }
    const verdict = this.rules.validate(action);
    this.rules.commit(action);
    return verdict;
  }
}
