import {
  getHydratedUnit,
  type HydratedLearningUnit,
} from "@mindkid/curriculum";

/**
 * Dựng unit có hoạt động mang `kind` lạ (client cũ / API mới hơn).
 * Không dùng ép kiểu: `Object.defineProperty` ghi đè `kind` lúc chạy nên
 * object vẫn mang kiểu hoạt động gốc (spread `{ ...first, kind: string }` sẽ lỗi TS2322).
 */
export function buildUnitWithUnknownKind(
  baseUnitKey: string,
  unknownKind: string
): HydratedLearningUnit {
  const base = getHydratedUnit(baseUnitKey);
  if (!base) {
    throw new Error(`Không tìm thấy unit mẫu ${baseUnitKey}`);
  }
  const [first, ...rest] = base.activities;
  if (!first) {
    throw new Error(`Unit ${baseUnitKey} không có hoạt động`);
  }
  const mutated = { ...first };
  Object.defineProperty(mutated, "kind", {
    value: unknownKind,
    enumerable: true,
  });
  return { ...base, activities: [mutated, ...rest] };
}
