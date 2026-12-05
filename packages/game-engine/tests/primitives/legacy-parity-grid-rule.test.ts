import { ACTION_RETRY, type GameAction } from "@mindkid/kernel";
import { WRONG_FLASH_MS } from "@mindkid/play-rules/systems/wrong-flash";
import { describe, expect, it } from "vitest";
import { GridRulePrimitive } from "#src/primitives/grid-rule/grid-rule-primitive";
import { areWeaveCellsValid } from "#src/primitives/grid-rule/weave-rules";
import { GT015_FIXTURES } from "#src/templates/GT-015/fixtures";
import { GT015Session } from "#src/templates/GT-015/session";
import type {
  GT015Content,
  GT015Difficulty,
} from "#src/templates/GT-015/template";
import { GT017_FIXTURES } from "#src/templates/GT-017/fixtures";
import { GT017Session } from "#src/templates/GT-017/session";
import type {
  GT017Content,
  GT017Difficulty,
} from "#src/templates/GT-017/template";
import { GT021_FIXTURES } from "#src/templates/GT-021/fixtures";
import { GT021Session } from "#src/templates/GT-021/session";
import type {
  GT021Content,
  GT021Difficulty,
} from "#src/templates/GT-021/template";
import { GT033_FIXTURES } from "#src/templates/GT-033/fixtures";
import { GT033Session } from "#src/templates/GT-033/session";
import type {
  GT033Content,
  GT033Difficulty,
} from "#src/templates/GT-033/template";
import { GT036_FIXTURES } from "#src/templates/GT-036/fixtures";
import { GT036Session } from "#src/templates/GT-036/session";
import type {
  GT036Content,
  GT036Difficulty,
} from "#src/templates/GT-036/template";
import {
  act,
  expectSameRun,
  JUNK,
  legacyDispatch,
  required,
} from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương 6.2 lát 2: `grid-rule/fill` ≡ GT-015, `grid-rule/build` ≡ GT-017,
 * `grid-rule/symmetry` ≡ GT-021, `grid-rule/pattern` ≡ GT-036 (luật `motif`) và GT-033 (luật
 * `weave`). Cùng chuỗi `GameAction` vào session legacy (đường `dispatch` thật: `isAcceptingInput`
 * rồi `runActionPipeline`) và primitive, so từng bước `{valid, feedback}` + thắng + trạng thái,
 * cả `allow_retry` true/false. KHÔNG phủ render, layout, gợi ý, telemetry.
 */

// --- grid-rule/fill ≡ GT-015 ---------------------------------------------------------------

function fillPrimitive(
  content: GT015Content,
  allowRetry: boolean
): GridRulePrimitive {
  return new GridRulePrimitive({
    variant: "fill",
    size: content.grid_size,
    symbols: content.symbols.map((s) => s.symbol_id),
    cells: content.cells.map((c) => ({
      row: c.row,
      col: c.col,
      symbolId: c.symbol_id,
    })),
    regions: content.regions,
    allowRetry,
  });
}

/** Hình khác nhau theo hàng/cột/vùng 2x2 với ô (r, c) trong các ô cho sẵn: đặt vào là trùng. */
function conflictingSymbol(
  content: GT015Content,
  r: number,
  c: number
): string | null {
  const box = (row: number, col: number): string =>
    `${Math.floor(row / 2)},${Math.floor(col / 2)}`;
  for (const cell of content.cells) {
    const same =
      cell.symbol_id !== null &&
      !(cell.row === r && cell.col === c) &&
      (cell.row === r ||
        cell.col === c ||
        (content.regions === "row_col_box" &&
          content.grid_size === 4 &&
          box(cell.row, cell.col) === box(r, c)));
    if (same) {
      return cell.symbol_id;
    }
  }
  return null;
}

function fillContents(): {
  name: string;
  content: GT015Content;
  difficulty: GT015Difficulty;
}[] {
  const out = GT015_FIXTURES.map((f, i) => ({
    name: `fixture ${i}`,
    content: f.content,
    difficulty: f.difficulty,
  }));
  const base = required(GT015_FIXTURES[0], "fixture GT-015");
  const symbols = ["a", "b", "c", "d"].map((id) => ({
    symbol_id: id,
    asset: { kind: "emoji" as const, ref: "🔴" },
  }));
  const solved = ["abcd", "cdab", "badc", "dcba"];
  const blanks = new Set(["0,1", "1,0", "1,1", "2,3", "3,2", "3,0"]);
  const cells = solved.flatMap((line, row) =>
    [...line].map((ch, col) => ({
      row,
      col,
      symbol_id: blanks.has(`${row},${col}`) ? null : ch,
    }))
  );
  const four = { ...base.content, grid_size: 4 as const, symbols, cells };
  out.push(
    {
      name: "4x4 có vùng 2x2",
      content: { ...four, regions: "row_col_box" },
      difficulty: base.difficulty,
    },
    {
      name: "4x4 chỉ hàng và cột",
      content: { ...four, regions: "row_col" },
      difficulty: base.difficulty,
    }
  );
  const two = {
    ...base.content,
    grid_size: 2 as const,
    symbols: symbols.slice(0, 2),
    cells: [
      { row: 0, col: 0, symbol_id: "a" },
      { row: 0, col: 1, symbol_id: null },
      { row: 1, col: 0, symbol_id: null },
      { row: 1, col: 1, symbol_id: "a" },
    ],
  };
  out.push({ name: "2x2", content: two, difficulty: base.difficulty });
  return out;
}

describe("grid-rule/fill ≡ GT-015", () => {
  for (const { name, content, difficulty } of fillContents()) {
    const n = content.grid_size;
    const build = (allowRetry: boolean) => {
      const legacy = new GT015Session(
        content,
        { ...difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("5-6");
      return { legacy, primitive: fillPrimitive(content, allowRetry) };
    };
    const solution = (() => {
      const { legacy } = build(true);
      return required(legacy.getGhostSolution(), "lời giải");
    })();
    const blanks = content.cells.filter((c) => c.symbol_id === null);
    const givens = content.cells.filter((c) => c.symbol_id !== null);
    const given = required(givens[0], "ô cho sẵn");
    const first = required(blanks[0], "ô trống");
    const second = required(blanks[1], "ô trống thứ hai");
    const right = (cell: { row: number; col: number }): string =>
      required(solution.get(cell.row * n + cell.col), "đáp án");
    const fill = (
      row: number,
      col: number,
      symbol: string | null
    ): GameAction => act("fill_cell", { row, col, symbol_id: symbol });
    const clear = (row: number, col: number): GameAction =>
      act("clear_cell", { row, col });
    const move = (
      from: { row: number; col: number },
      to: { row: number; col: number },
      symbol: string
    ): GameAction =>
      act("move_cell", {
        from_row: from.row,
        from_col: from.col,
        row: to.row,
        col: to.col,
        symbol_id: symbol,
      });
    const clash = (cell: { row: number; col: number }): string | null =>
      conflictingSymbol(content, cell.row, cell.col);
    const same =
      (
        legacy: InstanceType<typeof GT015Session>,
        primitive: GridRulePrimitive
      ) =>
      (where: string): void => {
        const rules = required(primitive.fill, "luật fill");
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            expect(rules.getCell(r, c), `${where} ô ${r},${c}`).toBe(
              legacy.getCellState(r, c)?.value
            );
          }
        }
        expect(rules.getViolations(), `${where} vi phạm`).toEqual(
          legacy.getViolations()
        );
        expect(primitive.isClosed, `${where} đóng`).toBe(
          legacy.isRoundClosedState()
        );
        expect(
          primitive.isWon || primitive.isClosed,
          `${where} nhận input`
        ).toBe(!legacy.isAcceptingInput());
      };
    const junk: GameAction[] = [
      ...JUNK,
      fill(given.row, given.col, right(first)),
      clear(given.row, given.col),
      fill(first.row, first.col, "khong-co"),
      fill(99, 0, right(first)),
      fill(0, 99, right(first)),
      act("fill_cell", { row: first.row, col: first.col }),
      fill(first.row, first.col, null),
      clear(first.row, first.col),
      clear(99, 99),
      act("fill_cell", { row: "0", col: 0, symbol_id: right(first) }),
      act("place_item", {
        row: first.row,
        col: first.col,
        symbol_id: right(first),
      }),
      act("move_cell", {
        row: first.row,
        col: first.col,
        symbol_id: right(first),
      }),
      move(first, second, right(first)),
      move(given, second, right(first)),
      act("clear_cell", { row: first.row }),
    ];
    // Bộ rác chỉ thuần phán quyết (không đổi ô nào): dùng được trước chuỗi thắng.
    const quiet = junk.filter(
      (a) => a.type !== "move_cell" && a.type !== "clear_cell"
    );
    const winning = blanks.map((c) => fill(c.row, c.col, right(c)));

    it(`${name}: điền đúng, xoá, đổi ô, điền trùng rồi gỡ (allow_retry=true)`, () => {
      const { legacy, primitive } = build(true);
      const bad = blanks.find((c) => clash(c) !== null);
      const script: GameAction[] = [...junk];
      if (bad) {
        const sym = required(clash(bad), "hình trùng");
        script.push(
          fill(bad.row, bad.col, sym),
          // Ô vừa điền trùng vẫn nằm trên lưới; đặt hình đúng đè lên.
          fill(bad.row, bad.col, right(bad)),
          clear(bad.row, bad.col),
          fill(bad.row, bad.col, sym),
          clear(bad.row, bad.col)
        );
      }
      script.push(
        fill(first.row, first.col, right(first)),
        move(first, second, right(first)),
        move(second, first, right(first)),
        move(first, first, right(first)),
        clear(first.row, first.col),
        fill(first.row, first.col, right(first)),
        fill(first.row, first.col, null),
        ...winning,
        fill(first.row, first.col, right(first)),
        clear(first.row, first.col)
      );
      expectSameRun(name, legacy, primitive, script, same(legacy, primitive));
      expect(primitive.isWon).toBe(true);
    });

    it(`${name}: điền đúng ngay thắng cả hai chế độ`, () => {
      for (const allowRetry of [true, false]) {
        const { legacy, primitive } = build(allowRetry);
        expectSameRun(
          `${name}/${allowRetry}`,
          legacy,
          primitive,
          [...quiet, ...winning],
          same(legacy, primitive)
        );
        expect(primitive.isWon).toBe(true);
      }
    });

    it(`${name}: điền trùng đóng màn (allow_retry=false)`, () => {
      const bad = blanks.find((c) => clash(c) !== null);
      if (!bad) {
        return;
      }
      const sym = required(clash(bad), "hình trùng");
      const { legacy, primitive } = build(false);
      expectSameRun(
        name,
        legacy,
        primitive,
        [
          ...junk,
          fill(bad.row, bad.col, sym),
          fill(bad.row, bad.col, right(bad)),
          clear(bad.row, bad.col),
          ...winning,
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });

    it(`${name}: đổi ô gây trùng đóng màn (allow_retry=false)`, () => {
      const target = blanks.find((c) => clash(c) !== null && c !== first);
      if (!target) {
        return;
      }
      const sym = required(clash(target), "hình trùng");
      const { legacy, primitive } = build(false);
      expectSameRun(
        name,
        legacy,
        primitive,
        [
          fill(first.row, first.col, right(first)),
          move(first, target, sym),
          fill(first.row, first.col, right(first)),
        ],
        same(legacy, primitive)
      );
    });
  }
});

// --- grid-rule/build ≡ GT-017 --------------------------------------------------------------

describe("grid-rule/build ≡ GT-017", () => {
  for (const [fx, fixture] of GT017_FIXTURES.entries()) {
    for (const allowRotate of [true, false]) {
      const content: GT017Content = fixture.content;
      const difficulty: GT017Difficulty = {
        ...fixture.difficulty,
        allow_rotate: allowRotate,
      };
      const build = (allowRetry: boolean) => {
        const legacy = new GT017Session(
          content,
          { ...difficulty, allow_retry: allowRetry },
          1
        );
        legacy.prepareRound("5-6");
        const primitive = new GridRulePrimitive({
          variant: "build",
          model: content.model,
          options: legacy.getOptions().map((o) => ({
            id: o.option_id,
            isCorrect: o.is_correct,
          })),
          allowRotate,
          initialRotation: legacy.getCurrentRotation(),
          allowRetry,
        });
        return { legacy, primitive };
      };
      const same =
        (
          legacy: InstanceType<typeof GT017Session>,
          primitive: GridRulePrimitive
        ) =>
        (where: string): void => {
          const rules = required(primitive.build, "luật build");
          expect(rules.currentRotation, `${where} góc xoay`).toBe(
            legacy.getCurrentRotation()
          );
          expect(rules.selected, `${where} đã chọn`).toBe(
            legacy.getSelectedOptionId()
          );
          expect(rules.hiddenCubeCount, `${where} khối bị che`).toBe(
            legacy.getHiddenCubeCount()
          );
          expect(primitive.isClosed, `${where} khoá`).toBe(
            legacy.isRoundLocked()
          );
        };
      const right = required(
        content.options.find((o) => o.is_correct),
        "đáp án"
      ).option_id;
      const wrongs = content.options
        .filter((o) => !o.is_correct)
        .map((o) => o.option_id);
      const wrong = required(wrongs[0], "đáp án sai");
      const cw = act("rotate_model", "cw");
      const ccw = act("rotate_model", "ccw");
      const junk: GameAction[] = [
        ...JUNK,
        act("select_option", "khong-co"),
        act("select_option", { option_id: right }),
        act("select_option", 5),
        act("select_option", undefined),
        act("rotate_model", "up"),
        act("rotate_model", undefined),
        act("select_item", right),
      ];

      it(`fixture ${fx} (xoay=${allowRotate}): xoay đủ vòng, chọn sai rồi đúng (allow_retry=true)`, () => {
        const { legacy, primitive } = build(true);
        expectSameRun(
          `build ${fx}`,
          legacy,
          primitive,
          [
            ...junk,
            cw,
            cw,
            cw,
            cw,
            cw,
            ccw,
            ccw,
            ccw,
            ccw,
            ccw,
            act("select_option", wrong),
            cw,
            act("select_option", wrong),
            act("select_option", right),
            cw,
            act("select_option", wrong),
          ],
          same(legacy, primitive)
        );
        expect(primitive.isWon).toBe(true);
      });

      it(`fixture ${fx} (xoay=${allowRotate}): chọn sai khoá việc chọn nhưng vẫn xoay được (allow_retry=false)`, () => {
        const { legacy, primitive } = build(false);
        expectSameRun(
          `build ${fx}`,
          legacy,
          primitive,
          [
            ...junk,
            act("select_option", wrong),
            act("select_option", right),
            cw,
            ccw,
            act("select_option", wrong),
          ],
          same(legacy, primitive)
        );
        expect(primitive.isClosed).toBe(true);
        expect(primitive.isWon).toBe(false);
      });

      it(`fixture ${fx} (xoay=${allowRotate}): chọn đúng ngay thắng cả hai chế độ`, () => {
        for (const allowRetry of [true, false]) {
          const { legacy, primitive } = build(allowRetry);
          expectSameRun(
            `build ${fx}/${allowRetry}`,
            legacy,
            primitive,
            [cw, act("select_option", right), cw, act("select_option", wrong)],
            same(legacy, primitive)
          );
          expect(primitive.isWon).toBe(true);
        }
      });

      it(`fixture ${fx} (xoay=${allowRotate}): chọn sai tự bỏ chọn sau nhịp 600 ms, trừ khi đã khoá`, () => {
        for (const allowRetry of [true, false]) {
          const { legacy, primitive } = build(allowRetry);
          const script: TimedStep[] = [
            act("select_option", wrong),
            tick(0),
            // Bước âm không kéo dài nhịp (legacy kẹp `Math.max(0, deltaMs)`).
            tick(-1000),
            tick(600),
            act("select_option", wrong),
            tick(599),
            cw,
            tick(1),
            tick(1),
            tick(5000),
            act("select_option", wrong),
            tick(600),
            act("select_option", right),
            tick(600),
          ];
          expectSameTimedRun(
            `build nhịp ${fx}/${allowRetry}`,
            legacy,
            primitive,
            script,
            same(legacy, primitive)
          );
          expect(primitive.isWon).toBe(allowRetry);
        }
      });
    }
  }
});

// --- grid-rule/symmetry ≡ GT-021 -----------------------------------------------------------

function symmetryPrimitive(
  content: GT021Content,
  allowRetry: boolean
): GridRulePrimitive {
  return new GridRulePrimitive({
    variant: "symmetry",
    targets: content.target_slots.map((t) => ({
      id: t.slot_id,
      expectedRef: t.expected_asset_ref,
    })),
    options: content.options.map((o) => ({
      id: o.item_id,
      assetRef: o.asset_ref,
    })),
    wrongFlashMs: WRONG_FLASH_MS,
    allowRetry,
  });
}

describe("grid-rule/symmetry ≡ GT-021", () => {
  const withTwin = (() => {
    const base = required(GT021_FIXTURES[0], "fixture GT-021");
    const opt = required(base.content.options[0], "vật");
    return {
      ...base,
      content: {
        ...base.content,
        options: [...base.content.options, { ...opt, item_id: "opt-twin" }],
      },
    };
  })();
  const fixtures = [...GT021_FIXTURES, withTwin];
  for (const [fx, fixture] of fixtures.entries()) {
    const content: GT021Content = fixture.content;
    const difficulty: GT021Difficulty = fixture.difficulty;
    const build = (allowRetry: boolean) => {
      const legacy = new GT021Session(
        content,
        { ...difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("5-6");
      return { legacy, primitive: symmetryPrimitive(content, allowRetry) };
    };
    const same =
      (
        legacy: InstanceType<typeof GT021Session>,
        primitive: GridRulePrimitive
      ) =>
      (where: string): void => {
        const rules = required(primitive.symmetry, "luật symmetry");
        for (const target of content.target_slots) {
          expect(
            rules.getPlacement(target.slot_id),
            `${where} ô ${target.slot_id}`
          ).toBe(legacy.mirrorSystem.getPlacement(target.slot_id));
        }
        expect(
          primitive.isWon || primitive.isClosed,
          `${where} nhận input`
        ).toBe(!legacy.isAcceptingInput());
        expect(primitive.isClosed, `${where} đóng`).toBe(
          legacy.roundClosedOnWrong
        );
      };
    const targets = content.target_slots;
    const first = required(targets[0], "ô đích");
    const optionFor = (ref: string) =>
      required(
        content.options.find((o) => o.asset_ref === ref),
        "vật đúng"
      );
    const wrongFor = (ref: string) =>
      required(
        content.options.find((o) => o.asset_ref !== ref),
        "vật sai"
      );
    const KINDS = ["drop_item", "place_item", "tap_tap_item"] as const;
    const place = (
      itemId: string,
      targetId: string,
      index = 0,
      key: "target_id" | "target_slot_id" = "target_id"
    ): GameAction =>
      act(KINDS[index % KINDS.length] ?? "drop_item", {
        item_id: itemId,
        [key]: targetId,
      });
    const junk: TimedStep[] = [
      ...JUNK,
      act("drop_item", { item_id: "khong-co", target_id: first.slot_id }),
      act("drop_item", {
        item_id: optionFor(first.expected_asset_ref).item_id,
        target_id: "khong-co",
      }),
      act("drop_item", { item_id: "", target_id: first.slot_id }),
      act("drop_item", {
        item_id: optionFor(first.expected_asset_ref).item_id,
        target_id: "",
      }),
      act("drop_item", {
        item_id: optionFor(first.expected_asset_ref).item_id,
        target_id: "",
        target_slot_id: first.slot_id,
      }),
      act("drop_item", { item_id: 5, target_id: first.slot_id }),
      act("drop_item", {
        item_id: optionFor(first.expected_asset_ref).item_id,
      }),
      act("select_item", {
        item_id: optionFor(first.expected_asset_ref).item_id,
        target_id: first.slot_id,
      }),
    ];
    const solve: TimedStep[] = targets.map((t, i) =>
      place(
        optionFor(t.expected_asset_ref).item_id,
        t.slot_id,
        i,
        i % 2 === 0 ? "target_id" : "target_slot_id"
      )
    );

    it(`fixture ${fx}: đặt sai tự gỡ sau nhịp, đặt đè khi đang nháy, đặt đúng khoá ô (allow_retry=true)`, () => {
      const { legacy, primitive } = build(true);
      const wrong = wrongFor(first.expected_asset_ref).item_id;
      const right = optionFor(first.expected_asset_ref).item_id;
      const script: TimedStep[] = [
        ...junk,
        // Bước âm/0 không lùi nhịp (legacy kẹp `Math.max(0, deltaMs)`): đủ nhịp là gỡ.
        place(wrong, first.slot_id, 0),
        tick(-WRONG_FLASH_MS),
        tick(0),
        tick(WRONG_FLASH_MS),
        place(wrong, first.slot_id, 0),
        tick(WRONG_FLASH_MS - 1),
        place(wrong, first.slot_id, 1),
        tick(WRONG_FLASH_MS - 1),
        tick(1),
        tick(WRONG_FLASH_MS),
        place(wrong, first.slot_id, 2),
        tick(100),
        place(right, first.slot_id, 0),
        tick(WRONG_FLASH_MS * 3),
        place(wrong, first.slot_id, 1),
        place(right, first.slot_id, 2),
        ...solve,
        tick(1000),
        ...solve,
      ];
      expectSameTimedRun(
        `đối xứng ${fx}`,
        legacy,
        primitive,
        script,
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: đặt đúng mọi ô thắng cả hai chế độ, thời gian trôi không đổi gì`, () => {
      for (const allowRetry of [true, false]) {
        const { legacy, primitive } = build(allowRetry);
        expectSameTimedRun(
          `đúng ${fx}/${allowRetry}`,
          legacy,
          primitive,
          [...junk, tick(50), ...solve, tick(5000), ...solve],
          same(legacy, primitive)
        );
        expect(primitive.isWon).toBe(true);
      }
    });

    it(`fixture ${fx}: đặt sai đóng màn (allow_retry=false), vật sai vẫn gỡ khi hết nhịp`, () => {
      const { legacy, primitive } = build(false);
      const wrong = wrongFor(first.expected_asset_ref).item_id;
      expectSameTimedRun(
        `đóng ${fx}`,
        legacy,
        primitive,
        [
          ...junk,
          place(wrong, first.slot_id, 1),
          ...solve,
          tick(WRONG_FLASH_MS),
          ...solve,
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });
  }
});

// --- grid-rule/pattern (motif) ≡ GT-036 ----------------------------------------------------

function motifPrimitive(
  content: GT036Content,
  difficulty: GT036Difficulty
): GridRulePrimitive {
  return new GridRulePrimitive({
    variant: "pattern",
    rule: "motif",
    palette: content.palette.map((p) => p.id),
    trackLength: content.track_length,
    minRepetitions: content.min_repetitions,
    strictness: difficulty.strictness,
  });
}

describe("grid-rule/pattern (motif) ≡ GT-036", () => {
  const cases = GT036_FIXTURES.flatMap((f) =>
    (["relaxed", "strict"] as const).map((strictness) => ({
      name: `${f.id} (${strictness})`,
      content: f.content,
      difficulty: { ...f.difficulty, strictness },
    }))
  );
  for (const { name, content, difficulty } of cases) {
    const ids = content.palette.map((p) => p.id);
    const a = required(ids[0], "hạt");
    const b = required(ids[1], "hạt");
    const reps = content.min_repetitions;
    const build = () => {
      const legacy = new GT036Session(content, difficulty, 1);
      legacy.prepareRound("5-6");
      return { legacy, primitive: motifPrimitive(content, difficulty) };
    };
    const same =
      (
        legacy: InstanceType<typeof GT036Session>,
        primitive: GridRulePrimitive
      ) =>
      (where: string): void => {
        const rules = required(primitive.motif, "luật motif");
        expect(rules.track, `${where} đường ray`).toEqual(legacy.placedItems);
        expect(rules.selected, `${where} hạt đang chọn`).toBe(
          legacy.selectedPaletteId
        );
        expect(rules.detected, `${where} kết quả chấm`).toEqual(
          legacy.detectedRule
        );
        expect(primitive.isWon, `${where} thắng`).toBe(legacy.isWin);
      };
    const put = (
      slot: number,
      id?: string,
      type = "place_element"
    ): GameAction =>
      act(
        type,
        id === undefined
          ? { slotIndex: slot }
          : { slotIndex: slot, elementId: id }
      );
    const submit = act("submit_creation", {});
    const motif = (len: number): string[] =>
      Array.from({ length: len }, (_, i) => (i % 2 === 0 ? a : b));
    const placeAll = (items: readonly string[]): GameAction[] =>
      items.map((id, i) => put(i, id));
    const junk: GameAction[] = [
      ...JUNK,
      act("select_palette", { paletteId: "khong-co" }),
      act("select_palette", {}),
      act("place_element", {}),
      act("place_element", { slotIndex: -1, elementId: a }),
      act("place_element", { slotIndex: content.track_length, elementId: a }),
      act("place_element", { slotIndex: "0", elementId: a }),
      act("remove_element", { slotIndex: content.track_length }),
      act("remove_element", { slotIndex: -1 }),
      act("clear_track", {}),
      act("clear", {}),
      act("submit_creation", { paletteId: a }),
    ];

    it(`${name}: nộp dãy chưa đạt rồi sửa lại đến khi thắng`, () => {
      const { legacy, primitive } = build();
      const lengthWin = reps * 2;
      expectSameRun(
        name,
        legacy,
        primitive,
        [
          ...junk,
          submit,
          act("select_palette", { paletteId: b }),
          put(0),
          put(1),
          put(2),
          put(1, a),
          submit,
          act("palette", { paletteId: a }),
          put(0, undefined, "place"),
          put(3, b),
          act("remove", { slotIndex: 3 }),
          act("remove_element", { slotIndex: 3 }),
          act("clear_track", {}),
          ...placeAll(Array.from({ length: lengthWin }, () => a)),
          submit,
          act("clear", {}),
          put(0, a),
          put(2, b),
          submit,
          ...placeAll(motif(lengthWin)),
          act("remove_element", { slotIndex: 0 }),
          submit,
          put(0, a),
          ...(lengthWin < content.track_length ? [put(lengthWin, a)] : []),
          submit,
          act("submit", {}),
          put(0, b),
          act("clear_track", {}),
          ...placeAll(motif(lengthWin)),
          submit,
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`${name}: phần dư đuôi dở dang chỉ đạt khi nới (relaxed) và dãy ngắt quãng chỉ tính phần liên tục`, () => {
      const { legacy, primitive } = build();
      const tail = reps * 2 + 1;
      const steps: GameAction[] = [];
      if (tail <= content.track_length) {
        steps.push(...placeAll(motif(tail)), submit, act("clear_track", {}));
      }
      steps.push(
        ...placeAll(motif(reps * 2)).slice(0, 2),
        put(3, a),
        submit,
        ...placeAll(motif(reps * 2)),
        submit
      );
      expectSameRun(name, legacy, primitive, steps, same(legacy, primitive));
    });

    it(`${name}: dãy một loại hạt không phải quy luật`, () => {
      const { legacy, primitive } = build();
      expectSameRun(
        name,
        legacy,
        primitive,
        [
          ...placeAll(Array.from({ length: content.track_length }, () => a)),
          submit,
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(false);
    });
  }
});

// --- grid-rule/pattern (weave) ≡ GT-033 ----------------------------------------------------

function weavePrimitive(
  content: GT033Content,
  solution: readonly string[],
  allowRetry: boolean
): GridRulePrimitive {
  return new GridRulePrimitive({
    variant: "pattern",
    rule: "weave",
    rows: content.grid.rows,
    cols: content.grid.cols,
    palette: content.palette.map((p) => p.color_id),
    cells: content.cells,
    solution: [...solution],
    allowRetry,
  });
}

describe("grid-rule/pattern (weave) ≡ GT-033", () => {
  for (const [fx, fixture] of GT033_FIXTURES.entries()) {
    const content: GT033Content = fixture.content;
    const difficulty: GT033Difficulty = fixture.difficulty;
    const total = content.grid.rows * content.grid.cols;
    const build = (allowRetry: boolean) => {
      const legacy = new GT033Session(
        content,
        { ...difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("5-6");
      const solution = Array.from({ length: total }, (_, i) =>
        required(legacy.getExpectedColorAt(i), "màu lời giải")
      );
      return {
        legacy,
        primitive: weavePrimitive(content, solution, allowRetry),
        solution,
      };
    };
    const same =
      (
        legacy: InstanceType<typeof GT033Session>,
        primitive: GridRulePrimitive
      ) =>
      (where: string): void => {
        const rules = required(primitive.weave, "luật weave");
        expect(rules.cells, `${where} lưới`).toEqual(legacy.getPlacedCells());
        expect(rules.selected, `${where} màu đang chọn`).toBe(
          legacy.getSelectedColorId()
        );
        expect(
          primitive.isClosed || primitive.isWon,
          `${where} nhận input`
        ).toBe(!legacy.isAcceptingInput());
      };
    const blanks = content.cells.flatMap((c, i) => (c === null ? [i] : []));
    const given = required(
      content.cells.findIndex((c) => c !== null),
      "ô cho sẵn"
    );
    const first = required(blanks[0], "ô trống");
    const palette = content.palette.map((p) => p.color_id);
    const { solution } = build(true);
    const rightAt = (i: number): string => required(solution[i], "màu đúng");
    const wrongAt = (i: number): string =>
      required(
        palette.find((c) => c !== rightAt(i)),
        "màu sai"
      );
    const PLACE = ["place_yarn", "tap_cell", "fill_cell", "drop_yarn"] as const;
    const KEYS = ["cell_index", "index", "slot_index"] as const;
    const put = (
      cell: number,
      color: string | undefined,
      style = 0
    ): GameAction => {
      const data: Record<string, string | number> = {
        [KEYS[style % KEYS.length] ?? "cell_index"]:
          style % 5 === 4 ? String(cell) : cell,
      };
      if (color !== undefined) {
        data.color_id = color;
      }
      return act(PLACE[style % PLACE.length] ?? "place_yarn", data);
    };
    const pick = (color: string, style = 0): GameAction => {
      const actions = [
        act("select_palette", { color_id: color }),
        act("select_color", { id: color }),
        act("pick_yarn", { color_id: color }),
      ];
      return required(actions[style % actions.length], "action chọn màu");
    };
    const take = (
      cell: number,
      type: "remove_yarn" | "undo_yarn" = "remove_yarn"
    ): GameAction => act(type, { cell_index: cell });
    const junk: GameAction[] = [
      ...JUNK,
      put(given, rightAt(given)),
      put(total, rightAt(first)),
      put(-1, rightAt(first)),
      act("place_yarn", {}),
      act("place_yarn", { cell_index: first }),
      act("place_yarn", { cell_index: first, color_id: "" }),
      act("place_yarn", { cell_index: 1.5, color_id: rightAt(first) }),
      act("place_yarn", { cell_index: "x", color_id: rightAt(first) }),
      act("select_palette", { color_id: "khong-co" }),
      act("select_palette", {}),
      act("select_color", "chuoi"),
      take(first),
      take(given),
      take(total),
      act("remove_yarn", {}),
      act("khong_biet", { cell_index: first, color_id: rightAt(first) }),
    ];
    const winning = blanks.map((i, k) => put(i, rightAt(i), k));

    it(`fixture ${fx}: chọn màu, đặt sai rồi gỡ, đặt đúng đến khi thắng (allow_retry=true)`, () => {
      const { legacy, primitive } = build(true);
      const script: GameAction[] = [
        ...junk,
        pick(rightAt(first), 0),
        put(first, undefined, 1),
        take(first, "undo_yarn"),
        pick(wrongAt(first), 1),
        put(first, undefined, 2),
        put(first, rightAt(first), 3),
        take(first),
        put(first, wrongAt(first), 4),
        put(first, rightAt(first), 5),
        pick(wrongAt(first), 2),
        ...blanks.slice(1).map((i, k) => put(i, undefined, k)),
        ...blanks
          .slice(1)
          .flatMap((i) => [
            take(i),
            put(i, wrongAt(i), 1),
            put(i, rightAt(i), 2),
          ]),
        put(first, wrongAt(first)),
        ...winning,
        take(first),
        put(first, wrongAt(first)),
      ];
      expectSameRun(
        `dệt ${fx}`,
        legacy,
        primitive,
        script,
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: đặt đúng thẳng thắng cả hai chế độ`, () => {
      for (const allowRetry of [true, false]) {
        const { legacy, primitive } = build(allowRetry);
        expectSameRun(
          `đúng ${fx}/${allowRetry}`,
          legacy,
          primitive,
          [...junk, ...winning, ...winning],
          same(legacy, primitive)
        );
        expect(primitive.isWon).toBe(true);
      }
    });

    it(`fixture ${fx}: đặt sai đóng màn (allow_retry=false)`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        `đóng ${fx}`,
        legacy,
        primitive,
        [
          ...junk,
          pick(rightAt(first), 0),
          put(first, wrongAt(first), 1),
          put(first, rightAt(first), 2),
          take(first),
          ...winning,
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });
  }
});

// --- Lệch có chủ đích (action legacy không bao giờ sinh) ------------------------------------

describe("grid-rule: lệch có chủ đích so với legacy, ghi rõ để khi thay template còn chốt tập action", () => {
  const motifFixture = required(GT036_FIXTURES[0], "fixture GT-036");
  const weaveFixture = required(GT033_FIXTURES[0], "fixture GT-033");

  it("motif: hạt ngoài bảng hạt và chỉ số ô không nguyên bị bỏ qua (legacy nhận id lạ trong payload)", () => {
    const legacy = new GT036Session(
      motifFixture.content,
      motifFixture.difficulty,
      1
    );
    legacy.prepareRound("5-6");
    const primitive = motifPrimitive(
      motifFixture.content,
      motifFixture.difficulty
    );
    const unknown = act("place_element", {
      slotIndex: 0,
      elementId: "khong-co",
    });
    const fractional = act("place_element", {
      slotIndex: 1.5,
      elementId: required(motifFixture.content.palette[0], "hạt").id,
    });
    expect(primitive.dispatch(unknown)).toEqual({
      valid: false,
      feedback: "none",
    });
    expect(primitive.dispatch(fractional)).toEqual({
      valid: false,
      feedback: "none",
    });
    expect(primitive.motif?.track.every((t) => t === null)).toBe(true);
    // Legacy ghi hạt lạ vào ray (shell không bao giờ gửi action này).
    expect(legacy.validateAction(unknown).valid).toBe(true);
  });

  it("weave: màu ngoài bảng màu bị bỏ qua, không ghi vào lưới (legacy ghi và chấm sai)", () => {
    const content = weaveFixture.content;
    const legacy = new GT033Session(content, weaveFixture.difficulty, 1);
    legacy.prepareRound("5-6");
    const solution = Array.from(
      { length: content.grid.rows * content.grid.cols },
      (_, i) => required(legacy.getExpectedColorAt(i), "màu lời giải")
    );
    const primitive = weavePrimitive(content, solution, true);
    const blank = required(content.cells.indexOf(null), "ô trống");
    const unknown = act("place_yarn", {
      cell_index: blank,
      color_id: "khong-co",
    });
    expect(primitive.dispatch(unknown)).toEqual({
      valid: false,
      feedback: "none",
    });
    expect(primitive.weave?.cells[blank]).toBeNull();
    expect(legacy.validateAction(unknown).feedback).toBe("amber_soft");
  });
});

describe("grid-rule/pattern (weave): màu hợp lệ theo luật hàng/cột nhưng không phải đáp án", () => {
  it("lưới thưa (nhiều cách điền hợp lệ): chỉ màu trùng đáp án mới đúng, như legacy", () => {
    const fixture = required(GT033_FIXTURES[0], "fixture GT-033");
    const total = fixture.content.grid.rows * fixture.content.grid.cols;
    const firstGiven = required(
      fixture.content.cells.findIndex((c) => c !== null),
      "ô cho sẵn"
    );
    const content: GT033Content = {
      ...fixture.content,
      cells: fixture.content.cells.map((c, i) => (i === firstGiven ? c : null)),
    };
    const palette = content.palette.map((p) => p.color_id);
    let ambiguous = 0;
    for (let cell = 0; cell < total; cell++) {
      if (cell === firstGiven) {
        continue;
      }
      for (const color of palette) {
        const legacy = new GT033Session(
          content,
          { ...fixture.difficulty, allow_retry: true },
          1
        );
        legacy.prepareRound("5-6");
        const solution = Array.from({ length: total }, (_, i) =>
          required(legacy.getExpectedColorAt(i), "màu lời giải")
        );
        const primitive = weavePrimitive(content, solution, true);
        const action = act("place_yarn", { cell_index: cell, color_id: color });
        const candidate = content.cells.map((c, i) => (i === cell ? color : c));
        if (
          color !== solution[cell] &&
          areWeaveCellsValid(
            content.grid.rows,
            content.grid.cols,
            candidate,
            palette.length
          )
        ) {
          ambiguous += 1;
        }
        expectSameRun(
          `ô ${cell} màu ${color}`,
          legacy,
          primitive,
          [action],
          () => undefined
        );
      }
    }
    expect(ambiguous).toBeGreaterThan(0);
  });

  it("sợi sai còn nằm trên lưới làm sợi ĐÚNG đáp án ở ô cùng hàng/cột bị chấm sai, như legacy", () => {
    const fixture = required(GT033_FIXTURES[0], "fixture GT-033");
    const { rows, cols } = fixture.content.grid;
    const total = rows * cols;
    const firstGiven = required(
      fixture.content.cells.findIndex((c) => c !== null),
      "ô cho sẵn"
    );
    const content: GT033Content = {
      ...fixture.content,
      cells: fixture.content.cells.map((c, i) => (i === firstGiven ? c : null)),
    };
    const palette = content.palette.map((p) => p.color_id);
    const blanks = content.cells.flatMap((c, i) => (c === null ? [i] : []));
    const pairOf = (sameLine: (x: number, y: number) => boolean) => {
      for (const x of blanks) {
        for (const y of blanks) {
          if (x !== y && sameLine(x, y)) {
            return [x, y] as const;
          }
        }
      }
      return null;
    };
    const lines = {
      hàng: pairOf((x, y) => Math.floor(x / cols) === Math.floor(y / cols)),
      cột: pairOf((x, y) => x % cols === y % cols),
    };
    for (const [line, pair] of Object.entries(lines)) {
      const [first, second] = required(pair, `hai ô trống cùng ${line}`);
      const legacy = new GT033Session(
        content,
        { ...fixture.difficulty, allow_retry: true },
        1
      );
      legacy.prepareRound("5-6");
      const solution = Array.from({ length: total }, (_, i) =>
        required(legacy.getExpectedColorAt(i), "màu lời giải")
      );
      const primitive = weavePrimitive(content, solution, true);
      const rightSecond = required(solution[second], "màu đúng ô sau");
      const dist =
        line === "hàng"
          ? Math.abs(second - first)
          : Math.abs(second - first) / cols;
      // Màu sai ở ô đầu được chọn để xung đột với màu ĐÚNG của ô sau theo luật chu kỳ.
      const wrongFirst =
        dist % palette.length === 0
          ? required(
              palette.find((c) => c !== solution[first]),
              "màu sai"
            )
          : rightSecond;
      expect(wrongFirst).not.toBe(solution[first]);
      const verdicts = [
        act("place_yarn", { cell_index: first, color_id: wrongFirst }),
        act("place_yarn", { cell_index: second, color_id: rightSecond }),
      ].map((action, index) => {
        const expected = legacyDispatch(legacy, action);
        expect(
          primitive.dispatch(action),
          `cùng ${line} bước ${index}`
        ).toEqual(expected);
        expect(
          primitive.weave?.cells,
          `cùng ${line} bước ${index} lưới`
        ).toEqual(legacy.getPlacedCells());
        return expected;
      });
      // Ô sau mang đúng màu đáp án nhưng phá luật cùng hàng/cột với sợi sai: legacy chấm sai.
      expect(verdicts[1], `cùng ${line}: đúng đáp án nhưng phá luật`).toEqual(
        ACTION_RETRY
      );
    }
  });
});
