import type { GameAction, GameActionValue } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import {
  type HuntParams,
  HuntRules,
  HuntSchema,
  SelectParamsSchema,
  SelectPrimitive,
} from "#src/primitives/select/select-primitive";
import { isBrokenGT037Symbol } from "#src/templates/GT-037/board-builder";
import { GT037_FIXTURES } from "#src/templates/GT-037/fixtures";
import { GT037Session } from "#src/templates/GT-037/session";
import type {
  GT037Content,
  GT037Difficulty,
} from "#src/templates/GT-037/template";
import { fuzzSameRun, type Rand } from "./parity-fuzz";
import { act, JUNK, required } from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương `select/scene` + `hunt` ≡ GT-037 (6.2, GT-037 rời `grid-rule/fill`). Cùng chuỗi
 * `GameAction` và bước thời gian vào session legacy (`validateAction`+`commit`+`update` thật) và
 * primitive, so từng bước phán quyết, thắng và trạng thái NỘI BỘ (ô đã tìm, thứ tự chạm, lần chạm
 * nhầm, lần nộp, đóng màn, `round_completed`), cả `finish_mode` auto/declare × `allow_retry`
 * true/false × hai hồ sơ tuổi. `update(ms)` của legacy chỉ đổi hiệu ứng nên primitive KHÔNG có
 * `tick`; test khẳng định bước thời gian không đổi luật. Không phủ: sinh bảng từ hạt giống
 * (adapter dựng bảng), `toAction` (hình học chạm), gợi ý, render.
 */

const FUZZ = 120;

interface Setup {
  readonly legacy: GT037Session;
  readonly primitive: HuntHarness;
  readonly compareState: (where: string) => void;
}

/** Primitive + `tick` rỗng: thời gian không có tác dụng gì ở luật tìm-hết-đích. */
class HuntHarness {
  readonly inner: SelectPrimitive;

  constructor(inner: SelectPrimitive) {
    this.inner = inner;
  }

  dispatch(action: GameAction): ReturnType<SelectPrimitive["dispatch"]> {
    return this.inner.dispatch(action);
  }

  checkWinCondition(): boolean {
    return this.inner.checkWinCondition();
  }

  tick(_deltaMs: number): null {
    return null;
  }
}

function huntParamsOf(
  legacy: GT037Session,
  finishMode: "auto" | "declare"
): HuntParams {
  return HuntSchema.parse({
    finishMode,
    slots: legacy.boardSymbols.map((sym) => ({
      symbolId: sym.id,
      isTarget: legacy.targetSet.has(sym.id),
      broken: isBrokenGT037Symbol(sym),
    })),
  });
}

function eventsOf(legacy: GT037Session, name: string): readonly object[] {
  return legacy
    .getTelemetry()
    .events.filter((e) => e.event_name === name)
    .map((e) => e.data ?? {});
}

function build(
  content: GT037Content,
  difficulty: GT037Difficulty,
  band: "4-5" | "5-6",
  seed = 7
): Setup {
  const legacy = new GT037Session(content, difficulty, seed);
  legacy.prepareRound(band);
  const finishMode = difficulty.finish_mode ?? "auto";
  const params = huntParamsOf(legacy, finishMode);
  const inner = new SelectPrimitive({
    variant: "scene",
    allowRetry: difficulty.allow_retry !== false,
    hunt: params,
  });
  const primitive = new HuntHarness(inner);
  const compareState = (where: string): void => {
    const hunt = required(inner.hunt, "luật hunt");
    expect(hunt.getFoundSlots(), `${where} ô đã tìm`).toEqual([
      ...legacy.foundTargets,
    ]);
    expect(hunt.getOrder(), `${where} thứ tự chạm`).toEqual(
      legacy.order.map((o) => ({
        slotIndex: o.slotIndex,
        symbolId: o.symbolId,
        isTarget: o.isTarget,
      }))
    );
    expect(hunt.getCommissions(), `${where} chạm nhầm`).toEqual(
      legacy.commissions.map((c) => ({
        slotIndex: c.slotIndex,
        symbolId: c.symbolId,
      }))
    );
    expect(hunt.requiredFoundCount, `${where} số đích cần`).toBe(
      legacy.effectiveTargetCopies
    );
    expect(hunt.getDeclarations(), `${where} lần nộp`).toEqual(
      eventsOf(legacy, "selection_submitted").map((d) =>
        Reflect.get(d, "is_correct")
      )
    );
    expect(
      eventsOf(legacy, "item_selected"),
      `${where} telemetry item_selected`
    ).toEqual(
      hunt.getOrder().map((o) => ({
        item_id: o.symbolId,
        is_correct: o.isTarget,
        commission: !o.isTarget,
      }))
    );
    expect(inner.isWon, `${where} thắng`).toBe(legacy.checkWinCondition());
    // Legacy đóng màn bằng `roundClosedOnWrong` (riêng tư): quan sát qua cổng input.
    expect(legacy.isAcceptingInput(), `${where} nhận input`).toBe(
      !(inner.isWon || inner.isClosed)
    );
    expect(
      eventsOf(legacy, "round_completed").length,
      `${where} round_completed`
    ).toBe(inner.isWon || inner.isClosed ? 1 : 0);
    expect(hunt.wrongAttempts, `${where} lần sai`).toBe(
      legacy.commissions.length +
        hunt.getDeclarations().filter((d) => !d).length
    );
  };
  return { legacy, primitive, compareState };
}

const tap = (
  slotIndex: GameActionValue,
  symbolId: GameActionValue
): GameAction => act("tap_symbol", { slotIndex, symbolId });
const declare = (): GameAction => act("commit_declare", {});

interface BoardView {
  readonly targets: readonly number[];
  readonly others: readonly number[];
  readonly idOf: (slot: number) => string;
}

function boardOf(legacy: GT037Session): BoardView {
  const targets: number[] = [];
  const others: number[] = [];
  for (const [index, sym] of legacy.boardSymbols.entries()) {
    if (isBrokenGT037Symbol(sym)) {
      continue;
    }
    (legacy.targetSet.has(sym.id) ? targets : others).push(index);
  }
  return {
    targets,
    others,
    idOf: (slot) => required(legacy.boardSymbols[slot], "ô").id,
  };
}

const FIXTURES = GT037_FIXTURES.map((fixture) => ({
  name: fixture.id,
  content: fixture.content,
  difficulty: fixture.difficulty,
}));

const MODES = [
  { finish: "auto", retry: true },
  { finish: "auto", retry: false },
  { finish: "declare", retry: true },
  { finish: "declare", retry: false },
] as const;

describe("select/scene hunt ≡ GT-037 (tầng luật)", () => {
  for (const fx of FIXTURES) {
    for (const band of ["4-5", "5-6"] as const) {
      for (const mode of MODES) {
        const label = `${fx.name} ${band} ${mode.finish} retry=${mode.retry}`;
        const difficulty: GT037Difficulty = {
          ...fx.difficulty,
          finish_mode: mode.finish,
          allow_retry: mode.retry,
        };

        it(`${label}: tìm đủ đích rồi (declare) nộp`, () => {
          const { legacy, primitive, compareState } = build(
            fx.content,
            difficulty,
            band
          );
          const board = boardOf(legacy);
          const script: TimedStep[] = [
            ...JUNK,
            act("tap_symbol", null),
            act("tap_symbol", {}),
            tap(0, 5),
            tap("0", "x"),
            tap(Number.NaN, "x"),
            tap(Number.POSITIVE_INFINITY, "x"),
            tap(-1, "x"),
            tap(1.5, "x"),
            tap(9999, "x"),
            act("tap_symbol", { slotIndex: 0 }),
            declare(),
            tick(16),
            ...board.targets.flatMap((slot): TimedStep[] => [
              tap(slot, board.idOf(slot)),
              tick(400),
              tap(slot, board.idOf(slot)),
            ]),
            declare(),
            declare(),
            ...board.others.map((slot) => tap(slot, board.idOf(slot))),
          ];
          expectSameTimedRun(label, legacy, primitive, script, compareState);
          const hunt = required(primitive.inner.hunt, "hunt");
          if (mode.retry) {
            expect(primitive.inner.isWon).toBe(true);
            if (mode.finish === "declare") {
              expect(hunt.getDeclarations().at(-1)).toBe(true);
            }
          } else {
            // `commit_declare` đầu tiên (trước khi tìm) là nộp thiếu — legacy xử lý nó cả ở chế
            // độ auto — nên đóng màn: mọi action sau đó bị bỏ qua.
            expect(primitive.inner.isWon).toBe(false);
            expect(primitive.inner.isClosed).toBe(true);
            expect(hunt.getDeclarations()).toEqual([false]);
            expect(hunt.getFoundSlots()).toEqual([]);
          }
        });

        it(`${label}: chạm nhiễu trước rồi tìm đủ`, () => {
          const { legacy, primitive, compareState } = build(
            fx.content,
            difficulty,
            band
          );
          const board = boardOf(legacy);
          const firstOther = required(board.others[0], "ô nhiễu");
          const secondOther = board.others[1] ?? firstOther;
          const script: TimedStep[] = [
            tap(firstOther, board.idOf(firstOther)),
            tick(2000),
            tap(firstOther, board.idOf(firstOther)),
            tap(secondOther, board.idOf(secondOther)),
            declare(),
            ...board.targets.map((slot) => tap(slot, board.idOf(slot))),
            declare(),
          ];
          expectSameTimedRun(label, legacy, primitive, script, compareState);
          if (mode.retry) {
            expect(primitive.inner.isWon).toBe(true);
          } else {
            // Lần chạm nhiễu đầu đóng màn: không thắng được nữa.
            expect(primitive.inner.isWon).toBe(false);
            expect(primitive.inner.isClosed).toBe(true);
            expect(
              required(primitive.inner.hunt, "hunt").getOrder()
            ).toHaveLength(1);
          }
        });

        it(`${label}: nộp thiếu rồi bỏ dở`, () => {
          const { legacy, primitive, compareState } = build(
            fx.content,
            difficulty,
            band
          );
          const board = boardOf(legacy);
          const first = required(board.targets[0], "ô đích");
          const script: TimedStep[] = [
            declare(),
            tap(first, board.idOf(first)),
            declare(),
            declare(),
            tap(first, board.idOf(first)),
            tick(100),
            tap(required(board.others[0], "ô nhiễu"), "x"),
          ];
          expectSameTimedRun(label, legacy, primitive, script, compareState);
        });
      }
    }
  }

  it("tìm đích CUỐI ở chế độ auto ra phản hồi level_celebrate; đích thường ra pop_celebrate", () => {
    const fx = required(FIXTURES[0], "fixture");
    const { legacy, primitive } = build(fx.content, fx.difficulty, "5-6");
    const board = boardOf(legacy);
    const feedbacks: string[] = [];
    for (const slot of board.targets) {
      feedbacks.push(primitive.dispatch(tap(slot, board.idOf(slot))).feedback);
    }
    expect(feedbacks.slice(0, -1).every((f) => f === "pop_celebrate")).toBe(
      true
    );
    expect(feedbacks.at(-1)).toBe("level_celebrate");
  });

  it("declare: tìm đủ chưa thắng; đích cuối chỉ pop_celebrate, nộp đủ mới level_celebrate", () => {
    const fx = required(FIXTURES[2], "fixture declare");
    const { legacy, primitive, compareState } = build(
      fx.content,
      { ...fx.difficulty, finish_mode: "declare" },
      "5-6"
    );
    const board = boardOf(legacy);
    const script: TimedStep[] = board.targets.map((slot) =>
      tap(slot, board.idOf(slot))
    );
    expectSameTimedRun("declare", legacy, primitive, script, compareState);
    expect(primitive.checkWinCondition()).toBe(false);
    expect(legacy.checkWinCondition()).toBe(false);
    expectSameTimedRun("nộp", legacy, primitive, [declare()], compareState);
    expect(primitive.checkWinCondition()).toBe(true);
    expect(legacy.checkWinCondition()).toBe(true);
    expect(required(primitive.inner.hunt, "hunt").getDeclarations()).toEqual([
      true,
    ]);
  });

  it("ô hỏng: không chạm được, không tính vào số đích cần tìm", () => {
    const fx = required(FIXTURES[0], "fixture");
    const content: GT037Content = {
      ...fx.content,
      symbols: [
        ...fx.content.symbols,
        {
          id: "hong",
          asset: { kind: "emoji", ref: "EMJ-broken" },
          orientation_free: true,
        },
      ],
      confusable_ids: ["hong"],
    };
    for (const mode of MODES) {
      const { legacy, primitive, compareState } = build(
        content,
        { ...fx.difficulty, finish_mode: mode.finish, allow_retry: mode.retry },
        "5-6"
      );
      const brokenSlots = legacy.boardSymbols
        .map((sym, i) => (sym.id === "hong" ? i : -1))
        .filter((i) => i >= 0);
      expect(brokenSlots.length).toBeGreaterThan(0);
      const board = boardOf(legacy);
      const script: TimedStep[] = [
        ...brokenSlots.map((slot) => tap(slot, "hong")),
        ...board.targets.map((slot) => tap(slot, board.idOf(slot))),
        declare(),
      ];
      expectSameTimedRun(
        `hỏng ${mode.finish} retry=${mode.retry}`,
        legacy,
        primitive,
        script,
        compareState
      );
      expect(
        required(primitive.inner.hunt, "hunt")
          .getOrder()
          .some((o) => o.symbolId === "hong")
      ).toBe(false);
    }
  });

  it("đích trùng hoàn toàn với ô hỏng: số đích cần chỉ đếm ô chạm được", () => {
    const fx = required(FIXTURES[0], "fixture");
    const content: GT037Content = {
      ...fx.content,
      symbols: fx.content.symbols.map((sym) =>
        sym.id === "circle"
          ? { ...sym, asset: { kind: "emoji" as const, ref: "EMJ-broken" } }
          : sym
      ),
      target_ids: ["circle", "square"],
    };
    const { legacy, primitive, compareState } = build(
      content,
      fx.difficulty,
      "5-6"
    );
    const board = boardOf(legacy);
    expectSameTimedRun(
      "đích hỏng",
      legacy,
      primitive,
      board.targets.map((slot) => tap(slot, board.idOf(slot))),
      compareState
    );
  });

  it("-0 và chỉ số ô trùng cú pháp: cùng ngữ nghĩa mảng ở cả hai phía", () => {
    const fx = required(FIXTURES[0], "fixture");
    const { legacy, primitive, compareState } = build(
      fx.content,
      fx.difficulty,
      "5-6"
    );
    const board = boardOf(legacy);
    const slot = required(board.targets[0], "ô đích");
    expectSameTimedRun(
      "-0",
      legacy,
      primitive,
      [
        tap(-0, board.idOf(0)),
        tap(0, board.idOf(0)),
        tap(slot, board.idOf(slot)),
      ],
      compareState
    );
  });

  it("symbolId trong action không cần khớp bảng: luật dựa trên chỉ số ô (như legacy)", () => {
    const fx = required(FIXTURES[0], "fixture");
    const { legacy, primitive, compareState } = build(
      fx.content,
      fx.difficulty,
      "5-6"
    );
    const board = boardOf(legacy);
    const first = required(board.targets[0], "ô đích");
    const other = required(board.others[0], "ô nhiễu");
    expectSameTimedRun(
      "symbolId lạ",
      legacy,
      primitive,
      [tap(first, "ten-la"), tap(other, board.idOf(first)), tap(first, "")],
      compareState
    );
  });

  it("ngẫu nhiên tất định: mọi action × thời gian × 4 chế độ × 2 hồ sơ tuổi × 3 fixture", () => {
    for (const fx of FIXTURES) {
      for (const band of ["4-5", "5-6"] as const) {
        for (const mode of MODES) {
          const difficulty: GT037Difficulty = {
            ...fx.difficulty,
            finish_mode: mode.finish,
            allow_retry: mode.retry,
          };
          const probe = build(fx.content, difficulty, band).legacy;
          const n = probe.boardSymbols.length;
          const gen = (r: Rand): GameAction => {
            const slot = r.pick([
              r.int(n),
              r.int(n),
              r.int(n),
              r.int(n),
              -1,
              n,
              1.5,
              Number.NaN,
            ]);
            switch (r.int(8)) {
              case 0:
                return declare();
              case 1:
                return r.pick(JUNK);
              case 2:
                return act(
                  "tap_symbol",
                  r.pick([null, {}, { slotIndex: slot }, { symbolId: "x" }])
                );
              default:
                return tap(slot, probe.boardSymbols[r.int(n)]?.id ?? "x");
            }
          };
          fuzzSameRun(
            `hunt ${fx.name} ${band} ${mode.finish}/${mode.retry}`,
            Math.ceil(FUZZ / 6),
            () => build(fx.content, difficulty, band),
            gen
          );
        }
      }
    }
  });
});

describe("hợp đồng hunt chặn màn không thể thắng", () => {
  const ok = {
    slots: [
      { symbolId: "a", isTarget: true },
      { symbolId: "b", isTarget: false },
    ],
  };

  it("hợp lệ tối thiểu; mặc định finishMode auto, broken false", () => {
    const parsed = HuntSchema.parse(ok);
    expect(parsed.finishMode).toBe("auto");
    expect(parsed.slots.every((s) => s.broken === false)).toBe(true);
  });

  it("từ chối: không có đích, mọi đích hỏng, ít hơn 2 ô, id rỗng", () => {
    expect(
      HuntSchema.safeParse({
        slots: [
          { symbolId: "a", isTarget: false },
          { symbolId: "b", isTarget: false },
        ],
      }).success
    ).toBe(false);
    expect(
      HuntSchema.safeParse({
        slots: [
          { symbolId: "a", isTarget: true, broken: true },
          { symbolId: "b", isTarget: false },
        ],
      }).success
    ).toBe(false);
    expect(
      HuntSchema.safeParse({ slots: [{ symbolId: "a", isTarget: true }] })
        .success
    ).toBe(false);
    expect(
      HuntSchema.safeParse({
        slots: [
          { symbolId: "", isTarget: true },
          { symbolId: "b", isTarget: false },
        ],
      }).success
    ).toBe(false);
    expect(HuntSchema.safeParse({ ...ok, finishMode: "khac" }).success).toBe(
      false
    );
  });

  it("select: hunt chỉ đi với scene, không đi cùng options hay spot", () => {
    expect(
      SelectParamsSchema.safeParse({ variant: "single", hunt: ok }).success
    ).toBe(false);
    expect(
      SelectParamsSchema.safeParse({
        variant: "scene",
        hunt: ok,
        options: [{ id: "a", isCorrect: true }],
      }).success
    ).toBe(false);
    expect(
      SelectParamsSchema.safeParse({
        variant: "scene",
        hunt: ok,
        spot: {
          differences: [{ id: "d", leftId: "l", rightId: "r" }],
          requiredFoundCount: 1,
        },
      }).success
    ).toBe(false);
    expect(
      SelectParamsSchema.safeParse({ variant: "scene", hunt: ok }).success
    ).toBe(true);
  });

  it("HuntRules tự bỏ qua mọi action sau khi thắng hoặc đóng màn (không cần lớp bọc)", () => {
    const won = new HuntRules(HuntSchema.parse(ok), true);
    won.commit(tap(0, "a"));
    expect(won.isWon).toBe(true);
    expect(won.validate(tap(1, "b"))).toEqual({
      valid: false,
      feedback: "none",
    });
    expect(won.validate(declare())).toEqual({ valid: false, feedback: "none" });
    won.commit(tap(1, "b"));
    won.commit(declare());
    expect(won.getOrder()).toHaveLength(1);
    expect(won.getDeclarations()).toEqual([]);
    const closed = new HuntRules(HuntSchema.parse(ok), false);
    closed.commit(tap(1, "b"));
    expect(closed.isClosed).toBe(true);
    expect(closed.validate(tap(0, "a"))).toEqual({
      valid: false,
      feedback: "none",
    });
    closed.commit(tap(0, "a"));
    expect(closed.getFoundSlots()).toEqual([]);
  });

  it("reset đưa hunt về trạng thái đầu", () => {
    const primitive = new SelectPrimitive({
      variant: "scene",
      allowRetry: false,
      hunt: ok,
    });
    primitive.dispatch(tap(1, "b"));
    expect(primitive.isClosed).toBe(true);
    primitive.reset();
    expect(primitive.isClosed).toBe(false);
    expect(primitive.wrongAttempts).toBe(0);
    expect(primitive.getSelectedIds()).toEqual([]);
    primitive.dispatch(tap(0, "a"));
    expect(primitive.isWon).toBe(true);
    expect(primitive.getSelectedIds()).toEqual(["0"]);
  });

  it("reset xoá cả lần nộp thiếu (declare): không mang lần sai cũ sang lượt mới", () => {
    const primitive = new SelectPrimitive({
      variant: "scene",
      hunt: { ...ok, finishMode: "declare" },
    });
    primitive.dispatch(declare());
    const hunt = required(primitive.hunt, "luật hunt");
    expect(hunt.getDeclarations()).toEqual([false]);
    expect(primitive.wrongAttempts).toBe(1);
    primitive.reset();
    expect(hunt.getDeclarations()).toEqual([]);
    expect(primitive.wrongAttempts).toBe(0);
  });
});

describe("legacy GT-037 chỉ sinh hai loại action (phủ đủ trong test)", () => {
  it("toAction: chạm ô -> tap_symbol {slotIndex, symbolId}; commit -> commit_declare chỉ khi declare", () => {
    const fx = required(FIXTURES[2], "fixture declare");
    const auto = new GT037Session(
      fx.content,
      { ...fx.difficulty, finish_mode: "auto" },
      3
    );
    auto.prepareRound("5-6");
    const declareSession = new GT037Session(
      fx.content,
      { ...fx.difficulty, finish_mode: "declare" },
      3
    );
    declareSession.prepareRound("5-6");
    const slot = required(declareSession.slots[0], "slot");
    const sym = required(declareSession.boardSymbols[0], "ký hiệu");
    expect(
      declareSession.toAction({ type: "tap", x: slot.x, y: slot.y, timeMs: 0 })
    ).toEqual({
      type: "tap_symbol",
      data: { slotIndex: 0, symbolId: sym.id },
    });
    expect(declareSession.toAction({ type: "commit", timeMs: 0 })).toEqual({
      type: "commit_declare",
      data: {},
    });
    expect(auto.toAction({ type: "commit", timeMs: 0 })).toBeNull();
    expect(auto.toAction({ type: "stroke", points: [], timeMs: 0 })).toBeNull();
  });
});
