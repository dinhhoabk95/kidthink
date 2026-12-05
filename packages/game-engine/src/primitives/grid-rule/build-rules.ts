import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  countHiddenCubes,
  hasNoFloatingCubes,
  isModelConnected,
  type RotationAngle,
} from "@mindkid/play-rules/systems/isometric-system";
import { z } from "zod";
import type { GridRules } from "./grid-rule-rules.js";

const ANGLES: readonly RotationAngle[] = [0, 90, 180, 270];

const cubeSchema = z.object({
  x: z.number().int().min(0).max(3),
  y: z.number().int().min(0).max(3),
  z: z.number().int().min(0).max(3),
  colorToken: z.string().min(1).optional(),
});

/**
 * Biến thể `build`: một mô hình khối (xếp trên lưới 4x4, tối đa 4 tầng) và một câu hỏi về nó
 * (đếm khối, nhìn từ trên, chọn mô hình giống); trẻ xoay mô hình rồi chọn phương án (GT-017).
 * Phương án đúng do adapter tính từ mô hình (`computeTopView`, `countHiddenCubes` của
 * `play-rules`); primitive chỉ giữ luật chọn + xoay. Xoay không phải câu trả lời.
 */
export const BuildSchema = z
  .object({
    variant: z.literal("build"),
    model: z.array(cubeSchema).min(1).max(10),
    options: z
      .array(z.object({ id: z.string().min(1), isCorrect: z.boolean() }))
      .min(2)
      .max(6),
    allowRotate: z.boolean().default(false),
    /** Góc nhìn mở đầu (do adapter chọn: legacy xoay sẵn ở câu đếm khối khi cho xoay). */
    initialRotation: z
      .union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)])
      .default(0),
    /** `false`: một lần chọn sai khoá việc chọn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
    /** Lựa chọn sai tự bỏ chọn sau chừng này ms (do `tick`; GT-017: 600), trừ khi đã khoá. */
    wrongFlashMs: z.number().int().min(1).default(600),
  })
  .superRefine((params, ctx) => {
    if (!isModelConnected(params.model)) {
      ctx.addIssue({
        code: "custom",
        path: ["model"],
        message: "Mô hình khối phải liên thông.",
      });
    }
    if (!hasNoFloatingCubes(params.model)) {
      ctx.addIssue({
        code: "custom",
        path: ["model"],
        message: "Mô hình khối không được có khối lơ lửng.",
      });
    }
    if (
      new Set(params.options.map((o) => o.id)).size !== params.options.length
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "id phương án trùng nhau.",
      });
    }
    if (!params.options.some((o) => o.isCorrect)) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Không phương án nào đúng: màn không thắng được.",
      });
    }
  });

export type BuildParams = z.output<typeof BuildSchema>;

export class BuildRules implements GridRules {
  private rotation: RotationAngle = 0;
  private selectedOptionId: string | null = null;
  private won = false;
  private locked = false;
  private wrongCount = 0;
  /** Thời gian còn lại trước khi bỏ chọn phương án sai (0 = không chờ). */
  private wrongRemainingMs = 0;

  private readonly params: BuildParams;

  constructor(params: BuildParams) {
    this.params = params;
    this.reset();
  }

  get isWon(): boolean {
    return this.won;
  }

  /** Đã khoá việc chọn sau một lần sai (`allowRetry = false`); xoay vẫn dùng được như legacy. */
  get isClosed(): boolean {
    return this.locked;
  }

  get wrongAttempts(): number {
    return this.wrongCount;
  }

  get currentRotation(): RotationAngle {
    return this.rotation;
  }

  get selected(): string | null {
    return this.selectedOptionId;
  }

  get hiddenCubeCount(): number {
    return countHiddenCubes(this.params.model, this.rotation);
  }

  reset(): void {
    this.rotation = this.params.initialRotation;
    this.selectedOptionId = null;
    this.won = false;
    this.locked = false;
    this.wrongCount = 0;
    this.wrongRemainingMs = 0;
  }

  isAcceptingInput(): boolean {
    return !this.won;
  }

  /** Hết nhịp sau một lần chọn sai: bỏ chọn (trừ khi đã khoá hoặc đã thắng), như GT-017. */
  tick(deltaMs: number): void {
    if (this.wrongRemainingMs <= 0) {
      return;
    }
    this.wrongRemainingMs = Math.max(
      0,
      this.wrongRemainingMs - Math.max(0, deltaMs)
    );
    if (this.wrongRemainingMs === 0 && !this.locked && !this.won) {
      this.selectedOptionId = null;
    }
  }

  validate(action: GameAction): ActionResult {
    if (action.type === "rotate_model") {
      return this.params.allowRotate ? ACTION_CORRECT : ACTION_IGNORED;
    }
    if (action.type !== "select_option") {
      return ACTION_IGNORED;
    }
    if (this.won || this.locked || typeof action.data !== "string") {
      return ACTION_IGNORED;
    }
    const option = this.params.options.find((o) => o.id === action.data);
    if (!option) {
      return ACTION_IGNORED;
    }
    return option.isCorrect ? ACTION_CORRECT : ACTION_RETRY;
  }

  commit(action: GameAction): void {
    if (action.type === "select_option" && typeof action.data === "string") {
      this.select(action.data);
    } else if (
      action.type === "rotate_model" &&
      (action.data === "cw" || action.data === "ccw")
    ) {
      this.rotate(action.data);
    }
  }

  private select(optionId: string): void {
    if (this.won || this.locked) {
      return;
    }
    const option = this.params.options.find((o) => o.id === optionId);
    if (!option) {
      return;
    }
    this.selectedOptionId = optionId;
    if (option.isCorrect) {
      this.wrongRemainingMs = 0;
      this.won = true;
      return;
    }
    this.wrongRemainingMs = this.params.wrongFlashMs;
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.locked = true;
    }
  }

  private rotate(direction: "cw" | "ccw"): void {
    if (!this.params.allowRotate) {
      return;
    }
    const index = ANGLES.indexOf(this.rotation);
    const next = direction === "cw" ? (index + 1) % 4 : (index + 3) % 4;
    this.rotation = ANGLES[next] ?? 0;
  }
}
