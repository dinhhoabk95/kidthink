/**
 * Xáo trộn tất định (seed -> cùng kết quả khi SSR, hydrate và test) để bố cục khởi đầu
 * của trò chơi không lộ đáp án.
 */

const MODULUS = 4_294_967_296;

function hashSeed(seed: string): number {
  let hash = 2_166_136_261;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % MODULUS;
  }
  return hash;
}

// LCG (Numerical Recipes); tích tối đa ~7e15 < 2^53 nên số học double chính xác.
function createRandom(seed: string): () => number {
  let state = hashSeed(seed);
  return (): number => {
    state = (state * 1_664_525 + 1_013_904_223) % MODULUS;
    return state / MODULUS;
  };
}

function shuffleOnce<T>(items: readonly T[], seed: string): T[] {
  const random = createRandom(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const current = result[i];
    const other = result[j];
    if (current !== undefined && other !== undefined) {
      result[i] = other;
      result[j] = current;
    }
  }
  return result;
}

function sameOrder<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

export interface SeededShuffleOptions<T> {
  /** Trả true nếu bố cục này lộ đáp án (ngoài trường hợp trùng thứ tự gốc / đảo ngược). */
  readonly isRevealing?: (arranged: readonly T[]) => boolean;
}

/**
 * Xáo trộn tất định, loại bỏ thứ tự gốc, thứ tự đảo ngược (khi >= 3 phần tử)
 * và mọi bố cục `isRevealing`. Thử lại tối đa 32 lần rồi xoay vòng một bước.
 */
export function seededShuffle<T>(
  items: readonly T[],
  seed: string,
  options: SeededShuffleOptions<T> = {}
): T[] {
  if (items.length < 2) {
    return [...items];
  }
  const mirror = [...items].reverse();
  const isRevealing = (arranged: readonly T[]): boolean =>
    sameOrder(arranged, items) ||
    (items.length > 2 && sameOrder(arranged, mirror)) ||
    options.isRevealing?.(arranged) === true;

  for (let attempt = 0; attempt < 32; attempt++) {
    const candidate = shuffleOnce(items, `${seed}#${attempt}`);
    if (!isRevealing(candidate)) {
      return candidate;
    }
  }
  const [first, ...rest] = items;
  return first === undefined ? [...items] : [...rest, first];
}
