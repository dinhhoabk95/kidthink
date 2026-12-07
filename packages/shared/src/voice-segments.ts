const ZERO_WIDTH_RE = /(?:\u200B|\u200C|\u200D|\uFEFF)/g;
const MULTI_SPACE_RE = /\s+/g;
const NON_RATIO_PAREN_RE = /\s*\((?!\s*\d{1,3}\s*\/\s*\d{1,3}\s*\))[^)]*\)/g;
const SENTENCE_SPLIT_RE = /(?<=[!?])\s+|(?<=\.)\s+|;+/g;
const CLAUSE_SPLIT_RE = /[,:]+/g;
const CONJUNCTION_SPLIT_RE = /\s+(?:rồi|và|để|nhưng)\s+/iu;
const TRAILING_DOTS_RE = /\.+$/;
const TRAILING_PUNCT_RE = /[.!?]+$/;

const CLAUSE_SPLIT_WORD_LIMIT = 12;
const HARD_WORD_LIMIT = 18;

interface CarrierRule {
  readonly pattern: RegExp;
  readonly build: (match: RegExpExecArray) => readonly string[];
}

function cleanCapture(raw: string | undefined): string {
  return (raw ?? "").trim().replace(TRAILING_PUNCT_RE, "").trim();
}

const CARRIER_RULES: readonly CarrierRule[] = [
  {
    pattern: /^b[eé]\s+bỏ\s+các\s+(.+?)\s+vào\s+(.+?)\s+nh[eé][.!?]*$/iu,
    build: (m) => ["Bỏ", cleanCapture(m[1]), "vào", cleanCapture(m[2])],
  },
  {
    pattern:
      /^(?:tinh\s+mắt\s+)?chạm\s+(.+?)\s*,\s*bỏ\s+qua\s+(.+?)\s+nh[eé][.!?]*$/iu,
    build: (m) => ["Chạm", cleanCapture(m[1]), "bỏ qua", cleanCapture(m[2])],
  },
  {
    pattern:
      /^(?:đố\s+b[eé]\s+tìm|b[eé]\s+thử\s+chọn|b[eé]\s+rà\s+kỹ\s+tìm)\s+tất\s+cả\s+(?:các\s+)?(.+?)\s+(?:nh[eé]|xem)[.!?]*$/iu,
    build: (m) => ["Tìm tất cả", cleanCapture(m[1])],
  },
  {
    pattern: /^đố\s+b[eé]\s+tìm\s+lại\s+(.+?)\s+nh[eé][.!?]*$/iu,
    build: (m) => ["Tìm", cleanCapture(m[1])],
  },
  {
    pattern:
      /^(?:đố\s+b[eé]\s+tìm|b[eé]\s+lắng\s+tai\s+nghe\s+rồi\s+tìm)\s+(.+?)\s+nh[eé][.!?]*$/iu,
    build: (m) => ["Tìm", cleanCapture(m[1])],
  },
  {
    pattern:
      /^(?:đố\s+b[eé]|b[eé]\s+cùng)\s+khám\s+phá\s+(.+?)\s+nh[eé][.!?]*$/iu,
    build: (m) => ["Khám phá", cleanCapture(m[1])],
  },
  {
    pattern: /^đây\s+là\s+(.+?)[.!?]*$/iu,
    build: (m) => ["Đây là", cleanCapture(m[1])],
  },
  {
    pattern: /^đâu\s+là\s+(.+?)(?:\s+nhỉ)?[.!?]*$/iu,
    build: (m) => ["Đâu là", cleanCapture(m[1])],
  },
  {
    pattern: /^b[eé]\s+nhớ\s+xem\s+đâu\s+là\s+(.+?)\s+nh[eé][.!?]*$/iu,
    build: (m) => ["Đâu là", cleanCapture(m[1])],
  },
  {
    pattern: /^đố\s+b[eé]\s+chỉ\s+đúng\s+(.+?)\s+nào[.!?]*$/iu,
    build: (m) => ["Chọn", cleanCapture(m[1])],
  },
  {
    pattern: /^b[eé]\s+chạm\s+thử\s+vào\s+(.+?)\s+nh[eé][.!?]*$/iu,
    build: (m) => ["Chạm", cleanCapture(m[1])],
  },
  {
    pattern:
      /^b[eé]\s+(?:đọc\s+cùng|nói\s+theo)\s+cô\s+nh[eé]\s*:\s*(.+?)[.!?]*$/iu,
    build: (m) => [cleanCapture(m[1])],
  },
  {
    pattern: /^b[eé]\s+hãy\s+chọn\s+(?:đúng\s+)?(.+?)\s+nh[eé][.!?]*$/iu,
    build: (m) => ["Chọn", cleanCapture(m[1])],
  },
  {
    pattern: /^b[eé]\s+hãy\s+chỉ\s+cho\s+cô\s+(.+?)\s+nh[eé][.!?]*$/iu,
    build: (m) => ["Chọn", cleanCapture(m[1])],
  },
];

function countWords(text: string): number {
  return text.split(MULTI_SPACE_RE).filter((w) => w.length > 0).length;
}

function finalizeSegment(segment: string): string {
  return segment.trim().replace(TRAILING_DOTS_RE, "").trim();
}

function splitOversizedClause(clause: string): readonly string[] {
  if (countWords(clause) <= HARD_WORD_LIMIT) {
    return [clause];
  }
  const byConjunction = clause
    .split(CONJUNCTION_SPLIT_RE)
    .map(finalizeSegment)
    .filter((s) => s.length > 0);
  const parts = byConjunction.length > 1 ? byConjunction : [clause];
  const out: string[] = [];
  for (const part of parts) {
    const words = part.split(MULTI_SPACE_RE).filter((w) => w.length > 0);
    if (words.length <= HARD_WORD_LIMIT) {
      out.push(part);
      continue;
    }
    const mid = Math.ceil(words.length / 2);
    out.push(words.slice(0, mid).join(" "));
    out.push(words.slice(mid).join(" "));
  }
  return out;
}

function decomposeSentence(sentence: string): readonly string[] {
  const cleaned = sentence.trim().replace(TRAILING_DOTS_RE, "").trim();
  if (cleaned.length === 0) {
    return [];
  }

  for (const rule of CARRIER_RULES) {
    const match = rule.pattern.exec(cleaned);
    if (match) {
      return rule
        .build(match)
        .map(finalizeSegment)
        .filter((s) => s.length > 0)
        .flatMap(splitOversizedClause);
    }
  }

  if (countWords(cleaned) > CLAUSE_SPLIT_WORD_LIMIT) {
    const subClauses = cleaned
      .split(CLAUSE_SPLIT_RE)
      .map(finalizeSegment)
      .filter((s) => s.length > 0);
    if (subClauses.length > 1) {
      return subClauses.flatMap(splitOversizedClause);
    }
  }

  return splitOversizedClause(cleaned);
}

function stripNonRatioParentheticals(input: string): string {
  let current = input;
  for (let i = 0; i < 4; i++) {
    const next = current.replace(NON_RATIO_PAREN_RE, " ");
    if (next === current) {
      break;
    }
    current = next;
  }
  return current;
}

/**
 * Tách câu thoại dài hoặc câu khung lặp thành các đoạn ngắn có nghĩa để dùng
 * chung clip mp3 trong kho giọng (`BR-PNR-05`).
 */
export function decomposeVoiceText(raw: string): readonly string[] {
  const withoutParens = stripNonRatioParentheticals(
    raw.normalize("NFC").replace(ZERO_WIDTH_RE, "")
  );
  const cleaned = withoutParens.replace(MULTI_SPACE_RE, " ").trim();

  if (cleaned.length === 0) {
    return [];
  }

  const sentences = cleaned
    .split(SENTENCE_SPLIT_RE)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const segments: string[] = [];
  for (const sentence of sentences) {
    for (const part of decomposeSentence(sentence)) {
      if (part.length > 0) {
        segments.push(part);
      }
    }
  }
  return segments;
}
