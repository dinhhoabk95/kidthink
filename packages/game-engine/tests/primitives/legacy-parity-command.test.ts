import type { GameAction, GameActionValue } from "@mindkid/kernel";
import {
  type CommandType,
  findShortestSolution,
} from "@mindkid/play-rules/systems/command-queue-system";
import { describe, expect, it } from "vitest";
import { SequencePrimitive } from "#src/primitives/sequence/sequence-primitive";
import { GT035_FIXTURES } from "#src/templates/GT-035/fixtures";
import { GT035Session } from "#src/templates/GT-035/session";
import type {
  GT035Content,
  GT035Difficulty,
} from "#src/templates/GT-035/template";
import { makeRand, type Rand } from "./parity-fuzz";
import { act, required } from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương 6.2 lát 4: `sequence/command` ≡ GT-035, PHẦN LUẬT. Cùng chuỗi `GameAction` +
 * bước thời gian vào session legacy (đường `dispatch` thật; `update(ms)` <-> `tick(ms)`, có so
 * phán quyết thắng/hỏng khi chạy xong) và primitive, so từng bước phán quyết + thắng + trạng thái
 * (hàng lệnh, vị trí/hướng robot, đang chạy, vật đã nhặt, lệnh đang sáng, đóng màn, nhận input),
 * cả `allow_retry` true/false, biên nhịp 600 ms (599/600/601), bước âm và bước rất lớn.
 *
 * KHÔNG phủ: tiếng robot, `toAction` (thả/chạm thẻ -> lệnh), thứ tự xáo khay (adapter truyền
 * khay đã xáo), gợi ý, hiệu ứng bay sao, telemetry, `requiresPortrait`.
 */

const FUZZ = 120;
const STEP = 600;

interface Case {
  readonly name: string;
  readonly content: GT035Content;
  readonly difficulty: GT035Difficulty;
}

/** Vật nhặt ngay ô đầu, ô đích cuối hàng, lệnh tuyệt đối. */
const ABS_START_ITEM: Case = {
  name: "nhặt ngay ô đầu",
  content: {
    prompt: "Nhặt rồi về nhé",
    grid: { rows: 3, cols: 3 },
    start: { col: 0, row: 0, facing: "right" },
    goal: { col: 2, row: 0 },
    obstacles: [{ col: 1, row: 0 }],
    collectibles: [
      { col: 0, row: 0, id: "s", asset: { kind: "emoji", ref: "💎" } },
    ],
    allowed_commands: ["go_up", "go_right", "go_down", "go_left"],
  },
  difficulty: {
    item_count: 2,
    max_commands: 7,
    obstacle_count: 1,
    collectible_count: 1,
    allow_loop: false,
    allow_retry: true,
    hint_after_ms: 10_000,
  },
};

const CASES: Case[] = [
  ...GT035_FIXTURES.map((fx, i) => ({
    name: `fixture ${i}`,
    content: fx.content,
    difficulty: fx.difficulty,
  })),
  ABS_START_ITEM,
];

function build(c: Case, allowRetry: boolean) {
  const difficulty: GT035Difficulty = {
    ...c.difficulty,
    allow_retry: allowRetry,
  };
  const legacy = new GT035Session(c.content, difficulty, 0);
  legacy.prepareRound("5-6");
  const palette: readonly CommandType[] = Reflect.get(
    legacy,
    "activePaletteCommands"
  );
  const primitive = new SequencePrimitive({
    variant: "command",
    grid: c.content.grid,
    start: c.content.start,
    goal: { col: c.content.goal.col, row: c.content.goal.row },
    obstacles: c.content.obstacles,
    collectibles: c.content.collectibles.map((x) => ({
      id: x.id,
      col: x.col,
      row: x.row,
    })),
    palette: [...palette],
    maxCommands: difficulty.max_commands,
    allowRetry,
  });
  const rules = required(primitive.command, "luật hàng lệnh");
  const compareState = (where: string): void => {
    expect(
      rules.queue.map((q) => q.type),
      `${where} hàng lệnh`
    ).toEqual(legacy.queueSystem.queue.map((q) => q.type));
    expect(rules.robotState, `${where} robot`).toEqual(legacy.robotState);
    expect(rules.isExecuting, `${where} đang chạy`).toBe(legacy.isExecuting);
    expect(rules.collectedIds, `${where} vật nhặt`).toEqual(
      legacy.collectedItemIds
    );
    expect(rules.activeCommandIndex, `${where} lệnh sáng`).toBe(
      legacy.activeExecutingStep
    );
    expect(rules.isClosed, `${where} đóng màn`).toBe(
      Reflect.get(legacy, "roundClosedOnWrong")
    );
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
    expect(primitive.isWon, `${where} thắng`).toBe(legacy.checkWinCondition());
  };
  return { legacy, primitive, compareState, palette };
}

const add = (command: GameActionValue, type = "add_command"): GameAction =>
  act(type, { command });
const removeAt = (
  index?: GameActionValue,
  type = "remove_command"
): GameAction => act(type, index === undefined ? {} : { index });
const run = (type = "run_program"): GameAction => act(type, {});
const stop = (): GameAction => act("stop_program", {});
const clear = (type = "clear_commands"): GameAction => act(type, {});

function solutionCommands(
  c: Case,
  palette: readonly CommandType[]
): CommandType[] {
  const solution = required(
    findShortestSolution(
      {
        rows: c.content.grid.rows,
        cols: c.content.grid.cols,
        start: { ...c.content.start },
        goal: { ...c.content.goal },
        obstacles: c.content.obstacles.map((o) => ({ ...o })),
        collectibles: c.content.collectibles.map((x) => ({
          id: x.id,
          col: x.col,
          row: x.row,
        })),
        maxCommands: c.difficulty.max_commands,
      },
      palette
    ),
    "lời giải"
  );
  return solution.map((item) => item.type);
}

/** Thời gian tới khi chương trình `n` bước chạy xong và chốt (n + 1 nhịp). */
const forBeats = (n: number): TimedStep => tick(n * STEP);

describe("sequence/command ≡ GT-035", () => {
  for (const allowRetry of [true, false]) {
    const tag = `allow_retry=${allowRetry}`;
    for (const c of CASES) {
      const label = `${c.name} (${tag})`;
      const opts = { compareTickResult: true };

      it(`${label}: xếp lời giải, chạy từng nhịp, thắng khi chạy xong`, () => {
        const { legacy, primitive, compareState, palette } = build(
          c,
          allowRetry
        );
        const program = solutionCommands(c, palette);
        const script: TimedStep[] = [
          ...program.map((cmd, i) =>
            add(cmd, ["add_command", "tap_command", "command"][i % 3])
          ),
          run(),
          tick(STEP - 1),
          tick(1),
          ...program.map(() => tick(STEP)),
          tick(STEP),
          tick(STEP),
          add(required(program[0], "lệnh đầu")),
          run("run"),
        ];
        expectSameTimedRun(
          `giải ${label}`,
          legacy,
          primitive,
          script,
          compareState,
          opts
        );
        expect(primitive.isWon).toBe(true);
      });

      it(`${label}: một tick lớn chạy hết chương trình trong một lần`, () => {
        for (const big of [program0(c) * STEP, 100_000, 1e9]) {
          const { legacy, primitive, compareState, palette } = build(
            c,
            allowRetry
          );
          const program = solutionCommands(c, palette);
          expectSameTimedRun(
            `tick lớn ${label}`,
            legacy,
            primitive,
            [...program.map((cmd) => add(cmd)), run(), tick(big), tick(STEP)],
            compareState,
            opts
          );
        }
      });

      it(`${label}: chương trình hỏng (ra ngoài, đâm vật cản, chưa tới đích, thiếu vật nhặt)`, () => {
        const { palette } = build(c, allowRetry);
        const first = required(palette[0], "lệnh khay");
        const programs: CommandType[][] = [
          palette.slice(0, 1),
          palette.slice(0, 2),
          [...palette, ...palette].slice(0, c.difficulty.max_commands),
          Array.from({ length: c.difficulty.max_commands }, () => first),
          Array.from({ length: 4 }, (_, i) =>
            required(palette[i % palette.length], "lệnh")
          ),
        ];
        for (const program of programs) {
          const { legacy, primitive, compareState } = build(c, allowRetry);
          expectSameTimedRun(
            `hỏng ${label} ${program.join(",")}`,
            legacy,
            primitive,
            [
              ...program.map((cmd) => add(cmd)),
              run(),
              ...Array.from({ length: program.length + 3 }, () => tick(STEP)),
              tick(STEP),
              run(),
              tick(5 * STEP),
              tick(STEP),
              add(first),
              clear(),
              run(),
            ],
            compareState,
            opts
          );
        }
      });

      it(`${label}: sửa hàng lệnh (xoá theo chỉ số, hoàn tác, xoá hết, thêm quá trần, loop lạ chỗ)`, () => {
        const { legacy, primitive, compareState, palette } = build(
          c,
          allowRetry
        );
        const [a, b] = [palette[0], palette[1] ?? palette[0]];
        const script: TimedStep[] = [
          removeAt(),
          removeAt(0),
          clear("reset"),
          add("loop"),
          add("khong-co"),
          add(undefined),
          add(7),
          act("add_command", null),
          act("add_command", undefined),
          add(a),
          add("loop"),
          add("loop"),
          add(b),
          removeAt(-1),
          removeAt(99),
          removeAt(0.5),
          removeAt(Number.NaN),
          removeAt("0"),
          removeAt(1, "undo"),
          removeAt(undefined, "undo"),
          ...Array.from({ length: 12 }, () => add(a)),
          removeAt(0),
          clear(),
          add(b),
          clear("reset"),
          stop(),
          act("khong_biet", {}),
        ];
        expectSameTimedRun(
          `sửa ${label}`,
          legacy,
          primitive,
          script,
          compareState,
          opts
        );
      });

      it(`${label}: thao tác khi đang chạy (thêm, xoá, xoá hết, chạy lại, dừng) và dừng giữa chừng`, () => {
        const { legacy, primitive, compareState, palette } = build(
          c,
          allowRetry
        );
        const program = solutionCommands(c, palette);
        const script: TimedStep[] = [
          ...program.map((cmd) => add(cmd)),
          run(),
          add(required(program[0], "lệnh")),
          removeAt(0),
          clear(),
          run(),
          tick(STEP),
          stop(),
          tick(STEP),
          stop(),
          run(),
          tick(2 * STEP),
          forBeats(1),
          stop(),
          clear(),
          ...program.map((cmd) => add(cmd)),
          run(),
          forBeats(program.length + 2),
        ];
        expectSameTimedRun(
          `đang chạy ${label}`,
          legacy,
          primitive,
          script,
          compareState,
          opts
        );
      });

      it(`${label}: biên nhịp 599/600/601 ms và bước âm/0`, () => {
        const { palette } = build(c, allowRetry);
        const program = solutionCommands(c, palette);
        for (const ticks of [
          [599, 1, 600, 600],
          [601, 599, 600],
          [0, -5, 600, -100, 700],
          [1200, 0, 600],
          [300, 300, 300, 300],
        ]) {
          const { legacy, primitive, compareState } = build(c, allowRetry);
          expectSameTimedRun(
            `biên ${label} ${ticks.join("/")}`,
            legacy,
            primitive,
            [
              ...program.map((cmd) => add(cmd)),
              run(),
              ...ticks.map((t) => tick(t)),
              ...ticks.map((t) => tick(t)),
              ...program.map(() => tick(STEP)),
            ],
            compareState,
            opts
          );
        }
      });

      it(`${label}: ngẫu nhiên tất định ${FUZZ} kịch bản`, () => {
        for (let seed = 1; seed <= FUZZ; seed++) {
          const r = makeRand(seed * 7727 + c.difficulty.max_commands);
          const { legacy, primitive, compareState, palette } = build(
            c,
            allowRetry
          );
          const program = solutionCommands(c, palette);
          const script: TimedStep[] = [];
          for (let i = 0; i < 45; i++) {
            script.push(randomStep(r, palette, program));
          }
          expectSameTimedRun(
            `ngẫu nhiên ${label} #${seed}`,
            legacy,
            primitive,
            script,
            compareState,
            opts
          );
        }
      });
    }
  }
});

function program0(c: Case): number {
  return c.difficulty.max_commands + 2;
}

const ALL: readonly string[] = [
  "forward",
  "turn_left",
  "turn_right",
  "loop",
  "go_up",
  "go_right",
  "go_down",
  "go_left",
];

function randomStep(
  r: Rand,
  palette: readonly CommandType[],
  program: readonly CommandType[]
): TimedStep {
  switch (r.int(14)) {
    case 0:
    case 1:
    case 2:
      return add(
        r.pick(palette),
        r.pick(["add_command", "tap_command", "command"])
      );
    case 3:
      return add(r.pick(program));
    case 4:
      return add(r.pick(ALL));
    case 5:
      return removeAt(
        [undefined, 0, 1, 2, -1, 99, 0.5][r.int(7)],
        r.pick(["remove_command", "undo"])
      );
    case 6:
      return clear(r.pick(["clear_commands", "reset"]));
    case 7:
    case 8:
      return run(r.pick(["run_program", "run"]));
    case 9:
      return stop();
    case 10:
      return act("khong_biet", { command: r.pick(palette) });
    default:
      return tick(r.pick([0, 1, 300, 599, 600, 601, 1200, 5000, -5, -700]));
  }
}
