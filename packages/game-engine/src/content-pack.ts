import { adoptParsedContent, type GameActionValue } from "@mindkid/kernel";
import { validateContentPack } from "./generated/template-registry.js";

type ContentPack = Record<string, GameActionValue>;

function isContentPack(value: GameActionValue): value is ContentPack {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Nội dung dùng để dựng session: bản đã qua hợp đồng Zod (kể cả giá trị mặc
 * định) hợp nhất với khoá bản gốc mà hợp đồng không khai (xem
 * `adoptParsedContent`). Nội dung không qua được hợp đồng trả nguyên bản gốc —
 * việc từ chối là của `GameEngine.load`, không phải của hàm này.
 */
export function resolveContentPack(
  templateCode: string,
  raw: ContentPack | null | undefined
): ContentPack | null | undefined {
  if (!isContentPack(raw)) {
    return raw;
  }
  const validation = validateContentPack(templateCode, raw);
  if (!validation.success) {
    return raw;
  }
  const parsed = validation.data;
  if (typeof parsed !== "object" || parsed === null) {
    return raw;
  }
  const merged = adoptParsedContent(raw, parsed);
  return isContentPack(merged) ? merged : raw;
}
