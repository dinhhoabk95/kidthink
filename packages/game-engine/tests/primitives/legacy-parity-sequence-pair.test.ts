import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { PairPrimitive } from "#src/primitives/pair/pair-primitive";
import { SequencePrimitive } from "#src/primitives/sequence/sequence-primitive";
import { GT005_FIXTURES } from "#src/templates/GT-005/fixtures";
import { itemVisualSignature } from "#src/templates/GT-005/layout";
import { GT005Session } from "#src/templates/GT-005/session";
import type { GT005Content } from "#src/templates/GT-005/template";
import { GT006_FIXTURES } from "#src/templates/GT-006/fixtures";
import { stepVisualSignature } from "#src/templates/GT-006/layout";
import { GT006Session } from "#src/templates/GT-006/session";
import type { GT006Content } from "#src/templates/GT-006/template";
import { GT018_FIXTURES } from "#src/templates/GT-018/fixtures";
import { GT018Session } from "#src/templates/GT-018/session";
import type { GT018Content } from "#src/templates/GT-018/template";
import { GT020_FIXTURES } from "#src/templates/GT-020/fixtures";
import { GT020Session } from "#src/templates/GT-020/session";
import type { GT020Content } from "#src/templates/GT-020/template";
import { act, expectSameRun, legacyDispatch, required } from "./parity-harness";

/**
 * Test tương đương 6.2 lát 1: `sequence/order` ≡ GT-006 + GT-018 (chế độ `sequence`),
 * `pair/match` ≡ GT-005, `pair/flip-cards` ≡ GT-020. Cùng chuỗi `GameAction` vào session
 * legacy (đường `dispatch` thật: `isAcceptingInput` rồi `runActionPipeline`) và primitive,
 * so từng bước `{valid, feedback}` + thắng + trạng thái (thứ tự/cặp đã ghép/thẻ), cả
 * `allow_retry` true và false. KHÔNG phủ render, layout, gợi ý, telemetry.
 */

// --- Tiện ích chung ---------------------------------------------------------------------

const reorder = (from: number, to: number): GameAction =>
  act("reorder_step", { from_index: from, to_index: to });

/** Chuỗi `reorder_step` đưa `cur` về đúng đầu `target` (mô phỏng cùng luật chèn của legacy). */
function solveMoves(
  initial: readonly string[],
  target: readonly string[]
): GameAction[] {
  const cur = [...initial];
  const moves: GameAction[] = [];
  for (const [i, id] of target.entries()) {
    const j = cur.indexOf(id);
    if (j !== i && j >= 0) {
      moves.push(reorder(j, i));
      cur.splice(j, 1);
      cur.splice(i, 0, id);
    }
  }
  return moves;
}

/** Kết quả của `reorder_step` (rút phần tử `from` rồi chèn vào `to`), cùng luật `OrderingMechanic`. */
function applyMove(seq: readonly string[], from: number, to: number): string[] {
  const next = [...seq];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) {
    next.splice(to, 0, moved);
  }
  return next;
}

/** Hành động rác chung cho thứ tự: loại lạ, thiếu payload, chỉ số ngoài biên, cùng chỉ số, số lẻ. */
const ORDER_JUNK: readonly GameAction[] = [
  act("khong_biet", { from_index: 0, to_index: 1 }),
  act("reorder_step", {}),
  act("reorder_step", null),
  act("reorder_step", { from_index: 0 }),
  act("reorder_step", { from_index: 0, to_index: 99 }),
  act("reorder_step", { from_index: -1, to_index: 1 }),
  act("reorder_step", { from_index: 1, to_index: 1 }),
  act("reorder_step", { from_index: 0.5, to_index: 1 }),
  act("select_item", { item_id: "x" }),
  act("tap_option", { item_id: "x" }),
];

// --- sequence/order ≡ GT-006 ------------------------------------------------------------

function stepsContent(
  steps: readonly { id: string; ref: string; label: string }[]
): GT006Content {
  return {
    prompt: "Xếp lại",
    sequence: steps.map((s, i) => ({
      step_id: s.id,
      order_index: i,
      asset: { kind: "emoji", ref: s.ref },
      label: s.label,
    })),
  };
}

/** s1 và s2 nhìn giống hệt (cùng hình, cùng nhãn): đổi chỗ cho nhau vẫn đúng. */
const GT006_TWIN = stepsContent([
  { id: "s1", ref: "🧼", label: "Xoa xà phòng" },
  { id: "s2", ref: "🧼", label: "Xoa xà phòng" },
  { id: "s3", ref: "🚰", label: "Làm ướt tay" },
  { id: "s4", ref: "🧴", label: "Lau khô" },
]);

describe("sequence/order ≡ GT-006", () => {
  const cases: { name: string; content: GT006Content; shuffle: boolean }[] = [
    ...GT006_FIXTURES.map((f, i) => ({
      name: `fixture ${i}`,
      content: f.content,
      shuffle: f.difficulty.shuffle_initial,
    })),
    { name: "hai bước giống hệt", content: GT006_TWIN, shuffle: true },
  ];
  for (const { name, content, shuffle } of cases) {
    const target = content.sequence
      .slice()
      .sort((a, b) => a.order_index - b.order_index)
      .map((s) => s.step_id);
    const build = (allowRetry: boolean) => {
      const legacy = new GT006Session(
        content,
        {
          hint_after_ms: 10_000,
          allow_retry: allowRetry,
          shuffle_initial: shuffle,
        },
        1
      );
      legacy.prepareRound("4-5");
      const initial = [...legacy.getCurrentSequence()];
      const primitive = new SequencePrimitive({
        variant: "order",
        allowRetry,
        items: content.sequence.map((s) => ({
          id: s.step_id,
          equivalenceKey: stepVisualSignature(s),
        })),
        target,
        initialSequence: initial,
        submitActions: ["check_sequence"],
      });
      return { legacy, primitive, initial };
    };
    const same =
      (
        legacy: GT006Session,
        primitive: SequencePrimitive
      ): ((where: string) => void) =>
      (where) => {
        expect(primitive.getSequence(), `${where} thứ tự`).toEqual(
          legacy.getCurrentSequence()
        );
        expect(primitive.isClosed || primitive.isWon, `${where} đóng`).toBe(
          !legacy.isAcceptingInput()
        );
      };
    const submit = act("check_sequence", {});

    it(`${name}: nộp sai, đổi chỗ, giải, thắng`, () => {
      const { legacy, primitive, initial } = build(true);
      expectSameRun(
        "GT-006",
        legacy,
        primitive,
        [
          ...ORDER_JUNK,
          submit,
          reorder(0, 1),
          reorder(1, 0),
          submit,
          ...solveMoves(initial, target),
          submit,
          submit,
          reorder(0, 1),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`${name}: allow_retry=false, nộp sai đóng màn`, () => {
      const { legacy, primitive, initial } = build(false);
      expectSameRun(
        "GT-006 không thử lại",
        legacy,
        primitive,
        [
          reorder(0, 1),
          submit,
          ...solveMoves(initial, target),
          submit,
          reorder(0, 1),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });

    it(`${name}: allow_retry=false, giải trước khi nộp thì thắng`, () => {
      const { legacy, primitive, initial } = build(false);
      expectSameRun(
        "GT-006 giải ngay",
        legacy,
        primitive,
        [...solveMoves(initial, target), submit, submit],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });
  }

  it("hai bước giống hệt đổi chỗ cho nhau vẫn đúng", () => {
    const target = GT006_TWIN.sequence.map((s) => s.step_id);
    for (const allowRetry of [true, false]) {
      const legacy = new GT006Session(
        GT006_TWIN,
        {
          hint_after_ms: 10_000,
          allow_retry: allowRetry,
          shuffle_initial: true,
        },
        1
      );
      legacy.prepareRound("4-5");
      const initial = [...legacy.getCurrentSequence()];
      const primitive = new SequencePrimitive({
        variant: "order",
        allowRetry,
        items: GT006_TWIN.sequence.map((s) => ({
          id: s.step_id,
          equivalenceKey: stepVisualSignature(s),
        })),
        target,
        initialSequence: initial,
        submitActions: ["check_sequence"],
      });
      // Giải xong rồi đổi s1 với s2 (hai bước giống hệt) trước khi nộp.
      expectSameRun("GT-006 hai bước giống", legacy, primitive, [
        ...solveMoves(initial, target),
        reorder(0, 1),
        act("check_sequence", {}),
      ]);
      expect(primitive.isWon).toBe(true);
    }
  });
});

// --- sequence/order ≡ GT-018 (response_mode = sequence) ----------------------------------

const GT018_PREFIX: GT018Content = {
  prompt: "Nghe rồi xếp",
  audio_prompt: { text: "Mèo, rồi chó" },
  response_mode: "sequence",
  target_sequence: ["cat", "dog"],
  options: [
    { item_id: "bird", asset: { kind: "emoji", ref: "🐦" }, is_correct: false },
    { item_id: "dog", asset: { kind: "emoji", ref: "🐶" }, is_correct: false },
    { item_id: "fish", asset: { kind: "emoji", ref: "🐟" }, is_correct: false },
    { item_id: "cat", asset: { kind: "emoji", ref: "🐱" }, is_correct: false },
  ],
};

describe("sequence/order ≡ GT-018 (response_mode = sequence)", () => {
  const cases: { name: string; content: GT018Content }[] = [
    ...GT018_FIXTURES.filter((f) => f.content.response_mode === "sequence").map(
      (f, i) => ({ name: `fixture ${i}`, content: f.content })
    ),
    { name: "target ngắn hơn số vật (khớp phần đầu)", content: GT018_PREFIX },
  ];
  it("có fixture chế độ sequence", () => {
    expect(cases.length).toBeGreaterThan(1);
  });
  for (const { name, content } of cases) {
    const target = required(content.target_sequence, "target_sequence");
    const build = (allowRetry: boolean) => {
      const legacy = new GT018Session(
        content,
        {
          hint_after_ms: 8000,
          allow_retry: allowRetry,
          auto_play_audio: false,
        },
        1
      );
      legacy.prepareRound("4-5");
      const order = (): string[] =>
        legacy
          .getView()
          .entities.filter((e) => e.id !== "gramophone")
          .map((e) => e.id);
      const initial = order();
      const primitive = new SequencePrimitive({
        variant: "order",
        allowRetry,
        matchMode: "prefix",
        items: content.options.map((o) => ({ id: o.item_id })),
        target,
        initialSequence: initial,
      });
      return { legacy, primitive, initial, order };
    };
    const submit = act("submit_order", null);

    for (const allowRetry of [true, false]) {
      it(`${name}: allow_retry=${allowRetry}`, () => {
        const { legacy, primitive, initial, order } = build(allowRetry);
        expect(initial.length).toBe(content.options.length);
        const script: GameAction[] = [
          ...ORDER_JUNK,
          // legacy chế độ sequence bỏ qua `check_sequence`; `sequence_submitted` là bí danh của nộp.
          act("check_sequence", {}),
          submit,
          reorder(0, 1),
          act("sequence_submitted", { sequence: [] }),
          ...solveMoves(applyMove(initial, 0, 1), target),
          submit,
          submit,
          reorder(0, 1),
        ];
        expectSameRun("GT-018 sequence", legacy, primitive, script, (where) => {
          expect(primitive.getSequence(), `${where} thứ tự`).toEqual(order());
        });
        expect(primitive.isWon).toBe(allowRetry);
        expect(primitive.isClosed).toBe(!allowRetry);
      });
    }

    it(`${name}: giải trước khi nộp (allow_retry=false) thì thắng`, () => {
      const { legacy, primitive, order } = build(false);
      expectSameRun("GT-018 sequence giải ngay", legacy, primitive, [
        ...solveMoves(order(), target),
        submit,
        submit,
      ]);
      expect(primitive.isWon).toBe(true);
    });
  }
});

// --- pair/match ≡ GT-005 ----------------------------------------------------------------

/** p1 và p2 có vế phải giống hệt (🐟): ghép chéo vẫn đúng. */
const GT005_TWIN_RIGHT: GT005Content = {
  prompt: "Ghép",
  pairs: [
    {
      pair_id: "p1",
      left: { item_id: "cat", asset: { kind: "emoji", ref: "🐱" } },
      right: { item_id: "fish-a", asset: { kind: "emoji", ref: "🐟" } },
    },
    {
      pair_id: "p2",
      left: { item_id: "bear", asset: { kind: "emoji", ref: "🐻" } },
      right: { item_id: "fish-b", asset: { kind: "emoji", ref: "🐟" } },
    },
    {
      pair_id: "p3",
      left: { item_id: "monkey", asset: { kind: "emoji", ref: "🐵" } },
      right: { item_id: "banana", asset: { kind: "emoji", ref: "🍌" } },
    },
  ],
};

/** p1 và p2 có vế trái giống hệt (🐱): ghép chéo vẫn đúng. */
const GT005_TWIN_LEFT: GT005Content = {
  prompt: "Ghép",
  pairs: [
    {
      pair_id: "p1",
      left: { item_id: "cat-a", asset: { kind: "emoji", ref: "🐱" } },
      right: { item_id: "milk", asset: { kind: "emoji", ref: "🥛" } },
    },
    {
      pair_id: "p2",
      left: { item_id: "cat-b", asset: { kind: "emoji", ref: "🐱" } },
      right: { item_id: "ball", asset: { kind: "emoji", ref: "⚽" } },
    },
    {
      pair_id: "p3",
      left: { item_id: "dog", asset: { kind: "emoji", ref: "🐶" } },
      right: { item_id: "bone", asset: { kind: "emoji", ref: "🦴" } },
    },
  ],
};

describe("pair/match ≡ GT-005", () => {
  const cases: { name: string; content: GT005Content }[] = [
    ...GT005_FIXTURES.map((f, i) => ({
      name: `fixture ${i}`,
      content: f.content,
    })),
    { name: "vế phải giống hệt", content: GT005_TWIN_RIGHT },
    { name: "vế trái giống hệt", content: GT005_TWIN_LEFT },
  ];
  const pairAction = (left: string, right: string): GameAction =>
    act("match_pair", { left_item_id: left, right_item_id: right });
  for (const { name, content } of cases) {
    const lefts = content.pairs.map((p) => p.left.item_id);
    const rights = content.pairs.map((p) => p.right.item_id);
    const build = (allowRetry: boolean) => {
      const legacy = new GT005Session(
        content,
        { hint_after_ms: 6000, allow_retry: allowRetry, shuffle_sides: true },
        1
      );
      legacy.prepareRound("4-5");
      const primitive = new PairPrimitive({
        variant: "match",
        allowRetry,
        pairs: content.pairs.map((p) => ({
          id: p.pair_id,
          leftId: p.left.item_id,
          rightId: p.right.item_id,
          leftKey: itemVisualSignature(p.left),
          rightKey: itemVisualSignature(p.right),
        })),
      });
      return { legacy, primitive };
    };
    const same =
      (legacy: GT005Session, primitive: PairPrimitive) =>
      (where: string): void => {
        expect([...primitive.getMatchedPairs()], `${where} đã ghép`).toEqual([
          ...legacy.getMatchedPairs(),
        ]);
        expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
          primitive.isWon || primitive.isClosed
        );
      };
    const junk: GameAction[] = [
      act("khong_biet", { left_item_id: "a", right_item_id: "b" }),
      act("match_pair", {}),
      act("match_pair", null),
      act("match_pair", { left_item_id: lefts[0] }),
      act("match_pair", { left_item_id: "", right_item_id: rights[0] }),
      act("select_item", { item_id: "x" }),
    ];
    const wrongPair = (): GameAction =>
      pairAction(required(lefts[0], "trái"), required(rights[1], "phải"));
    const unknownPair = pairAction("khong-co", "khong-co-nua");

    it(`${name}: ghép sai (nếu có), ghép lại, ghép đủ`, () => {
      const { legacy, primitive } = build(true);
      expectSameRun(
        "GT-005",
        legacy,
        primitive,
        [
          ...junk,
          wrongPair(),
          unknownPair,
          pairAction("khong-co", required(rights[0], "phải")),
          pairAction(required(lefts[0], "trái"), required(rights[0], "phải")),
          pairAction(required(lefts[0], "trái"), required(rights[0], "phải")),
          pairAction(required(lefts[1], "trái"), required(rights[0], "phải")),
          ...lefts.map((l, i) => pairAction(l, required(rights[i], "phải"))),
          pairAction(required(lefts[0], "trái"), required(rights[0], "phải")),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`${name}: ghép chéo (swap) rồi ghép đủ`, () => {
      const { legacy, primitive } = build(true);
      // Ghép trái i với phải i+1, vòng tròn: đúng khi hai vế giống hệt, sai khi khác.
      const crossed = lefts.map((l, i) =>
        pairAction(l, required(rights[(i + 1) % rights.length], "phải"))
      );
      expectSameRun(
        "GT-005 chéo",
        legacy,
        primitive,
        [
          ...crossed,
          ...lefts.map((l, i) => pairAction(l, required(rights[i], "phải"))),
        ],
        same(legacy, primitive)
      );
    });

    it(`${name}: allow_retry=false, ghép sai đóng màn`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-005 không thử lại",
        legacy,
        primitive,
        [
          pairAction(required(lefts[0], "trái"), required(rights[0], "phải")),
          pairAction(required(lefts[1], "trái"), "khong-co"),
          pairAction(required(lefts[1], "trái"), required(rights[1], "phải")),
          wrongPair(),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });

    it(`${name}: allow_retry=false, ghép chéo đầu tiên`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-005 chéo không thử lại",
        legacy,
        primitive,
        [
          wrongPair(),
          pairAction(required(lefts[0], "trái"), required(rights[0], "phải")),
          pairAction(required(lefts[1], "trái"), required(rights[1], "phải")),
          ...lefts.map((l, i) => pairAction(l, required(rights[i], "phải"))),
        ],
        same(legacy, primitive)
      );
    });

    it(`${name}: allow_retry=false, id lạ cũng là một lần sai`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-005 id lạ",
        legacy,
        primitive,
        [
          unknownPair,
          pairAction(required(lefts[0], "trái"), required(rights[0], "phải")),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
    });
  }

  it("có hai ca ghép chéo được và một ca không", () => {
    const sigs = (c: GT005Content): number =>
      new Set(c.pairs.map((p) => itemVisualSignature(p.right))).size;
    expect(sigs(GT005_TWIN_RIGHT)).toBeLessThan(GT005_TWIN_RIGHT.pairs.length);
    const lsigs = new Set(
      GT005_TWIN_LEFT.pairs.map((p) => itemVisualSignature(p.left))
    ).size;
    expect(lsigs).toBeLessThan(GT005_TWIN_LEFT.pairs.length);
  });
});

// --- pair/flip-cards ≡ GT-020 -----------------------------------------------------------

type FlipStep = { readonly action: GameAction } | { readonly tick: number };

describe("pair/flip-cards ≡ GT-020", () => {
  const tap = (id: string): FlipStep => ({
    action: act("tap_card", { card_id: id }),
  });
  const ticks = (ms: number): FlipStep => ({ tick: ms });

  const contents = GT020_FIXTURES.map((f, i) => ({
    name: `fixture ${i}`,
    content: f.content,
    delay: f.difficulty.flip_back_delay_ms,
  }));

  const build = (
    content: GT020Content,
    allowRetry: boolean,
    delay: number,
    peek: number
  ) => {
    const legacy = new GT020Session(
      content,
      {
        flip_back_delay_ms: delay,
        peek_all_initial_ms: peek,
        hint_after_ms: 8000,
        allow_retry: allowRetry,
      },
      1
    );
    legacy.prepareRound("4-5");
    const primitive = new PairPrimitive({
      variant: "flip-cards",
      allowRetry,
      flipBackDelayMs: delay,
      peekAllInitialMs: peek,
      cards: content.pairs.flatMap((p) => [
        { id: p.card_a.card_id, pairKey: p.pair_key },
        { id: p.card_b.card_id, pairKey: p.pair_key },
      ]),
    });
    return { legacy, primitive };
  };

  /** Chạy script gồm action và `tick`, so từng bước phán quyết, thắng, đóng và trạng thái từng thẻ. */
  function run(
    label: string,
    legacy: GT020Session,
    primitive: PairPrimitive,
    content: GT020Content,
    script: readonly FlipStep[]
  ): void {
    const ids = content.pairs.flatMap((p) => [
      p.card_a.card_id,
      p.card_b.card_id,
    ]);
    const state = (where: string): void => {
      expect(!legacy.isAcceptingInput(), `${where} nhận input`).toBe(
        !primitive.isAcceptingInput()
      );
      expect(primitive.checkWinCondition(), `${where} thắng`).toBe(
        legacy.checkWinCondition()
      );
      for (const id of ids) {
        expect(primitive.getCardState(id), `${where} thẻ ${id}`).toBe(
          legacy.cardSystem.getCard(id)?.state
        );
      }
      expect(primitive.matchCount, `${where} số cặp`).toBe(
        legacy.cardSystem.getMatchesCount()
      );
    };
    state(`${label} khởi đầu`);
    for (const [index, step] of script.entries()) {
      const where = `${label} bước ${index} ${JSON.stringify(step)}`;
      if ("tick" in step) {
        legacy.update(step.tick);
        primitive.tick(step.tick);
      } else {
        expect(primitive.dispatch(step.action), where).toEqual(
          legacyDispatch(legacy, step.action)
        );
      }
      state(where);
    }
  }

  for (const { name, content, delay } of contents) {
    const cards = content.pairs.map(
      (p) => [p.card_a.card_id, p.card_b.card_id] as const
    );
    const firstOf = (i: number): string => required(cards[i], "cặp")[0];
    const secondOf = (i: number): string => required(cards[i], "cặp")[1];
    const junk: FlipStep[] = [
      { action: act("khong_biet", { card_id: "x" }) },
      { action: act("tap_card", {}) },
      { action: act("tap_card", null) },
      { action: act("tap_card", { card_id: "" }) },
      { action: act("tap_card", { card_id: "khong-co" }) },
      { action: act("select_item", { item_id: firstOf(0) }) },
    ];
    const solve: FlipStep[] = cards.flatMap((_, i) => [
      tap(firstOf(i)),
      tap(secondOf(i)),
    ]);

    it(`${name}: lật lệch, tự úp lại theo thời gian, lật trùng, thắng`, () => {
      const { legacy, primitive } = build(content, true, delay, 0);
      run("GT-020", legacy, primitive, content, [
        ...junk,
        tap(firstOf(0)),
        tap(firstOf(0)),
        tap(firstOf(1)),
        ticks(delay - 1),
        tap(secondOf(0)),
        ticks(delay),
        tap(secondOf(1)),
        ticks(10),
        ...solve,
        ticks(delay),
        tap(firstOf(0)),
      ]);
      expect(primitive.isWon).toBe(true);
    });

    it(`${name}: lật thẻ thứ ba đóng cặp lệch ngay, không cần chờ`, () => {
      const { legacy, primitive } = build(content, true, delay, 0);
      run("GT-020 thẻ ba", legacy, primitive, content, [
        tap(firstOf(0)),
        tap(firstOf(1)),
        // Id rỗng không lật được thẻ nào nhưng legacy vẫn đóng cặp lệch đang mở.
        tap(""),
        tap(secondOf(0)),
        tap(secondOf(1)),
        ticks(delay * 2),
        ...solve,
      ]);
      expect(primitive.isWon).toBe(true);
    });

    it(`${name}: xem trước cả bàn thì chưa nhận chạm, hết giờ thì nhận`, () => {
      const { legacy, primitive } = build(content, true, delay, 1500);
      run("GT-020 xem trước", legacy, primitive, content, [
        tap(firstOf(0)),
        ticks(700),
        tap(firstOf(0)),
        ticks(799),
        tap(firstOf(0)),
        ticks(1),
        tap(firstOf(0)),
        tap(secondOf(0)),
        ...solve,
      ]);
      expect(primitive.isPeeking).toBe(false);
    });

    it(`${name}: allow_retry=false, lật lệch đóng màn, thẻ úp lại theo thời gian`, () => {
      const { legacy, primitive } = build(content, false, delay, 0);
      run("GT-020 không thử lại", legacy, primitive, content, [
        tap(firstOf(0)),
        tap(firstOf(1)),
        tap(secondOf(0)),
        tap(secondOf(1)),
        ticks(delay - 1),
        tap(secondOf(1)),
        ticks(1),
        tap(secondOf(1)),
        ticks(delay),
      ]);
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });

    it(`${name}: allow_retry=false, lật trùng liền nhau vẫn thắng`, () => {
      const { legacy, primitive } = build(content, false, delay, 0);
      run("GT-020 không thử lại, thắng", legacy, primitive, content, solve);
      expect(primitive.isWon).toBe(true);
    });
  }
});
