import type { AgeProfile } from "@mindkid/shared/age-bands";
import {
  type MaxChoicesByProfile,
  PRIMITIVE_IDS,
  type PrimitiveId,
  type PrimitiveSpec,
  type VariantSpec,
  type VariantStatus,
} from "./types.js";

/**
 * Catalog chín primitive. CHỈ là dữ liệu: file này KHÔNG import mã primitive
 * (nạp lười qua `loader.ts`), nên đưa vào điểm vào client không kéo primitive theo.
 *
 * Tuổi đề xuất và trần lựa chọn là giá trị ĐỀ XUẤT kỹ thuật chưa có số đo sư phạm
 * (cần người chốt, ghi ở design "Ghi chú triển khai đợt C").
 */

const ZERO: MaxChoicesByProfile = {
  toddler: 0,
  "young-preschool": 0,
  "middle-preschool": 0,
  "pre-k": 0,
};

/** `[toddler, young, middle, pre-k]` -> bảng; 0 = chưa hỗ trợ. */
function caps(
  toddler: number,
  young: number,
  middle: number,
  preK: number
): MaxChoicesByProfile {
  return {
    ...ZERO,
    toddler,
    "young-preschool": young,
    "middle-preschool": middle,
    "pre-k": preK,
  };
}

function lowestSupported(maxChoices: MaxChoicesByProfile): AgeProfile {
  const order: readonly AgeProfile[] = [
    "toddler",
    "young-preschool",
    "middle-preschool",
    "pre-k",
  ];
  return order.find((p) => maxChoices[p] > 0) ?? "pre-k";
}

function variant(
  name: string,
  maxChoices: MaxChoicesByProfile,
  status: VariantStatus = "declared"
): VariantSpec {
  return { name, status, minProfile: lowestSupported(maxChoices), maxChoices };
}

export const PRIMITIVE_CATALOG: Readonly<Record<PrimitiveId, PrimitiveSpec>> = {
  place: {
    id: "place",
    variants: [
      variant("single-target", caps(2, 3, 4, 6), "implemented"),
      variant("groups", caps(0, 4, 6, 8), "implemented"),
      variant("slot", caps(0, 3, 5, 8), "implemented"),
      variant("valued", caps(0, 0, 5, 8), "implemented"),
      variant("remove", caps(0, 4, 6, 8), "implemented"),
    ],
  },
  select: {
    id: "select",
    variants: [
      variant("single", caps(3, 3, 5, 6), "implemented"),
      variant("multi", caps(0, 4, 6, 8), "implemented"),
      variant("multi-confirm", caps(0, 4, 6, 8), "implemented"),
      variant("scene", caps(0, 6, 8, 12), "implemented"),
    ],
  },
  "grid-rule": {
    id: "grid-rule",
    variants: [
      variant("fill", caps(0, 0, 4, 9), "implemented"),
      variant("pattern", caps(0, 0, 4, 9), "implemented"),
      variant("symmetry", caps(0, 0, 0, 9), "implemented"),
      variant("build", caps(0, 0, 4, 9), "implemented"),
    ],
  },
  sequence: {
    id: "sequence",
    variants: [
      variant("order", caps(0, 3, 4, 6), "implemented"),
      variant("maze", caps(0, 0, 4, 6), "implemented"),
      variant("command", caps(0, 0, 4, 6), "implemented"),
      variant("rhythm", caps(0, 3, 4, 6), "implemented"),
      variant("count", caps(0, 3, 5, 8), "implemented"),
    ],
  },
  timing: {
    id: "timing",
    variants: [
      variant("flash-recall", caps(0, 3, 4, 6), "implemented"),
      variant("go-no-go", caps(0, 0, 3, 4), "implemented"),
      variant("rule-switch", caps(0, 0, 0, 4), "implemented"),
    ],
  },
  dial: {
    id: "dial",
    variants: [
      variant("scale", caps(0, 0, 3, 5), "implemented"),
      variant("clock-hand", caps(0, 0, 0, 4), "implemented"),
      variant("rotate", caps(0, 0, 3, 4), "implemented"),
      variant("pour", caps(0, 0, 3, 4), "implemented"),
    ],
  },
  pair: {
    id: "pair",
    variants: [
      variant("match", caps(2, 3, 5, 6), "implemented"),
      variant("flip-cards", caps(0, 4, 6, 8), "implemented"),
    ],
  },
  stroke: {
    id: "stroke",
    variants: [
      variant("trace", caps(1, 1, 1, 1), "implemented"),
      variant("maze-stroke", caps(0, 0, 1, 1), "implemented"),
    ],
  },
  intro: {
    id: "intro",
    variants: [
      variant("storybook", caps(1, 1, 1, 1), "implemented"),
      variant("concept", caps(1, 1, 1, 1), "implemented"),
    ],
  },
};

export function listVariants(primitive: PrimitiveId): readonly string[] {
  return PRIMITIVE_CATALOG[primitive].variants.map((v) => v.name);
}

export function findVariant(
  primitive: PrimitiveId,
  name: string
): VariantSpec | null {
  return (
    PRIMITIVE_CATALOG[primitive].variants.find((v) => v.name === name) ?? null
  );
}

export function isPrimitiveId(value: string): value is PrimitiveId {
  return (PRIMITIVE_IDS as readonly string[]).includes(value);
}

export interface VariantIssue {
  readonly code: "unknown_primitive" | "unknown_variant";
  readonly message: string;
}

/**
 * Cổng nội dung: activity khai biến thể không thuộc primitive thì báo lỗi
 * (spec "Biến thể không hợp lệ"). Trả `null` khi hợp lệ.
 */
export function validateActivityVariant(
  primitive: string,
  variantName: string
): VariantIssue | null {
  if (!isPrimitiveId(primitive)) {
    return {
      code: "unknown_primitive",
      message: `Primitive '${primitive}' không có trong catalog (${PRIMITIVE_IDS.join(", ")}).`,
    };
  }
  if (!findVariant(primitive, variantName)) {
    return {
      code: "unknown_variant",
      message: `Biến thể '${variantName}' không thuộc primitive '${primitive}' (hợp lệ: ${listVariants(primitive).join(", ")}).`,
    };
  }
  return null;
}

/** Số lựa chọn tối đa mỗi màn của biến thể theo hồ sơ tuổi; 0 = không hỗ trợ. */
export function maxChoicesFor(
  primitive: PrimitiveId,
  variantName: string,
  profile: AgeProfile
): number {
  return findVariant(primitive, variantName)?.maxChoices[profile] ?? 0;
}
