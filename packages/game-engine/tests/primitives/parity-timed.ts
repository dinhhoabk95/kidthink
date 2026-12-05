import type { ActionResult, GameAction } from "@mindkid/kernel";
import { expect } from "vitest";
import {
  type LegacyLike,
  legacyDispatch,
  type PrimitiveLike,
} from "./parity-harness";

/**
 * Harness có thời gian cho test tương đương legacy ↔ primitive (engine-kernel 6.2 lát 2): một
 * kịch bản trộn `GameAction` và bước thời gian `{ tick }`. Bước thời gian gọi `update(ms)` của
 * session legacy và `tick(ms)` của primitive cùng một lúc (primitive KHÔNG đọc đồng hồ).
 */

export interface TimedLegacy extends LegacyLike {
  /** GT-012/GT-026: shell đẩy `update(0)` khi cổng cử chỉ đóng (`core.ts` `advanceFrame`). */
  readonly holdsClockWhileInputClosed?: boolean;
  // biome-ignore lint/suspicious/noConfusingVoidType: `update()` của session legacy khai `void`
  update(deltaMs: number): ActionResult | null | void;
}

/**
 * Bước thời gian legacy như `GameEngine.advanceFrame` thật: session khai
 * `holdsClockWhileInputClosed` mà đã thôi nhận input thì nhận `update(0)`. Primitive vẫn nhận đủ
 * `deltaMs`: thời gian trôi sau khi đóng màn không được đổi gì quan sát được.
 */
function legacyFrame(
  legacy: TimedLegacy,
  deltaMs: number
  // biome-ignore lint/suspicious/noConfusingVoidType: `update()` của session legacy khai `void`
): ActionResult | null | void {
  const held =
    legacy.holdsClockWhileInputClosed === true && !legacy.isAcceptingInput();
  return legacy.update(held ? 0 : deltaMs);
}

export interface TimedPrimitive extends PrimitiveLike {
  // biome-ignore lint/suspicious/noConfusingVoidType: `tick()` của grid-rule không trả phán quyết
  tick(deltaMs: number): ActionResult | null | void;
}

export interface TickStep {
  readonly tick: number;
}

export type TimedStep = GameAction | TickStep;

export const tick = (ms: number): TickStep => ({ tick: ms });

function isTick(step: TimedStep): step is TickStep {
  return "tick" in step;
}

export interface TimedOptions {
  /** So giá trị `update()` của legacy với `tick()` của primitive (chỉ template trả phán quyết khi hết giờ). */
  readonly compareTickResult?: boolean;
}

export function expectSameTimedRun(
  label: string,
  legacy: TimedLegacy,
  primitive: TimedPrimitive,
  script: readonly TimedStep[],
  compareState?: (where: string) => void,
  options: TimedOptions = {}
): void {
  for (const [index, step] of script.entries()) {
    if (isTick(step)) {
      const where = `${label} bước ${index} tick ${step.tick}`;
      const expected = legacyFrame(legacy, step.tick) ?? null;
      const actual = primitive.tick(step.tick) ?? null;
      if (options.compareTickResult) {
        expect(actual, `${where} phán quyết hết giờ`).toEqual(expected);
      }
      expect(primitive.checkWinCondition(), `${where} thắng`).toBe(
        legacy.checkWinCondition()
      );
      compareState?.(where);
      continue;
    }
    const where = `${label} bước ${index} ${JSON.stringify(step)}`;
    const expected = legacyDispatch(legacy, step);
    const actual = primitive.dispatch(step);
    expect(actual, where).toEqual(expected);
    expect(primitive.checkWinCondition(), `${where} thắng`).toBe(
      legacy.checkWinCondition()
    );
    compareState?.(where);
  }
}
