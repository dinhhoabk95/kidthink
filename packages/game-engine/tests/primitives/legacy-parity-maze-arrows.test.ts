import type { GameAction } from "@mindkid/kernel";
import {
  canMove,
  cellTowards,
  type MazeCell,
  type MazeSide,
} from "@mindkid/play-rules/systems/maze-system";
import { describe, expect, it } from "vitest";
import { SequencePrimitive } from "#src/primitives/sequence/sequence-primitive";
import { findDrawableRoute } from "#src/primitives/stroke/maze-rules";
import { StrokePrimitive } from "#src/primitives/stroke/stroke-primitive";
import { GT013_FIXTURES } from "#src/templates/GT-013/fixtures";
import { GT013Session } from "#src/templates/GT-013/session";
import type {
  GT013Content,
  GT013Difficulty,
} from "#src/templates/GT-013/template";
import { fuzzSameRun, makeRand, type Rand } from "./parity-fuzz";
import { act, JUNK, required } from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương 6.2 lát 4: `sequence/maze` ≡ GT-013 chế độ `arrows` (cùng `MazeRules` với
 * `stroke/maze-stroke`, chế độ `draw`; test của `draw` nằm ở `legacy-parity-stroke.test.ts`).
 * Cùng chuỗi `GameAction` + bước thời gian vào session legacy (đường `dispatch` thật, kể cả chặn
 * khi `checkWinCondition`) và primitive, so từng bước phán quyết + thắng + trạng thái nội bộ
 * (đường đã đi, nhận input, đóng màn), cả `allow_retry` true/false. Luật của legacy KHÔNG đọc
 * `input_mode` (chỉ `toAction` đọc), nên mọi action chạy ở cả hai chế độ: test chạy MỌI loại
 * action ở cả hai `input_mode` và đòi `sequence/maze` ≡ `stroke/maze-stroke` từng bước.
 * KHÔNG phủ `toAction` (chạm ô kề -> `move_arrow`, hình học sân khấu), gợi ý, render, telemetry.
 */

const FUZZ = 80;
type InputMode = GT013Content["input_mode"];
const MODES: readonly InputMode[] = ["arrows", "draw"];

/** Lưới 4x3 có tường và hai ô bắt buộc (trần của GT-013: 4 hàng x 3 cột). */
const TALL: { content: GT013Content; difficulty: GT013Difficulty } = {
  content: {
    prompt: "Bé nhặt hai quả rồi ra cổng nhé.",
    grid: {
      rows: 4,
      cols: 3,
      walls: [
        { row: 0, col: 0, side: "s" },
        { row: 0, col: 1, side: "s" },
        { row: 2, col: 2, side: "s" },
      ],
      start: { row: 0, col: 0 },
      goal: { row: 3, col: 2 },
    },
    required_cells: [
      { row: 1, col: 2 },
      { row: 2, col: 1 },
    ],
    input_mode: "arrows",
  },
  difficulty: {
    item_count: 1,
    dead_end_count: 2,
    required_cell_count: 2,
    hint_after_ms: 9000,
    allow_retry: true,
  },
};

const CASES = [
  ...GT013_FIXTURES.map((fx, i) => ({ name: `fixture ${i}`, fx })),
  { name: "lưới 4x3", fx: TALL },
];

function build(
  content: GT013Content,
  difficulty: GT013Difficulty,
  mode: InputMode,
  allowRetry: boolean
) {
  const legacy = new GT013Session(
    { ...content, input_mode: mode },
    { ...difficulty, allow_retry: allowRetry },
    0
  );
  legacy.prepareRound("5-6");
  const primitive = new SequencePrimitive({
    variant: "maze",
    grid: content.grid,
    requiredCells: content.required_cells,
    allowRetry,
  });
  const compareState = (where: string): void => {
    expect(
      required(primitive.maze, "luật mê cung").rules.path,
      `${where} đường`
    ).toEqual(legacy.getPath());
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
    expect(primitive.isClosed, `${where} đóng màn`).toBe(
      legacy.isRoundClosedState()
    );
    expect(primitive.isWon, `${where} thắng`).toBe(legacy.checkWinCondition());
  };
  return { legacy, primitive, compareState };
}

const cellData = (c: MazeCell): GameAction["data"] => ({
  row: c.row,
  col: c.col,
});
const draw = (c: MazeCell) => act("draw_step", cellData(c));
const tapCell = (c: MazeCell) => act("tap_cell", cellData(c));
const arrow = (side: MazeSide | string) => act("move_arrow", { side });
const stroke = (cells: readonly MazeCell[]) =>
  act("stroke_path", { cells: cells.map(cellData) });
const submit = () => act("submit_path", null);

function sideOf(from: MazeCell, to: MazeCell): MazeSide {
  for (const side of ["n", "e", "s", "w"] as const) {
    const next = cellTowards(from, side);
    if (next.row === to.row && next.col === to.col) {
      return side;
    }
  }
  throw new Error("hai ô không kề nhau");
}

function blockedFromStart(content: GT013Content): MazeCell {
  const { grid } = content;
  for (const side of ["n", "e", "s", "w"] as const) {
    const next = cellTowards(grid.start, side);
    if (!canMove(grid, grid.start, next)) {
      return next;
    }
  }
  throw new Error("không có ô bị chặn quanh ô đầu");
}

describe("sequence/maze ≡ GT-013 (arrows)", () => {
  for (const mode of MODES) {
    for (const allowRetry of [true, false]) {
      const tag = `input_mode=${mode} allow_retry=${allowRetry}`;
      for (const { name, fx } of CASES) {
        const { grid, required_cells: req } = fx.content;
        const route = required(findDrawableRoute(grid, req), "đường giải");
        const steps = route.slice(1);
        const blocked = blockedFromStart(fx.content);
        const far: MazeCell = { row: grid.rows + 2, col: grid.cols + 2 };

        it(`${name}: từng bước bằng move_arrow/tap_cell/draw_step, đâm tường, lùi, nộp sớm (${tag})`, () => {
          const { legacy, primitive, compareState } = build(
            fx.content,
            fx.difficulty,
            mode,
            allowRetry
          );
          const moves: GameAction[] = steps.map((cell, i) => {
            const from = required(route[i], "ô trước");
            return i % 3 === 1 ? tapCell(cell) : arrow(sideOf(from, cell));
          });
          const script: TimedStep[] = [
            ...JUNK,
            submit(),
            act("draw_step", null),
            act("draw_step", { row: "0", col: 1 }),
            arrow("x"),
            act("move_arrow", {}),
            act("move_arrow", null),
            draw(far),
            draw(grid.goal),
            tick(50),
            arrow(sideOf(grid.start, blocked)),
            ...moves,
            tick(-3),
            submit(),
            draw(grid.start),
          ];
          expectSameTimedRun(
            `arrows ${name}`,
            legacy,
            primitive,
            script,
            compareState
          );
          expect(primitive.isWon).toBe(allowRetry);
          expect(primitive.isClosed).toBe(!allowRetry);
        });

        it(`${name}: đâm tường rồi đi tiếp / nộp (${tag})`, () => {
          const { legacy, primitive, compareState } = build(
            fx.content,
            fx.difficulty,
            mode,
            allowRetry
          );
          const first = required(steps[0], "bước đầu");
          expectSameTimedRun(
            `tường ${name}`,
            legacy,
            primitive,
            [
              draw(blocked),
              arrow(sideOf(grid.start, blocked)),
              draw(first),
              draw(blocked),
              submit(),
              ...steps.map((c) => draw(c)),
              submit(),
            ],
            compareState
          );
        });

        it(`${name}: stroke_path đi hết đường, dừng ở tường, ô thừa sau khi thắng (${tag})`, () => {
          for (const cells of [
            steps,
            [...steps, ...steps],
            [steps[0], blocked, ...steps.slice(1)].filter(
              (c): c is MazeCell => c !== undefined
            ),
            [far, ...steps],
            [],
            steps.slice(0, 1),
            [...steps.slice(0, 2), ...steps.slice(0, 1), ...steps],
          ]) {
            const { legacy, primitive, compareState } = build(
              fx.content,
              fx.difficulty,
              mode,
              allowRetry
            );
            expectSameTimedRun(
              `stroke ${JSON.stringify(cells)}`,
              legacy,
              primitive,
              [stroke(cells), submit(), stroke(steps), draw(grid.start)],
              compareState
            );
          }
        });

        it(`${name}: thiếu ô bắt buộc thì tới đích chưa thắng, nộp sớm là sai (${tag})`, () => {
          const direct = required(
            findDrawableRoute(grid, []),
            "đường thẳng tới đích"
          );
          const { legacy, primitive, compareState } = build(
            fx.content,
            fx.difficulty,
            mode,
            allowRetry
          );
          expectSameTimedRun(
            "thiếu ô bắt buộc",
            legacy,
            primitive,
            [
              ...direct.slice(1).map((c) => draw(c)),
              submit(),
              stroke(direct.slice(1)),
              ...steps.map((c) => draw(c)),
            ],
            compareState
          );
        });

        it(`${name}: ngẫu nhiên tất định ${FUZZ} kịch bản (${tag})`, () => {
          const gen = (r: Rand): GameAction => {
            const cell: MazeCell = {
              row: r.int(grid.rows + 1),
              col: r.int(grid.cols + 1),
            };
            switch (r.int(8)) {
              case 0:
                return draw(cell);
              case 1:
                return tapCell(cell);
              case 2:
              case 3:
                return arrow(r.pick(["n", "e", "s", "w", "x"]));
              case 4:
                return stroke(
                  Array.from({ length: r.int(5) }, () => r.pick(route))
                );
              case 5:
                return stroke(
                  Array.from({ length: 1 + r.int(4) }, () => ({
                    row: r.int(grid.rows),
                    col: r.int(grid.cols),
                  }))
                );
              case 6:
                return r.chance(0.5) ? submit() : draw(r.pick(route));
              default:
                return r.pick(JUNK);
            }
          };
          fuzzSameRun(
            `maze-arrows ${name} ${tag}`,
            FUZZ,
            () => build(fx.content, fx.difficulty, mode, allowRetry),
            gen
          );
        });

        it(`${name}: sequence/maze và stroke/maze-stroke giống nhau từng bước (${tag})`, () => {
          const params = {
            grid: fx.content.grid,
            requiredCells: fx.content.required_cells,
            allowRetry,
          };
          const steps2 = new SequencePrimitive({ variant: "maze", ...params });
          const stroke2 = new StrokePrimitive({
            variant: "maze-stroke",
            ...params,
          });
          const r = makeRand(12_345);
          for (let i = 0; i < 200; i++) {
            const makers: readonly (() => GameAction)[] = [
              () => submit(),
              () => arrow(r.pick(["n", "e", "s", "w"])),
              () => draw(r.pick(route)),
              () =>
                stroke(Array.from({ length: r.int(4) }, () => r.pick(route))),
            ];
            const action = required(makers[i % 4], "bộ sinh action")();
            expect(steps2.dispatch(action), `bước ${i}`).toEqual(
              stroke2.dispatch(action)
            );
            expect(steps2.isWon).toBe(stroke2.isWon);
            expect(steps2.isClosed).toBe(stroke2.isClosed);
          }
        });
      }
    }
  }
});
