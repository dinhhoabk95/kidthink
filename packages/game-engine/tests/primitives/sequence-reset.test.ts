import { describe, expect, it } from "vitest";
import { SequencePrimitive } from "#src/primitives/sequence/sequence-primitive";
import { act } from "./parity-harness";

/** `reset()` đưa mọi biến thể `sequence` về trạng thái đầu (legacy dựng lại session mỗi vòng). */
describe("sequence: reset() mở lại màn", () => {
  it("maze: xoá đường đã đi và mở lại màn đã thắng", () => {
    const p = new SequencePrimitive({
      variant: "maze",
      grid: {
        rows: 2,
        cols: 2,
        walls: [],
        start: { row: 0, col: 0 },
        goal: { row: 0, col: 1 },
      },
    });
    p.dispatch(act("draw_step", { row: 0, col: 1 }));
    expect(p.isWon).toBe(true);
    p.reset();
    expect(p.isWon).toBe(false);
    expect(p.maze?.rules.path).toEqual([{ row: 0, col: 0 }]);
    expect(p.isAcceptingInput()).toBe(true);
  });

  it("count và rhythm: xoá lựa chọn, bộ đếm và trạng thái thắng", () => {
    const count = new SequencePrimitive({
      variant: "count",
      step: 2,
      items: [{ id: "a" }, { id: "b" }],
      targetTotal: 4,
    });
    count.dispatch(act("tap_item", { item_id: "a" }));
    count.dispatch(act("submit_count", {}));
    expect(count.wrongAttempts).toBe(1);
    count.reset();
    expect(count.count?.getSelectedIds()).toEqual([]);
    expect(count.wrongAttempts).toBe(0);

    const rhythm = new SequencePrimitive({
      variant: "rhythm",
      instruments: [{ id: "a" }, { id: "b" }],
      pattern: ["a", "b", "a", "b"],
    });
    rhythm.dispatch(act("play_pattern", {}));
    rhythm.dispatch(act("tap_instrument", { instrument_id: "a" }));
    rhythm.reset();
    expect(rhythm.rhythm?.replaysUsed).toBe(0);
    expect(rhythm.rhythm?.isPlayingPattern).toBe(false);
    expect(rhythm.rhythm?.getSteps()).toEqual([]);
  });

  it("command: xoá hàng lệnh, đưa robot về đầu và dừng chạy", () => {
    const p = new SequencePrimitive({
      variant: "command",
      grid: { rows: 3, cols: 3 },
      start: { col: 0, row: 0, facing: "right" },
      goal: { col: 2, row: 0 },
      palette: ["forward"],
      maxCommands: 2,
    });
    p.dispatch(act("add_command", { command: "forward" }));
    p.dispatch(act("add_command", { command: "forward" }));
    p.dispatch(act("run_program", {}));
    p.tick(600);
    expect(p.command?.robotState.col).toBe(1);
    p.reset();
    expect(p.command?.queue).toEqual([]);
    expect(p.command?.isExecuting).toBe(false);
    expect(p.command?.robotState).toEqual({ col: 0, row: 0, facing: "right" });
  });
});
