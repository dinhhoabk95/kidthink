const HASH_MODULUS = 2_147_483_647;

/** Deterministic non-cryptographic string hash for stable fallback selection. */
export function stableHash(text: string): number {
  let hash = 0;
  for (const char of text) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % HASH_MODULUS;
  }
  return hash;
}
