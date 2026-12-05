import type { GameActionValue } from "../session/contract.js";

type PlainRecord = Record<string, GameActionValue>;

function isPlainRecord(value: GameActionValue): value is PlainRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Hợp nhất nội dung đã qua hợp đồng (Zod) với bản gốc:
 *
 * - Giá trị khai trong hợp đồng lấy từ bản đã parse, nên default được điền và
 *   kiểu được ép đúng.
 * - Khoá bản gốc có mà hợp đồng không khai (Zod mặc định xoá) được GIỮ lại, ở
 *   mọi độ sâu và theo chỉ số mảng — nếu không, chữ nhãn `options[].label` và
 *   `scaffolding` đang được vẽ thật sẽ mất.
 *
 * Thuần, không đột biến đầu vào.
 */
export function adoptParsedContent(
  raw: GameActionValue,
  parsed: GameActionValue
): GameActionValue {
  if (Array.isArray(raw) && Array.isArray(parsed)) {
    const rawItems: readonly GameActionValue[] = raw;
    return parsed.map((item: GameActionValue, index: number) =>
      adoptParsedContent(rawItems[index], item)
    );
  }
  if (isPlainRecord(raw) && isPlainRecord(parsed)) {
    const merged: PlainRecord = {};
    for (const key of Object.keys(raw)) {
      if (!(key in parsed)) {
        merged[key] = raw[key];
      }
    }
    for (const key of Object.keys(parsed)) {
      merged[key] = adoptParsedContent(raw[key], parsed[key]);
    }
    return merged;
  }
  return parsed;
}
