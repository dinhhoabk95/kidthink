import type { GameAction } from "@mindkid/kernel";
import {
  expectSameTimedRun,
  type TimedLegacy,
  type TimedPrimitive,
  type TimedStep,
  tick,
} from "./parity-timed";

/**
 * Bộ sinh kịch bản ngẫu nhiên TẤT ĐỊNH cho test tương đương (6.2 lát 3): cùng hạt giống cho cùng
 * kịch bản, nên lỗi tái hiện được. Không dùng `Math.random`.
 */
export interface Rand {
  chance(probability: number): boolean;
  int(below: number): number;
  next(): number;
  pick<T>(items: readonly T[]): T;
}

export function makeRand(seed: number): Rand {
  // LCG số học (không toán tử bit): đủ cho kịch bản test, tất định theo hạt giống.
  let state = Math.abs(Math.trunc(seed)) % 4_294_967_296;
  const next = (): number => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
  return {
    next,
    int: (below) => Math.floor(next() * below),
    chance: (probability) => next() < probability,
    pick: <T>(items: readonly T[]): T => {
      const item = items[Math.floor(next() * items.length)];
      if (item === undefined) {
        throw new Error("pick từ danh sách rỗng");
      }
      return item;
    },
  };
}

export interface FuzzPair {
  readonly legacy: TimedLegacy;
  readonly primitive: TimedPrimitive;
  readonly compareState?: (where: string) => void;
}

/** Số bước mỗi kịch bản ngẫu nhiên. */
const FUZZ_STEPS = 28;

/**
 * Chạy `scripts` kịch bản ngẫu nhiên: mỗi bước là một action do `gen` sinh hoặc một bước thời
 * gian (có cả 0 và âm). `build(seed)` dựng cặp legacy/primitive mới cho mỗi kịch bản.
 */
export function fuzzSameRun(
  label: string,
  scripts: number,
  build: (seed: number, rand: Rand) => FuzzPair,
  gen: (rand: Rand) => GameAction,
  options: { readonly compareTickResult?: boolean } = {}
): void {
  for (let seed = 1; seed <= scripts; seed++) {
    const rand = makeRand(seed * 7919);
    const pair = build(seed, rand);
    const script: TimedStep[] = [];
    for (let i = 0; i < FUZZ_STEPS; i++) {
      script.push(
        rand.chance(0.2)
          ? tick(rand.pick([0, 1, 16, 400, 2000, -5]))
          : gen(rand)
      );
    }
    expectSameTimedRun(
      `${label} #${seed}`,
      pair.legacy,
      pair.primitive,
      script,
      pair.compareState,
      options
    );
  }
}
