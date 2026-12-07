/**
 * Câu hỏi gợi mở và kiểm tra lời dẫn an toàn theo 3 lứa tuổi
 * Mầm (3–4), Chồi (4–5), Lá (5–6), câu ngắn ≤ 12 tiếng, 0 từ phủ định.
 */

export type PreschoolAgeGroup = "mam" | "choi" | "la";

const WHITESPACE_SPLIT_RE = /\s+/;
const COMPOUND_VA_RE =
  /(?:^|\s)(?:và|vừa\s+\S+\s+vừa|cùng\s+với|đồng\s+thời)(?=\s|$|[,.!?])/i;
const FORBIDDEN_NEGATION_SUBSTRINGS = [
  "không",
  "đừng",
  "chớ",
  "never",
  "don't",
  "do not",
] as const;

export function resolvePreschoolAgeGroup(band?: string): PreschoolAgeGroup {
  if (band === "3-4") {
    return "mam";
  }
  if (band === "5-6" || band === "4-6") {
    return "la";
  }
  return "choi";
}

export function countPromptWords(text: string): number {
  return text.trim().split(WHITESPACE_SPLIT_RE).filter(Boolean).length;
}

export function isChildSafePrompt(
  text: string,
  opts?: { readonly forbidConjunctionVa?: boolean }
): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 4 || trimmed.length > 80) {
    return false;
  }
  if (countPromptWords(trimmed) > 12) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  for (const banned of FORBIDDEN_NEGATION_SUBSTRINGS) {
    if (lower.includes(banned)) {
      return false;
    }
  }
  if (opts?.forbidConjunctionVa && COMPOUND_VA_RE.test(trimmed)) {
    return false;
  }
  return true;
}

export function sanitizeChildPrompt(
  candidate: string,
  fallback: string,
  opts?: { readonly forbidConjunctionVa?: boolean }
): string {
  const normalized = candidate.trim().replace(/\bsố\s+không\b/gi, "số 0");
  if (isChildSafePrompt(normalized, opts)) {
    return normalized;
  }
  const safeFallback = fallback.trim().replace(/\bsố\s+không\b/gi, "số 0");
  if (isChildSafePrompt(safeFallback, opts)) {
    return safeFallback;
  }
  return "Bé thử chạm chọn đáp án đúng nhé!";
}

export function pickAgeBandPrompt(
  band: string | undefined,
  variants: Readonly<Record<PreschoolAgeGroup, string>>,
  fallback: string,
  opts?: { readonly forbidConjunctionVa?: boolean }
): string {
  const group = resolvePreschoolAgeGroup(band);
  return sanitizeChildPrompt(variants[group], fallback, opts);
}
