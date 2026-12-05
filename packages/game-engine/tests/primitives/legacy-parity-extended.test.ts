import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import {
  type PlaceParams,
  PlacePrimitive,
} from "#src/primitives/place/place-primitive";
import {
  type SelectParams,
  SelectPrimitive,
} from "#src/primitives/select/select-primitive";
import { GT009_FIXTURES } from "#src/templates/GT-009/fixtures";
import { GT009Session } from "#src/templates/GT-009/session";
import { GT010_FIXTURES } from "#src/templates/GT-010/fixtures";
import { SubstitutionSession } from "#src/templates/GT-010/session";
import { GT011_FIXTURES } from "#src/templates/GT-011/fixtures";
import { GT011Session } from "#src/templates/GT-011/session";
import { GT018_FIXTURES } from "#src/templates/GT-018/fixtures";
import { GT018Session } from "#src/templates/GT-018/session";
import { GT023_FIXTURES } from "#src/templates/GT-023/fixtures";
import { GT023Session } from "#src/templates/GT-023/session";
import { GT029_FIXTURES } from "#src/templates/GT-029/fixtures";
import { GT029Session } from "#src/templates/GT-029/session";
import { GT030_FIXTURES } from "#src/templates/GT-030/fixtures";
import { GT030Session } from "#src/templates/GT-030/session";
import { GT031_FIXTURES } from "#src/templates/GT-031/fixtures";
import { GT031Session } from "#src/templates/GT-031/session";
import { act, expectSameRun, JUNK, required } from "./parity-harness";

/**
 * Test tương đương đợt 2 của engine-kernel 6.1: `select` có manh mối phụ (GT-009/010/011,
 * một nửa GT-018), `place/slot` kiểu neo (GT-023), `place/valued` (GT-030/031) và
 * `place/remove` (GT-029). Cùng phạm vi như `legacy-parity.test.ts`: luật chọn/đặt
 * (bước 2-3 pipeline), từng bước `{valid, feedback}` + trạng thái thắng + trạng thái
 * tiến độ. KHÔNG phủ render, layout, gợi ý, telemetry.
 */

// --- GT-009: select/single + manh mối phụ -----------------------------------------------

describe("select/single + probes ≡ GT-009", () => {
  for (const [fx, fixture] of GT009_FIXTURES.entries()) {
    const { candidates, clues, answer_candidate_id: answer } = fixture.content;
    const ids = candidates.map((c) => c.candidate_id);
    const wrong = ids.filter((id) => id !== answer);
    const params = (allowRetry: boolean): SelectParams => ({
      variant: "single",
      allowRetry,
      options: candidates.map((c) => ({
        id: c.candidate_id,
        isCorrect: c.candidate_id === answer,
      })),
      probes: [
        {
          actionType: "reveal_clue",
          key: "clue_id",
          kind: "id",
          ids: clues.map((c) => c.clue_id),
        },
        {
          actionType: "toggle_eliminate",
          key: "item_id",
          kind: "id",
          ids,
        },
      ],
    });
    const build = (allowRetry: boolean) => {
      const legacy = new GT009Session(
        fixture.content,
        { ...fixture.difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      const primitive = new SelectPrimitive(params(allowRetry));
      return { legacy, primitive };
    };
    const same = (
      legacy: GT009Session,
      primitive: SelectPrimitive
    ): ((where: string) => void) => {
      return (where) =>
        expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
          primitive.isWon || primitive.isClosed
        );
    };
    const pick = (id: string): GameAction =>
      act("select_item", { item_id: id });
    const clueId = required(clues[0], "manh mối").clue_id;

    it(`fixture ${fx}: manh mối, loại trừ, chọn sai lặp rồi đúng`, () => {
      const { legacy, primitive } = build(true);
      expectSameRun(
        "GT-009",
        legacy,
        primitive,
        [
          ...JUNK,
          act("reveal_clue", { clue_id: clueId }),
          act("reveal_clue", { clue_id: "khong-co" }),
          act("reveal_clue", {}),
          act("reveal_clue", null),
          act("toggle_eliminate", { item_id: required(wrong[0], "ứng viên") }),
          act("toggle_eliminate", { item_id: required(wrong[0], "ứng viên") }),
          act("toggle_eliminate", { item_id: "khong-co" }),
          act("toggle_eliminate", {}),
          ...wrong.flatMap((id) => [pick(id), pick(id)]),
          act("reveal_clue", { clue_id: clueId }),
          pick(answer),
          pick(wrong[0] ?? ""),
          act("reveal_clue", { clue_id: clueId }),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: allow_retry=false, chọn sai đóng màn từng bước`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-009 không thử lại",
        legacy,
        primitive,
        [
          act("reveal_clue", { clue_id: clueId }),
          pick(required(wrong[0], "ứng viên")),
          pick(answer),
          act("reveal_clue", { clue_id: clueId }),
          act("toggle_eliminate", { item_id: answer }),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });
  }
});

// --- GT-010: select/single kiểu giá trị + tra luật --------------------------------------

describe("select/single (answerStyle value) + probes ≡ GT-010", () => {
  for (const [fx, fixture] of GT010_FIXTURES.entries()) {
    const { options, equations } = fixture.content;
    const right = required(
      options.find((o) => o.is_correct),
      "đáp án"
    ).value;
    const wrong = options.filter((o) => !o.is_correct).map((o) => o.value);
    const params = (allowRetry: boolean): SelectParams => ({
      variant: "single",
      answerStyle: "value",
      allowRetry,
      options: options.map((o) => ({
        id: String(o.value),
        isCorrect: o.is_correct,
      })),
      probes: [
        {
          actionType: "look_up_rule",
          kind: "id",
          ids: equations.map((e) => e.equation_id),
        },
      ],
    });
    const build = (allowRetry: boolean) => {
      const legacy = new SubstitutionSession(
        fixture.content,
        { ...fixture.difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      return { legacy, primitive: new SelectPrimitive(params(allowRetry)) };
    };
    const same =
      (legacy: SubstitutionSession, primitive: SelectPrimitive) =>
      (where: string): void =>
        expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
          primitive.isWon || primitive.isClosed
        );
    const eq = required(equations[0], "phương trình").equation_id;

    it(`fixture ${fx}: tra luật, chọn sai (số lạ, không phải số), rồi đúng`, () => {
      const { legacy, primitive } = build(true);
      expectSameRun(
        "GT-010",
        legacy,
        primitive,
        [
          ...JUNK,
          act("look_up_rule", eq),
          act("look_up_rule", "khong-co"),
          act("look_up_rule", 3),
          act("look_up_rule", { equation_id: eq }),
          act("pin_symbol", "x"),
          act("select_value", "3"),
          act("select_value", { value: right }),
          act("select_value", null),
          act("select_value", 9999),
          ...wrong.flatMap((v) => [
            act("select_value", v),
            act("select_value", v),
          ]),
          act("look_up_rule", eq),
          act("select_value", right),
          act("select_value", wrong[0]),
          act("look_up_rule", eq),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: allow_retry=false, số lạ cũng là một lần chọn sai`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-010 không thử lại",
        legacy,
        primitive,
        [
          act("select_value", "3"),
          act("look_up_rule", eq),
          act("select_value", 9999),
          act("select_value", right),
          act("look_up_rule", eq),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });
  }
});

// --- GT-011: select/single + xem ô ma trận ----------------------------------------------

describe("select/single + probes ≡ GT-011", () => {
  for (const [fx, fixture] of GT011_FIXTURES.entries()) {
    const { options, matrix } = fixture.content;
    const cellCount = matrix.rows * matrix.cols;
    const right = required(
      options.find((o) => o.is_correct),
      "đáp án"
    ).option_id;
    const wrong = options.filter((o) => !o.is_correct).map((o) => o.option_id);
    const params = (allowRetry: boolean): SelectParams => ({
      variant: "single",
      allowRetry,
      options: options.map((o) => ({
        id: o.option_id,
        isCorrect: o.is_correct,
      })),
      probes: [
        {
          actionType: "inspect_cell",
          key: "slot_index",
          kind: "index",
          count: cellCount,
        },
      ],
    });
    const build = (allowRetry: boolean) => {
      const legacy = new GT011Session(
        fixture.content,
        { ...fixture.difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      return { legacy, primitive: new SelectPrimitive(params(allowRetry)) };
    };
    const same =
      (legacy: GT011Session, primitive: SelectPrimitive) =>
      (where: string): void =>
        expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
          primitive.isWon || primitive.isClosed
        );
    const pick = (id: string): GameAction =>
      act("select_item", { item_id: id });
    const inspect = (index: GameAction["data"]): GameAction =>
      act("inspect_cell", { slot_index: index });

    it(`fixture ${fx}: xem ô (hợp lệ, ngoài dải, không nguyên), chọn sai rồi đúng`, () => {
      const { legacy, primitive } = build(true);
      expectSameRun(
        "GT-011",
        legacy,
        primitive,
        [
          ...JUNK,
          inspect(0),
          inspect(cellCount - 1),
          inspect(cellCount),
          inspect(-1),
          inspect(1.5),
          inspect("1"),
          act("inspect_cell", {}),
          act("inspect_cell", null),
          ...wrong.flatMap((id) => [pick(id), pick(id), inspect(0)]),
          pick(right),
          inspect(0),
          pick(wrong[0] ?? ""),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: allow_retry=false, chọn sai đóng màn từng bước`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-011 không thử lại",
        legacy,
        primitive,
        [
          inspect(0),
          pick(required(wrong[0], "lựa chọn sai")),
          pick(right),
          inspect(0),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });
  }
});

// --- GT-018 (chỉ chế độ `select`): select/single ----------------------------------------

describe("select/single ≡ GT-018 (chỉ response_mode = select)", () => {
  const selectFixtures = GT018_FIXTURES.filter(
    (f) => f.content.response_mode === "select"
  );
  it("có fixture chế độ select", () => {
    expect(selectFixtures.length).toBeGreaterThan(0);
  });
  for (const [fx, fixture] of selectFixtures.entries()) {
    const options = fixture.content.options;
    const right = required(
      options.find((o) => o.is_correct),
      "đáp án"
    ).item_id;
    const wrong = options.filter((o) => !o.is_correct).map((o) => o.item_id);
    const pick = (id: string): GameAction =>
      act("select_item", { item_id: id });
    for (const allowRetry of [true, false]) {
      it(`fixture ${fx}: allow_retry=${allowRetry}`, () => {
        const legacy = new GT018Session(
          fixture.content,
          { ...fixture.difficulty, allow_retry: allowRetry },
          1
        );
        legacy.prepareRound("4-5");
        const primitive = new SelectPrimitive({
          variant: "single",
          allowRetry,
          options: options.map((o) => ({
            id: o.item_id,
            isCorrect: o.is_correct,
          })),
        });
        // Legacy `commit` chấm id lạ là một lần sai (đóng màn khi allow_retry=false) dù phán
        // quyết bị bỏ qua; `toAction` không bao giờ sinh id lạ nên primitive bỏ qua hẳn.
        const junk = allowRetry
          ? JUNK
          : JUNK.filter(
              (a) => !String(JSON.stringify(a.data)).includes("khong-co")
            );
        expectSameRun("GT-018 select", legacy, primitive, [
          ...junk,
          ...wrong.flatMap((id) => [pick(id), pick(id)]),
          pick(right),
          pick(wrong[0] ?? ""),
        ]);
        expect(primitive.isWon).toBe(allowRetry);
      });
    }
  }
});

// --- GT-023: place/slot kiểu neo, vật cùng hình thay nhau -------------------------------

describe("place/slot (anchor) ≡ GT-023", () => {
  const sharedShape = GT023_FIXTURES.some((f) => {
    const keys = f.content.parts.map((p) => JSON.stringify(p.asset));
    return new Set(keys).size < keys.length;
  });
  it("có fixture hai mảnh cùng hình để phủ luật thay nhau", () => {
    expect(sharedShape).toBe(true);
  });

  for (const [fx, fixture] of GT023_FIXTURES.entries()) {
    const { anchors, parts } = fixture.content;
    const acceptedBy = new Map(
      anchors.map((a) => [a.accepted_part_id, a.anchor_id])
    );
    const params = (allowRetry: boolean): PlaceParams => ({
      variant: "slot",
      slotStyle: "anchor",
      allowRetry,
      targets: anchors.map((a) => a.anchor_id),
      items: parts.map((p) => ({
        id: p.part_id,
        targetId: acceptedBy.get(p.part_id) ?? p.target_anchor_id,
        isCorrect: acceptedBy.has(p.part_id),
        shapeKey: JSON.stringify(p.asset),
      })),
    });
    const build = (allowRetry: boolean) => {
      const legacy = new GT023Session(
        fixture.content,
        { ...fixture.difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      return { legacy, primitive: new PlacePrimitive(params(allowRetry)) };
    };
    const same =
      (legacy: GT023Session, primitive: PlacePrimitive) =>
      (where: string): void => {
        expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
          primitive.isWon || primitive.isClosed
        );
        const byPart = new Map(
          [...legacy.getPlacements()].map(([anchor, part]) => [part, anchor])
        );
        expect(primitive.getPlacements(), `${where} đặt`).toEqual(byPart);
      };
    const put = (type: string, part: string, anchor: string): GameAction =>
      act(type, { item_id: part, target_id: anchor });
    const first = required(anchors[0], "neo đầu");
    const second = anchors[1] ?? first;

    it(`fixture ${fx}: payload lạ, đặt lệch (cả vật cùng hình), đặt đủ, đặt lặp`, () => {
      const { legacy, primitive } = build(true);
      const rotate = anchors.map((a, i) =>
        put(
          "drop_item",
          required(anchors[(i + 1) % anchors.length], "neo kế")
            .accepted_part_id,
          a.anchor_id
        )
      );
      const right = anchors.flatMap((a, i) => [
        put(
          ["drop_item", "tap_tap_item", "place_item"][i % 3] ?? "drop_item",
          a.accepted_part_id,
          a.anchor_id
        ),
        put("drop_item", a.accepted_part_id, a.anchor_id),
        put("drop_item", a.accepted_part_id, first.anchor_id),
      ]);
      expectSameRun(
        "GT-023",
        legacy,
        primitive,
        [
          act("stage_part", { part_id: first.accepted_part_id }),
          act("khong_biet", {}),
          act("drop_item", {}),
          act("drop_item", { item_id: first.accepted_part_id }),
          act("drop_item", { target_id: first.anchor_id }),
          act("drop_to_slot", {
            item_id: first.accepted_part_id,
            slot_id: first.anchor_id,
          }),
          put("drop_item", "khong-co", first.anchor_id),
          put("drop_item", first.accepted_part_id, "khong-co"),
          ...rotate,
          ...right,
          // mọi cặp mảnh x neo: bảo đảm có đường tới thắng dù đã đặt lệch ở trên
          ...parts.flatMap((p) =>
            anchors.map((a) => put("drop_item", p.part_id, a.anchor_id))
          ),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: hoán đổi hai mảnh (đúng/sai tuỳ hình), đặt lại sau khi đã đặt`, () => {
      const { legacy, primitive } = build(true);
      expectSameRun(
        "GT-023 hoán đổi",
        legacy,
        primitive,
        [
          put("place_item", second.accepted_part_id, first.anchor_id),
          put("place_item", first.accepted_part_id, second.anchor_id),
          put("place_item", first.accepted_part_id, first.anchor_id),
          put("place_item", second.accepted_part_id, second.anchor_id),
          ...anchors.map((a) =>
            put("place_item", a.accepted_part_id, a.anchor_id)
          ),
        ],
        same(legacy, primitive)
      );
    });

    it(`fixture ${fx}: allow_retry=false, đặt sai đóng màn`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-023 không thử lại",
        legacy,
        primitive,
        [
          // bị bỏ qua (vật lạ, thiếu đích): không phải lần sai, không đóng màn
          put("drop_item", "khong-co", first.anchor_id),
          act("drop_item", { item_id: first.accepted_part_id }),
          put("drop_item", second.accepted_part_id, first.anchor_id),
          ...anchors.map((a) =>
            put("drop_item", a.accepted_part_id, a.anchor_id)
          ),
        ],
        same(legacy, primitive)
      );
    });
  }
});

// --- GT-031: place/valued (total) -------------------------------------------------------

/** Tập con nhỏ nhất của `coins` cộng đúng `target` (ít xu nhất), hoặc `undefined`. */
function exactSubset(
  coins: readonly { id: string; value: number }[],
  target: number
): readonly string[] | undefined {
  let best: readonly string[] | undefined;
  for (let mask = 1; mask < 2 ** coins.length; mask++) {
    const picked = coins.filter((_, i) => Math.floor(mask / 2 ** i) % 2 === 1);
    const sum = picked.reduce((acc, c) => acc + c.value, 0);
    if (sum === target && (best === undefined || picked.length < best.length)) {
      best = picked.map((c) => c.id);
    }
  }
  return best;
}

describe("place/valued (total) ≡ GT-031", () => {
  for (const [fx, fixture] of GT031_FIXTURES.entries()) {
    const coins = fixture.content.coins.map((c) => ({
      id: c.coin_id,
      value: c.value,
    }));
    const target = fixture.content.target_amount;
    const subset = required(exactSubset(coins, target), "tổ hợp đủ tiền");
    const build = (exactChange: boolean, allowRetry: boolean) => {
      const legacy = new GT031Session(
        fixture.content,
        {
          ...fixture.difficulty,
          exact_change: exactChange,
          allow_retry: allowRetry,
        },
        1
      );
      legacy.prepareRound("5-6");
      const primitive = new PlacePrimitive({
        variant: "valued",
        allowRetry,
        valued: {
          rule: "total",
          coins,
          targetAmount: target,
          exactChange,
        },
      });
      return { legacy, primitive };
    };
    const same =
      (legacy: GT031Session, primitive: PlacePrimitive) =>
      (where: string): void => {
        expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
          primitive.isWon || primitive.isClosed
        );
        expect([...primitive.getPlacements().keys()], `${where} xu`).toEqual([
          ...legacy.getDepositedCoinIds(),
        ]);
        expect(primitive.getProgress(), `${where} tổng`).toBe(
          legacy.getCurrentTotal()
        );
      };
    const deposit = (id: string): GameAction =>
      act("deposit_coin", { coin_id: id });
    const remove = (id: string): GameAction =>
      act("remove_coin", { coin_id: id });
    const pay = act("pay", {});
    const firstCoin = required(coins[0], "xu đầu").id;

    it(`fixture ${fx}: nạp/gỡ (mọi loại action), trả thiếu rồi trả đủ`, () => {
      const { legacy, primitive } = build(true, true);
      expectSameRun(
        "GT-031",
        legacy,
        primitive,
        [
          // `pay` khi chưa nạp: legacy bỏ qua phán quyết (xem ghi chú ở valued-rules.ts)
          pay,
          act("khong_biet", { coin_id: firstCoin }),
          act("deposit_coin", {}),
          act("deposit_coin", null),
          deposit("khong-co"),
          remove("khong-co"),
          act("remove_coin", {}),
          deposit(firstCoin),
          deposit(firstCoin),
          act("tap_coin", { id: required(coins[1] ?? coins[0], "xu").id }),
          pay,
          act("remove_coin", {}),
          act("undo_coin", { coin_id: firstCoin }),
          act("withdraw_coin", {}),
          act("select_coin", { coin_id: firstCoin }),
          act("drag_coin", { id: firstCoin }),
          act("place_coin", { coin_id: firstCoin }),
          remove(firstCoin),
          ...subset.map(deposit),
          ...subset.map(deposit),
          pay,
          pay,
          deposit(firstCoin),
          remove(firstCoin),
        ],
        same(legacy, primitive)
      );
    });

    it(`fixture ${fx}: nạp tất cả xu, trả (exact_change true và false)`, () => {
      for (const exactChange of [true, false]) {
        const { legacy, primitive } = build(exactChange, true);
        expectSameRun(
          `GT-031 exact=${exactChange}`,
          legacy,
          primitive,
          [...coins.map((c) => deposit(c.id)), pay, remove(firstCoin), pay],
          same(legacy, primitive)
        );
      }
    });

    it(`fixture ${fx}: allow_retry=false, trả thiếu đóng màn`, () => {
      const partial = coins.find((c) => c.value !== target);
      if (!partial) {
        return;
      }
      const { legacy, primitive } = build(true, false);
      expectSameRun(
        "GT-031 không thử lại",
        legacy,
        primitive,
        [
          deposit("khong-co"),
          deposit(partial.id),
          remove(partial.id),
          deposit(partial.id),
          pay,
          ...subset.map(deposit),
          pay,
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });
  }
});

// --- GT-030: place/valued (units) -------------------------------------------------------

describe("place/valued (units) ≡ GT-030", () => {
  /** Sàn dung sai bám dính của GT-030 (`MIN_SNAP_PX` trong session; không export). */
  const MIN_SNAP_PX = 8;
  for (const [fx, fixture] of GT030_FIXTURES.entries()) {
    const length = fixture.content.object.length_in_units;
    const build = (allowRetry: boolean) => {
      const legacy = new GT030Session(
        fixture.content,
        { ...fixture.difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("5-6");
      const tolerance = Math.max(
        MIN_SNAP_PX,
        (legacy.getUnitWidth() * fixture.difficulty.gap_tolerance_pct) / 100
      );
      const primitive = new PlacePrimitive({
        variant: "valued",
        allowRetry,
        valued: {
          rule: "units",
          unitCount: length,
          snapTolerancePx: tolerance,
          options: legacy.displayOptions.map((o) => ({
            id: o.option_id,
            value: o.value,
            isCorrect: o.is_correct,
          })),
        },
      });
      return { legacy, primitive, tolerance };
    };
    const same =
      (legacy: GT030Session, primitive: PlacePrimitive) =>
      (where: string): void => {
        expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
          primitive.isWon || primitive.isClosed
        );
        expect(primitive.getProgress(), `${where} đơn vị`).toBe(
          legacy.getPlacedUnitsCount()
        );
      };

    it(`fixture ${fx}: đặt/gỡ đơn vị (lệch trong/ngoài dung sai), chọn số đo`, () => {
      const { legacy, primitive, tolerance } = build(true);
      const inside = Math.floor(tolerance);
      const outside = Math.floor(tolerance) + 1;
      const optionIds = legacy.displayOptions.map((o) => o.option_id);
      const wrongOption = required(
        legacy.displayOptions.find((o) => !o.is_correct),
        "đáp án sai"
      );
      const rightOption = required(
        legacy.displayOptions.find((o) => o.is_correct),
        "đáp án đúng"
      );
      const place = (data: GameAction["data"] = {}): GameAction =>
        act("place_unit", data);
      expectSameRun(
        "GT-030",
        legacy,
        primitive,
        [
          ...JUNK,
          act("remove_unit", {}),
          act("undo_unit", {}),
          act("select_option", { option_id: optionIds[0] }),
          place({ offset_px: outside }),
          place({ offset_px: -outside }),
          place({ offset_px: "x" }),
          place({ offset_px: inside }),
          place({ offset_px: -inside }),
          act("tap_unit", {}),
          act("drag_unit", { offset_px: 0 }),
          act("remove_unit", {}),
          act("snap_unit", {}),
          ...Array.from({ length: length + 2 }, () => place()),
          act("select_option", { option_id: "khong-co" }),
          act("select_option", {}),
          act("select_option", { option_id: wrongOption.option_id }),
          act("choose_answer", { id: wrongOption.option_id }),
          act("remove_unit", {}),
          act("select_option", { option_id: rightOption.option_id }),
          place(),
          act("select_option", { value: wrongOption.value }),
          act("choose_answer", { value: rightOption.value }),
          act("select_option", { option_id: rightOption.option_id }),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: allow_retry=false, chọn sai số đo đóng màn`, () => {
      const { legacy, primitive, tolerance } = build(false);
      const outside = Math.floor(tolerance) + 1;
      const wrongOption = required(
        legacy.displayOptions.find((o) => !o.is_correct),
        "đáp án sai"
      );
      const rightOption = required(
        legacy.displayOptions.find((o) => o.is_correct),
        "đáp án đúng"
      );
      expectSameRun(
        "GT-030 không thử lại",
        legacy,
        primitive,
        [
          act("select_option", { option_id: wrongOption.option_id }),
          // lệch quá dung sai và đặt thừa: phán quyết RETRY nhưng legacy KHÔNG đóng màn
          act("place_unit", { offset_px: outside }),
          ...Array.from({ length }, () => act("place_unit", {})),
          act("place_unit", {}),
          act("select_option", { option_id: wrongOption.option_id }),
          act("select_option", { option_id: rightOption.option_id }),
          act("remove_unit", {}),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });
  }
});

// --- GT-029: place/remove ---------------------------------------------------------------

describe("place/remove ≡ GT-029", () => {
  for (const [fx, fixture] of GT029_FIXTURES.entries()) {
    const removeCount = fixture.content.remove_count;
    const build = (allowRetry: boolean) => {
      const legacy = new GT029Session(
        fixture.content,
        { ...fixture.difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      const primitive = new PlacePrimitive({
        variant: "remove",
        allowRetry,
        remove: {
          items: legacy.getDisplayItems().map((i) => ({ id: i.item_id })),
          removeCount,
          options: legacy.getDisplayOptions().map((o) => ({
            id: o.option_id,
            value: o.value,
            isCorrect: o.is_correct,
          })),
        },
      });
      return { legacy, primitive };
    };
    const same =
      (legacy: GT029Session, primitive: PlacePrimitive) =>
      (where: string): void => {
        expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
          primitive.isWon || primitive.isClosed
        );
        expect(
          [...primitive.getPlacements().keys()].sort(),
          `${where} bớt`
        ).toEqual([...legacy.removedItemIds].sort());
        expect(primitive.getProgress(), `${where} số bớt`).toBe(
          legacy.getRemovedCount()
        );
      };
    const ids = fixture.content.initial_items.map((i) => i.item_id);
    const options = fixture.content.answer_options;
    const rightOption = required(
      options.find((o) => o.is_correct),
      "đáp án đúng"
    );
    const wrongOption = required(
      options.find((o) => !o.is_correct),
      "đáp án sai"
    );
    const take = (id: string): GameAction =>
      act("remove_item", { item_id: id });

    it(`fixture ${fx}: bớt/trả lại, bớt thừa, chọn đáp án (id, giá trị), mọi loại action`, () => {
      const { legacy, primitive } = build(true);
      const toRemove = ids.slice(0, removeCount);
      const extra = required(ids[removeCount], "vật thừa");
      expectSameRun(
        "GT-029",
        legacy,
        primitive,
        [
          ...JUNK,
          act("select_option", { option_id: rightOption.option_id }),
          act("select_option", { option_id: "khong-co" }),
          act("select_option", { value: 999 }),
          act("remove_item", {}),
          act("remove_item", null),
          take("khong-co"),
          take(required(toRemove[0], "vật")),
          take(required(toRemove[0], "vật")),
          act("tap_item", { item_id: required(toRemove[0], "vật") }),
          act("select_item", { id: required(toRemove[0], "vật") }),
          ...toRemove.slice(1).map(take),
          take(extra),
          take(extra),
          act("select_option", { option_id: wrongOption.option_id }),
          act("choose_answer", { id: wrongOption.option_id }),
          act("select_option", { value: wrongOption.value }),
          take(required(toRemove[0], "vật")),
          act("select_option", { option_id: rightOption.option_id }),
          take(required(toRemove[0], "vật")),
          act("select_option", { value: rightOption.value }),
          act("choose_answer", { id: rightOption.option_id }),
          take(extra),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: allow_retry=false, bớt thừa đóng màn`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-029 bớt thừa",
        legacy,
        primitive,
        [
          // bớt rồi trả lại một vật: không phải lần sai, không đóng màn
          take(required(ids[0], "vật")),
          take(required(ids[0], "vật")),
          ...ids.slice(0, removeCount).map(take),
          take(required(ids[removeCount], "vật thừa")),
          act("select_option", { option_id: rightOption.option_id }),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
    });

    it(`fixture ${fx}: allow_retry=false, chọn sai đáp án đóng màn`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-029 sai đáp án",
        legacy,
        primitive,
        [
          act("select_option", { option_id: wrongOption.option_id }),
          ...ids.slice(0, removeCount).map(take),
          act("select_option", { option_id: wrongOption.option_id }),
          act("select_option", { option_id: rightOption.option_id }),
          take(required(ids[0], "vật")),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });
  }
});
