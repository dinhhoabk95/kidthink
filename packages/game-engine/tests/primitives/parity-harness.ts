import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
  runActionPipeline,
} from "@mindkid/kernel";
import { expect } from "vitest";

/**
 * Harness chung của test tương đương legacy ↔ primitive (engine-kernel 6.1): cùng chuỗi
 * `GameAction` đưa vào session legacy và primitive, so phán quyết và trạng thái từng bước.
 */

export interface LegacyLike {
  checkWinCondition(): boolean;
  isAcceptingInput(): boolean;
  validateAction(a: GameAction): ActionResult;
  commit(a: GameAction): void;
}

export interface PrimitiveLike {
  checkWinCondition(): boolean;
  dispatch(a: GameAction): ActionResult;
}

/**
 * `dispatch` thật của session legacy, bỏ bước `toAction` (input đã là action): màn đã đóng
 * (`!isAcceptingInput()`) thì trả `ACTION_IGNORED`, rồi `runActionPipeline` của kernel.
 */
export function legacyDispatch(
  session: LegacyLike,
  action: GameAction
): ActionResult {
  if (!session.isAcceptingInput()) {
    return ACTION_IGNORED;
  }
  return runActionPipeline(
    {
      checkWinCondition: () => session.checkWinCondition(),
      toAction: (input: GameAction) => input,
      validateAction: (a: GameAction) => session.validateAction(a),
      commit: (a: GameAction) => session.commit(a),
    },
    action
  );
}

/** `compareState` so trạng thái riêng của template sau mỗi bước (tuỳ chọn). */
export function expectSameRun(
  label: string,
  legacy: LegacyLike,
  primitive: PrimitiveLike,
  script: readonly GameAction[],
  compareState?: (where: string) => void
): void {
  for (const [index, action] of script.entries()) {
    const where = `${label} bước ${index} ${JSON.stringify(action)}`;
    const expected = legacyDispatch(legacy, action);
    const actual = primitive.dispatch(action);
    expect(actual, where).toEqual(expected);
    expect(primitive.checkWinCondition(), `${where} thắng`).toBe(
      legacy.checkWinCondition()
    );
    compareState?.(where);
  }
}

export function act(type: string, data: GameAction["data"]): GameAction {
  return { type, data };
}

export function required<T>(value: T | null | undefined, what: string): T {
  if (value === undefined || value === null) {
    throw new Error(`Thiếu ${what}`);
  }
  return value;
}

/** Hành động rác chung: loại lạ, thiếu payload, id lạ, `data` rỗng/null. */
export const JUNK: readonly GameAction[] = [
  act("khong_biet", { item_id: "x" }),
  act("select_item", {}),
  act("select_item", { item_id: "khong-co" }),
  act("select_item", null),
  act("toggle_item", { item_id: "khong-co" }),
  act("tap_option", undefined),
];
