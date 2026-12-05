import type { GameAction } from "@mindkid/kernel";
import {
  canMove,
  cellTowards,
  type MazeCell,
  type MazeSide,
} from "@mindkid/play-rules/systems/maze-system";
import { describe, expect, it } from "vitest";
import { findDrawableRoute } from "#src/primitives/stroke/maze-rules";
import { StrokePrimitive } from "#src/primitives/stroke/stroke-primitive";
import { GT013_FIXTURES } from "#src/templates/GT-013/fixtures";
import { GT013Session } from "#src/templates/GT-013/session";
import type {
  GT013Content,
  GT013Difficulty,
} from "#src/templates/GT-013/template";
import { GT024_FIXTURES } from "#src/templates/GT-024/fixtures";
import { GT024Session } from "#src/templates/GT-024/session";
import type {
  GT024Content,
  GT024Difficulty,
} from "#src/templates/GT-024/template";
import { fuzzSameRun, type Rand } from "./parity-fuzz";
import { act, JUNK, required } from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương 6.2 lát 3: `stroke/trace` ≡ GT-024, `stroke/maze-stroke` ≡ GT-013. Cùng chuỗi
 * `GameAction` + bước thời gian vào session legacy (đường `dispatch` thật, kể cả chặn khi
 * `checkWinCondition`) và primitive, so từng bước phán quyết + thắng + trạng thái, cả
 * `allow_retry` true/false. KHÔNG phủ `toAction` (so nét/chạm với điểm neo và ô bằng hình học
 * sân khấu), gợi ý, render, telemetry. Thời gian không có luật nào ở cả hai template.
 */

const FUZZ = 80;

// --- stroke/trace ≡ GT-024 ------------------------------------------------------------------

function buildTrace(
  content: GT024Content,
  difficulty: GT024Difficulty,
  allowRetry: boolean
) {
  const diff = { ...difficulty, allow_retry: allowRetry };
  const legacy = new GT024Session(content, diff, 0);
  legacy.prepareRound("5-6");
  const primitive = new StrokePrimitive({
    variant: "trace",
    waypoints: content.waypoints.map((w) => ({
      id: w.id,
      x: w.x,
      y: w.y,
      order: w.order,
    })),
    tolerancePx: diff.tolerance_px,
    allowRetry,
  });
  const compareState = (where: string): void => {
    expect(
      required(primitive.trace, "luật nét").currentIndex,
      `${where} điểm`
    ).toBe(legacy.getCurrentOrderIndex());
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
  };
  return { legacy, primitive, compareState };
}

const tracePoint = (
  type: string,
  x: GameAction["data"],
  y: GameAction["data"]
) => act(type, { x, y });
const multi = (points: GameAction["data"]) => act("trace_multi", { points });
const tapWp = (data: GameAction["data"]) => act("tap_waypoint", data);

describe("stroke/trace ≡ GT-024", () => {
  for (const allowRetry of [true, false]) {
    const tag = `allow_retry=${allowRetry}`;
    for (const [index, fx] of GT024_FIXTURES.entries()) {
      const wps = [...fx.content.waypoints].sort((a, b) => a.order - b.order);
      const tol = fx.difficulty.tolerance_px;
      const first = required(wps[0], "điểm đầu");
      const second = required(wps[1], "điểm hai");

      it(`fixture ${index}: chạm đúng/lệch/biên dung sai, nhiều điểm một nét (${tag})`, () => {
        const { legacy, primitive, compareState } = buildTrace(
          fx.content,
          fx.difficulty,
          allowRetry
        );
        const script: TimedStep[] = [
          ...JUNK,
          tracePoint("trace_point", first.x + tol + 1, first.y),
          tracePoint("trace_point", first.x + tol, first.y),
          tracePoint("trace_point", first.x + tol, first.y),
          tracePoint("point_touched", second.x, second.y + tol + 1),
          tracePoint("point_touched", "x", second.y),
          // Toạ độ không hữu hạn: legacy `readNum` bỏ qua (review đợt G: đột biến lọt).
          tracePoint("trace_point", Number.NaN, second.y),
          tracePoint("point_touched", second.x, Number.POSITIVE_INFINITY),
          tracePoint("trace_point", second.x, null),
          act("trace_point", null),
          act("trace_point", {}),
          tick(300),
          tracePoint("point_touched", second.x - tol, second.y),
          multi([]),
          multi([{ x: first.x, y: first.y }]),
          multi(null),
          multi("khong-phai-mang"),
          tapWp({ index: 0 }),
          ...wps.slice(2).map((w) => tracePoint("trace_point", w.x, w.y)),
          tick(-4),
          tracePoint("trace_point", first.x, first.y),
        ];
        expectSameTimedRun(
          `trace fx${index}`,
          legacy,
          primitive,
          script,
          compareState
        );
      });

      it(`fixture ${index}: một nét nhiều điểm đi hết đường, điểm thừa sau khi thắng (${tag})`, () => {
        const { legacy, primitive, compareState } = buildTrace(
          fx.content,
          fx.difficulty,
          allowRetry
        );
        const script: TimedStep[] = [
          multi([
            { x: first.x, y: first.y },
            { x: first.x + 1, y: first.y },
            { x: 0, y: 0 },
            ...wps.map((w) => ({ x: w.x, y: w.y })),
            { x: 1, y: 1 },
          ]),
          tracePoint("trace_point", first.x, first.y),
          multi([
            { x: 1, y: 1 },
            { x: 2, y: 2 },
          ]),
        ];
        expectSameTimedRun(
          `trace nét ${index}`,
          legacy,
          primitive,
          script,
          compareState
        );
        expect(primitive.isWon).toBe(true);
      });

      it(`fixture ${index}: tap_waypoint chạm nhầm điểm (mọi dạng index/strokePoints) (${tag})`, () => {
        for (const data of [
          { index: 1 },
          { index: 0 },
          { index: -1 },
          { index: "1" },
          {},
          null,
          {
            index: 0,
            strokePoints: [
              { x: 1, y: 1 },
              { x: 2, y: 2 },
            ],
          },
          { index: 1, strokePoints: [{ x: 1, y: 1 }] },
          { index: 3, strokePoints: "x" },
        ]) {
          const { legacy, primitive, compareState } = buildTrace(
            fx.content,
            fx.difficulty,
            allowRetry
          );
          expectSameTimedRun(
            `tap_waypoint ${JSON.stringify(data)}`,
            legacy,
            primitive,
            [
              tapWp(data),
              tracePoint("trace_point", first.x, first.y),
              tapWp(data),
              tracePoint("trace_point", second.x, second.y),
            ],
            compareState
          );
        }
      });

      it(`fixture ${index}: ngẫu nhiên tất định ${FUZZ} kịch bản (${tag})`, () => {
        const gen = (r: Rand): GameAction => {
          const w = r.pick(wps);
          const jitter = r.pick([0, 0, 1, tol, tol + 1, -tol, 3 * tol]);
          switch (r.int(7)) {
            case 0:
            case 1:
            case 2:
              return tracePoint("trace_point", w.x + jitter, w.y);
            case 3:
              return tracePoint("point_touched", w.x, w.y + jitter);
            case 4:
              return multi(
                Array.from({ length: r.int(5) }, () => {
                  const v = r.pick(wps);
                  return { x: v.x + r.pick([0, 1, tol + 1]), y: v.y };
                })
              );
            case 5:
              return tapWp({
                index: r.pick([-1, 0, 1, 2, 3, 9]),
                ...(r.chance(0.3)
                  ? {
                      strokePoints: [
                        { x: 1, y: 1 },
                        { x: 5, y: 5 },
                      ],
                    }
                  : {}),
              });
            default:
              return r.pick(JUNK);
          }
        };
        fuzzSameRun(
          `trace fx${index} ${tag}`,
          FUZZ,
          () => buildTrace(fx.content, fx.difficulty, allowRetry),
          gen
        );
      });
    }
  }
});

// --- stroke/maze-stroke ≡ GT-013 ------------------------------------------------------------

function buildMaze(
  content: GT013Content,
  difficulty: GT013Difficulty,
  allowRetry: boolean
) {
  const legacy = new GT013Session(
    content,
    { ...difficulty, allow_retry: allowRetry },
    0
  );
  legacy.prepareRound("4-5");
  const primitive = new StrokePrimitive({
    variant: "maze-stroke",
    grid: content.grid,
    requiredCells: content.required_cells,
    allowRetry,
  });
  const compareState = (where: string): void => {
    expect(
      required(primitive.maze, "luật mê cung").path,
      `${where} đường`
    ).toEqual(legacy.getPath());
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
    expect(primitive.isClosed, `${where} đóng màn`).toBe(
      legacy.isRoundClosedState()
    );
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

/** Một ô kề ô đầu mà bị tường chặn hoặc ra ngoài lưới (nếu có). */
function blockedFromStart(content: GT013Content): MazeCell | null {
  const { grid } = content;
  for (const side of ["n", "e", "s", "w"] as const) {
    const next = cellTowards(grid.start, side);
    if (!canMove(grid, grid.start, next)) {
      return next;
    }
  }
  return null;
}

describe("stroke/maze-stroke ≡ GT-013", () => {
  for (const allowRetry of [true, false]) {
    const tag = `allow_retry=${allowRetry}`;
    for (const [index, fx] of GT013_FIXTURES.entries()) {
      const { grid, required_cells: req } = fx.content;
      const route = required(findDrawableRoute(grid, req), "đường giải");
      const steps = route.slice(1);
      const blocked = required(blockedFromStart(fx.content), "ô bị chặn");
      const far: MazeCell = { row: grid.rows + 2, col: grid.cols + 2 };

      it(`fixture ${index}: đi từng ô bằng draw_step/tap_cell/move_arrow, đâm tường, lùi, nộp sớm (${tag})`, () => {
        const { legacy, primitive, compareState } = buildMaze(
          fx.content,
          fx.difficulty,
          allowRetry
        );
        const moves: GameAction[] = steps.map((cell, i) => {
          const from = required(route[i], "ô trước");
          switch (i % 3) {
            case 0:
              return draw(cell);
            case 1:
              return tapCell(cell);
            default:
              return arrow(sideOf(from, cell));
          }
        });
        const script: TimedStep[] = [
          ...JUNK,
          submit(),
          act("draw_step", null),
          act("draw_step", { row: "0", col: 1 }),
          arrow("x"),
          act("move_arrow", {}),
          draw(far),
          draw(grid.goal),
          tick(50),
          draw(blocked),
          ...moves,
          tick(-3),
          submit(),
          draw(grid.start),
        ];
        expectSameTimedRun(
          `maze fx${index}`,
          legacy,
          primitive,
          script,
          compareState
        );
        // Sau khi đâm tường lúc allow_retry=false màn đã đóng; ngược lại đi hết đường là thắng.
        expect(primitive.isWon).toBe(allowRetry);
        expect(primitive.isClosed).toBe(!allowRetry);
      });

      it(`fixture ${index}: stroke_path đi hết đường, dừng ở tường, ô thừa sau khi thắng (${tag})`, () => {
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
          const { legacy, primitive, compareState } = buildMaze(
            fx.content,
            fx.difficulty,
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
        const { legacy, primitive, compareState } = buildMaze(
          fx.content,
          fx.difficulty,
          allowRetry
        );
        expectSameTimedRun(
          "stroke giải",
          legacy,
          primitive,
          [stroke(steps)],
          compareState
        );
        expect(primitive.isWon).toBe(true);
      });

      it(`fixture ${index}: ngẫu nhiên tất định ${FUZZ} kịch bản (${tag})`, () => {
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
          `maze fx${index} ${tag}`,
          FUZZ,
          () => buildMaze(fx.content, fx.difficulty, allowRetry),
          gen
        );
      });
    }

    it(`bắt buộc qua ô: tới đích thiếu ô bắt buộc chưa thắng, nộp sớm là sai (${tag})`, () => {
      const fx = required(GT013_FIXTURES.at(-1), "fixture có ô bắt buộc");
      const { grid } = fx.content;
      const direct = required(
        findDrawableRoute(grid, []),
        "đường thẳng tới đích"
      );
      const full = required(
        findDrawableRoute(grid, fx.content.required_cells),
        "đường đủ ô"
      );
      const { legacy, primitive, compareState } = buildMaze(
        fx.content,
        fx.difficulty,
        allowRetry
      );
      expectSameTimedRun(
        "thiếu ô bắt buộc",
        legacy,
        primitive,
        [
          stroke(direct.slice(1)),
          submit(),
          stroke(direct.slice(1)),
          stroke(full.slice(1)),
        ],
        compareState
      );
    });
  }
});
