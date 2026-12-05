import type { GameAction } from "@mindkid/kernel";

/** Đọc một trường chuỗi từ `action.data` mà không dùng ép kiểu. */
export function readDataString(
  action: GameAction,
  ...keys: readonly string[]
): string | null {
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return null;
  }
  for (const key of keys) {
    const value = Reflect.get(data, key);
    if (typeof value === "string" && value.length > 0) {
      return value;
    }
  }
  return null;
}

/** Đọc một trường chuỗi (kể cả chuỗi rỗng) từ `action.data`; khác chuỗi -> `undefined`. */
export function readRawString(
  action: GameAction,
  key: string
): string | undefined {
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return undefined;
  }
  const value = Reflect.get(data, key);
  return typeof value === "string" ? value : undefined;
}

/** Đọc một trường số từ `action.data`; khác số -> `undefined`. */
export function readRawNumber(
  action: GameAction,
  key: string
): number | undefined {
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return undefined;
  }
  const value = Reflect.get(data, key);
  return typeof value === "number" ? value : undefined;
}
