import type { AgeProfile } from "@mindkid/shared/age-bands";

/** Chín primitive của catalog (spec `primitive-catalog`). */
export const PRIMITIVE_IDS = [
  "place",
  "select",
  "grid-rule",
  "sequence",
  "timing",
  "dial",
  "pair",
  "stroke",
  "intro",
] as const;

export type PrimitiveId = (typeof PRIMITIVE_IDS)[number];

/**
 * `implemented`: biến thể có mã chạy được và hợp đồng tham số chặn màn không thắng được. Test
 * tương đương TỪNG template legacy ghi riêng ở `legacy-map.ts` (`hasEquivalentTest`): có biến
 * thể `implemented` mà template legacy tương ứng vẫn chưa có test tương đương (vd. `intro`).
 * `declared`: mới khai trong catalog (tên, tuổi, trần lựa chọn); chưa có mã.
 */
export type VariantStatus = "implemented" | "declared";

/** Trần số lựa chọn mỗi màn theo hồ sơ tuổi; 0 = biến thể không hỗ trợ hồ sơ đó. */
export type MaxChoicesByProfile = Readonly<Record<AgeProfile, number>>;

export interface VariantSpec {
  readonly name: string;
  readonly status: VariantStatus;
  /** Hồ sơ tuổi thấp nhất khả thi (chỉ là đề xuất, không khoá nội dung). */
  readonly minProfile: AgeProfile;
  readonly maxChoices: MaxChoicesByProfile;
}

export interface PrimitiveSpec {
  readonly id: PrimitiveId;
  readonly variants: readonly VariantSpec[];
}

/** Biến thể bắt buộc của từng primitive (spec "Biến thể của từng primitive"). */
export const REQUIRED_VARIANTS: Readonly<
  Record<PrimitiveId, readonly string[]>
> = {
  place: ["single-target", "groups", "slot", "valued", "remove"],
  select: ["single", "multi", "multi-confirm", "scene"],
  "grid-rule": ["fill", "pattern", "symmetry", "build"],
  sequence: ["order", "maze", "command", "rhythm", "count"],
  timing: ["flash-recall", "go-no-go", "rule-switch"],
  dial: ["scale", "clock-hand", "rotate", "pour"],
  pair: ["match", "flip-cards"],
  stroke: ["trace", "maze-stroke"],
  intro: ["storybook", "concept"],
};
