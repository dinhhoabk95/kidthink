import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import {
  type PlaceParams,
  PlaceParamsSchema,
  PlacePrimitive,
} from "#src/primitives/place/place-primitive";
import { SelectPrimitive } from "#src/primitives/select/select-primitive";
import { GT018_FIXTURES } from "#src/templates/GT-018/fixtures";
import { GT018Session } from "#src/templates/GT-018/session";
import { GT019_FIXTURES } from "#src/templates/GT-019/fixtures";
import { GT019Session } from "#src/templates/GT-019/session";
import type {
  GT019Content,
  GT019Difficulty,
} from "#src/templates/GT-019/template";
import { GT025_FIXTURES } from "#src/templates/GT-025/fixtures";
import { resolveGT025RoundData } from "#src/templates/GT-025/layout";
import { GT025Session } from "#src/templates/GT-025/session";
import type { GT025Content } from "#src/templates/GT-025/template";
import {
  act,
  expectSameRun,
  JUNK,
  legacyDispatch,
  required,
} from "./parity-harness";

/**
 * Test tương đương 6.1 lát cuối: `select/single` với action `tap_option` của GT-018 (chế độ
 * `select`, bù cho test cũ chỉ gửi `select_item`), `place/slot` có hướng mảnh ≡ GT-019,
 * `select/scene` kiểu tìm điểm khác biệt ≡ GT-025. Cùng chuỗi `GameAction` vào session legacy
 * (đường `dispatch` thật) và primitive, so từng bước `{valid, feedback}` + thắng + trạng thái,
 * cả `allow_retry` true/false. KHÔNG phủ render, layout, gợi ý, telemetry.
 */

// --- GT-018 chế độ select: tap_option (action `toAction` thật sự sinh) ---------------------

describe("select/single ≡ GT-018 select, action tap_option", () => {
  const fixtures = GT018_FIXTURES.filter(
    (f) => f.content.response_mode === "select"
  );
  for (const [fx, fixture] of fixtures.entries()) {
    const options = fixture.content.options;
    const right = required(
      options.find((o) => o.is_correct),
      "đáp án"
    ).item_id;
    const wrong = options.filter((o) => !o.is_correct).map((o) => o.item_id);
    const tapOption = (id: string): GameAction =>
      act("tap_option", { item_id: id });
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
        expectSameRun("GT-018 tap_option", legacy, primitive, [
          act("tap_option", {}),
          act("tap_option", null),
          act("tap_option", undefined),
          act("khong_biet", { item_id: right }),
          ...wrong.flatMap((id) => [tapOption(id), tapOption(id)]),
          tapOption(right),
          tapOption(required(wrong[0], "đáp án sai")),
        ]);
        expect(primitive.isWon).toBe(allowRetry);
      });
    }
  }
});

// --- place/slot có hướng mảnh ≡ GT-019 --------------------------------------------------

/** Có lật hai trục: ô 1 cần xoay 90 + lật ngang, ô 2 cần lật dọc, ô 3 cần xoay 180. */
const GT019_FLIP: { content: GT019Content; difficulty: GT019Difficulty } = {
  content: {
    prompt: "Xoay và lật",
    target_slots: [
      {
        slot_id: "s1",
        target_rotation: 90,
        target_flip: "horizontal",
        asset: { kind: "emoji", ref: "🔺" },
      },
      {
        slot_id: "s2",
        target_rotation: 0,
        target_flip: "vertical",
        asset: { kind: "emoji", ref: "⭐" },
      },
      {
        slot_id: "s3",
        target_rotation: 180,
        target_flip: "none",
        asset: { kind: "emoji", ref: "➡️" },
      },
    ],
    pieces: [
      {
        piece_id: "p1",
        initial_rotation: 270,
        initial_flip: "vertical",
        target_slot_id: "s1",
        asset: { kind: "emoji", ref: "🔺" },
      },
      {
        piece_id: "p2",
        initial_rotation: 0,
        initial_flip: "horizontal",
        target_slot_id: "s2",
        asset: { kind: "emoji", ref: "⭐" },
      },
      {
        piece_id: "p3",
        initial_rotation: 90,
        initial_flip: "none",
        target_slot_id: "s3",
        asset: { kind: "emoji", ref: "➡️" },
      },
    ],
  },
  difficulty: {
    allow_flip: true,
    rotation_step: 90,
    hint_after_ms: 8000,
    allow_retry: true,
  },
};

type Flip = "none" | "horizontal" | "vertical";

function placeAction(
  type: "drop_item" | "tap_tap_item",
  piece: string,
  slot: string
): GameAction {
  return act(type, {
    piece_id: piece,
    target_slot_id: slot,
    item_id: piece,
    target_id: slot,
  });
}

describe("place/slot (oriented) ≡ GT-019", () => {
  const cases = [
    ...GT019_FIXTURES.map((f, i) => ({
      name: `fixture ${i}`,
      content: f.content,
      difficulty: f.difficulty,
    })),
    { name: "xoay và lật hai trục", ...GT019_FLIP },
  ];
  it("có fixture bật lật mảnh", () => {
    expect(cases.some((c) => c.difficulty.allow_flip)).toBe(true);
  });

  for (const { name, content, difficulty } of cases) {
    for (const seed of [0, 1]) {
      const buildLegacy = (
        allowRetry: boolean,
        allowFlip: boolean
      ): GT019Session => {
        const diff = {
          ...difficulty,
          allow_retry: allowRetry,
          allow_flip: allowFlip,
        };
        const legacy = new GT019Session(content, diff, seed);
        legacy.prepareRound("4-5");
        return legacy;
      };
      /** Tham số adapter: hướng ban đầu lấy từ session legacy (legacy xáo theo hạt giống). */
      const paramsOf = (
        legacy: GT019Session,
        allowRetry: boolean,
        allowFlip: boolean
      ): PlaceParams => ({
        variant: "slot",
        allowRetry,
        oriented: {
          allowFlip,
          slots: content.target_slots.map((s) => ({
            id: s.slot_id,
            targetRotation: s.target_rotation,
            targetFlip: s.target_flip,
          })),
          pieces: content.pieces.map((p) => {
            const tf = required(
              legacy.getPieceTransform(p.piece_id),
              "hướng ban đầu"
            );
            return {
              id: p.piece_id,
              slotId: p.target_slot_id,
              initialRotation: tf.rotation,
              initialFlip: tf.flip,
            };
          }),
        },
      });
      const build = (allowRetry: boolean, allowFlip: boolean) => {
        const legacy = buildLegacy(allowRetry, allowFlip);
        const primitive = new PlacePrimitive(
          paramsOf(legacy, allowRetry, allowFlip)
        );
        return { legacy, primitive };
      };
      const same =
        (legacy: GT019Session, primitive: PlacePrimitive) =>
        (where: string): void => {
          for (const p of content.pieces) {
            expect(
              primitive.getPieceTransform(p.piece_id),
              `${where} hướng ${p.piece_id}`
            ).toEqual(legacy.getPieceTransform(p.piece_id));
          }
          expect([...primitive.getPlacements()], `${where} đã đặt`).toEqual([
            ...legacy.getPlacements(),
          ]);
          expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
            primitive.isClosed
          );
        };

      /** Xoay/lật mọi mảnh về đúng hướng ô của nó, tính từ hướng ban đầu. */
      const solve = (legacy: GT019Session, allowFlip: boolean): GameAction[] =>
        content.pieces.flatMap((p) => {
          const slot = required(
            content.target_slots.find((s) => s.slot_id === p.target_slot_id),
            "ô"
          );
          const tf = required(legacy.getPieceTransform(p.piece_id), "hướng");
          const turns =
            (((slot.target_rotation - tf.rotation + 360) % 360) / 90) % 4;
          const moves: GameAction[] = Array.from({ length: turns }, () =>
            act("rotate_piece", { piece_id: p.piece_id, direction: "cw" })
          );
          const targetFlip: Flip = slot.target_flip;
          if (allowFlip && tf.flip !== targetFlip) {
            const axis = targetFlip === "none" ? tf.flip : targetFlip;
            moves.push(
              act("flip_piece", {
                piece_id: p.piece_id,
                axis: axis === "vertical" ? "vertical" : "horizontal",
              })
            );
          }
          return moves;
        });

      const p0 = required(content.pieces[0], "mảnh");
      const slot0 = p0.target_slot_id;
      const otherSlot =
        content.target_slots.find((s) => s.slot_id !== slot0)?.slot_id ??
        "khong-co";
      const noise: GameAction[] = [
        ...JUNK,
        act("rotate_piece", {}),
        act("rotate_piece", null),
        act("rotate_piece", { piece_id: "khong-co", direction: "cw" }),
        act("flip_piece", { piece_id: "khong-co", axis: "horizontal" }),
        act("flip_piece", { piece_id: p0.piece_id }),
        act("sort_item", { item_id: p0.piece_id, target_id: slot0 }),
        act("drop_item", {}),
        act("drop_item", { item_id: p0.piece_id }),
        act("drop_item", { item_id: "khong-co", target_id: slot0 }),
      ];

      for (const allowFlip of [true, false]) {
        const tag = `${name} seed ${seed} allow_flip=${allowFlip}`;
        // Không lật được mà hướng lật của mảnh khác ô (seed không đổi hướng lật): màn không
        // thắng được, hợp đồng primitive từ chối nên không dựng được primitive để so.
        const winnable =
          allowFlip ||
          content.pieces.every(
            (p) =>
              (p.initial_flip ?? "none") ===
              (content.target_slots.find((s) => s.slot_id === p.target_slot_id)
                ?.target_flip ?? "none")
          );
        const itOriented = (title: string, body: () => void): void => {
          it(title, () => {
            if (winnable) {
              body();
              return;
            }
            const legacy = buildLegacy(true, false);
            for (const action of [
              ...solve(legacy, false),
              ...content.pieces.map((p) =>
                placeAction("drop_item", p.piece_id, p.target_slot_id)
              ),
            ]) {
              legacyDispatch(legacy, action);
            }
            expect(legacy.checkWinCondition(), `${tag} legacy thắng`).toBe(
              false
            );
            expect(
              PlaceParamsSchema.safeParse(paramsOf(legacy, true, false))
                .success,
              `${tag} hợp đồng`
            ).toBe(false);
          });
        };

        itOriented(`${tag}: xoay, lật, đặt sai rồi giải, thắng`, () => {
          const { legacy, primitive } = build(true, allowFlip);
          const solved = solve(legacy, allowFlip);
          expectSameRun(
            "GT-019",
            legacy,
            primitive,
            [
              ...noise,
              placeAction("drop_item", p0.piece_id, slot0),
              placeAction("drop_item", p0.piece_id, otherSlot),
              placeAction("tap_tap_item", p0.piece_id, "khong-co"),
              act("rotate_piece", { piece_id: p0.piece_id, direction: "ccw" }),
              act("rotate_piece", { piece_id: p0.piece_id, direction: "cw" }),
              act("flip_piece", { piece_id: p0.piece_id, axis: "horizontal" }),
              act("flip_piece", { piece_id: p0.piece_id, axis: "vertical" }),
              act("flip_piece", { piece_id: p0.piece_id, axis: "vertical" }),
              ...solved,
              ...content.pieces.flatMap((p, i) => [
                placeAction(
                  i % 2 === 0 ? "drop_item" : "tap_tap_item",
                  p.piece_id,
                  p.target_slot_id
                ),
                // Đặt lại mảnh đã đặt, xoay/lật mảnh đã đặt: không đổi gì.
                placeAction("drop_item", p.piece_id, p.target_slot_id),
                act("rotate_piece", { piece_id: p.piece_id, direction: "cw" }),
                act("flip_piece", { piece_id: p.piece_id, axis: "horizontal" }),
              ]),
              act("rotate_piece", { piece_id: p0.piece_id, direction: "cw" }),
            ],
            same(legacy, primitive)
          );
          expect(primitive.isWon).toBe(legacy.checkWinCondition());
          if (allowFlip) {
            expect(primitive.isWon).toBe(true);
          }
        });

        itOriented(`${tag}: allow_retry=false, đặt sai hướng đóng màn`, () => {
          const { legacy, primitive } = build(false, allowFlip);
          const solved = solve(legacy, allowFlip);
          expectSameRun(
            "GT-019 không thử lại",
            legacy,
            primitive,
            [
              // Đích lạ: phán quyết RETRY nhưng legacy không ghi gì (không đóng màn).
              placeAction("tap_tap_item", p0.piece_id, "khong-co"),
              act("rotate_piece", { piece_id: p0.piece_id, direction: "cw" }),
              placeAction("drop_item", p0.piece_id, slot0),
              placeAction("drop_item", p0.piece_id, slot0),
              ...solved,
              act("rotate_piece", { piece_id: p0.piece_id, direction: "cw" }),
              ...content.pieces.map((p) =>
                placeAction("drop_item", p.piece_id, p.target_slot_id)
              ),
            ],
            same(legacy, primitive)
          );
        });

        itOriented(`${tag}: allow_retry=false, đặt nhầm ô đóng màn`, () => {
          const { legacy, primitive } = build(false, allowFlip);
          const solved = solve(legacy, allowFlip);
          expectSameRun(
            "GT-019 nhầm ô",
            legacy,
            primitive,
            [
              ...solved,
              // Bước chấm đọc `item_id`/`target_id` (đúng ô), bước ghi đọc `piece_id`/
              // `target_slot_id` (nhầm ô): phán quyết CORRECT nhưng ghi một lần sai.
              act("drop_item", {
                piece_id: p0.piece_id,
                target_slot_id: otherSlot,
                item_id: p0.piece_id,
                target_id: slot0,
              }),
              placeAction("drop_item", p0.piece_id, otherSlot),
              ...content.pieces.map((p) =>
                placeAction("drop_item", p.piece_id, p.target_slot_id)
              ),
            ],
            same(legacy, primitive)
          );
          if (otherSlot !== "khong-co") {
            expect(primitive.isClosed).toBe(true);
          }
        });

        itOriented(
          `${tag}: allow_retry=false, giải đúng hướng rồi đặt hết thì thắng`,
          () => {
            const { legacy, primitive } = build(false, allowFlip);
            const solved = solve(legacy, allowFlip);
            expectSameRun(
              "GT-019 giải ngay",
              legacy,
              primitive,
              [
                ...solved,
                ...content.pieces.map((p) =>
                  placeAction("tap_tap_item", p.piece_id, p.target_slot_id)
                ),
              ],
              same(legacy, primitive)
            );
          }
        );
      }
    }
  }
});

// --- select/scene (spot) ≡ GT-025 -------------------------------------------------------

/** Cặp d (tài sản hỏng) bị lọc khỏi vòng; `target_count` 3 nhưng chỉ còn 2 điểm khác biệt hợp lệ. */
const GT025_BROKEN: GT025Content = {
  prompt: "Tìm khác biệt",
  target_count: 3,
  left_objects: [
    { id: "a", asset: { kind: "emoji", ref: "🐱" } },
    { id: "b", asset: { kind: "emoji", ref: "🌳" } },
    { id: "c", asset: { kind: "emoji", ref: "⭐" } },
    { id: "d", asset: { kind: "emoji", ref: "" } },
  ],
  right_objects: [
    { id: "a2", asset: { kind: "emoji", ref: "🐶" } },
    { id: "b", asset: { kind: "emoji", ref: "🌳" } },
    { id: "c2", asset: { kind: "emoji", ref: "🌙" } },
    { id: "d2", asset: { kind: "emoji", ref: "🐟" } },
  ],
  differences: [
    { id: "diff-1", left_id: "a", right_id: "a2" },
    { id: "diff-2", left_id: "c", right_id: "c2" },
    { id: "diff-3", left_id: "d", right_id: "d2" },
  ],
};

/** Ba điểm khác biệt hợp lệ nhưng `target_count` 2: tìm đủ 2 là thắng, không cần cả 3. */
const GT025_SUBSET: GT025Content = {
  prompt: "Tìm khác biệt",
  target_count: 2,
  left_objects: [
    { id: "a", asset: { kind: "emoji", ref: "🐱" } },
    { id: "b", asset: { kind: "emoji", ref: "🌳" } },
    { id: "c", asset: { kind: "emoji", ref: "⭐" } },
    { id: "d", asset: { kind: "emoji", ref: "🍎" } },
  ],
  right_objects: [
    { id: "a2", asset: { kind: "emoji", ref: "🐶" } },
    { id: "b", asset: { kind: "emoji", ref: "🌳" } },
    { id: "c2", asset: { kind: "emoji", ref: "🌙" } },
    { id: "d2", asset: { kind: "emoji", ref: "🍌" } },
  ],
  differences: [
    { id: "diff-1", left_id: "a", right_id: "a2" },
    { id: "diff-2", left_id: "c", right_id: "c2" },
    { id: "diff-3", left_id: "d", right_id: "d2" },
  ],
};

describe("select/scene (spot) ≡ GT-025", () => {
  const cases = [
    ...GT025_FIXTURES.map((f, i) => ({
      name: `fixture ${i}`,
      content: f.content,
      difficulty: f.difficulty,
    })),
    {
      name: "target_count nhỏ hơn số khác biệt",
      content: GT025_SUBSET,
      difficulty: GT025_FIXTURES[0]?.difficulty ?? {
        item_count: 3,
        hint_after_ms: 8000,
        allow_retry: true,
        show_counter: true,
      },
    },
    {
      name: "cặp hỏng bị lọc",
      content: GT025_BROKEN,
      difficulty: GT025_FIXTURES[0]?.difficulty ?? {
        item_count: 3,
        hint_after_ms: 8000,
        allow_retry: true,
        show_counter: true,
      },
    },
  ];
  const tap = (id: string, side?: "left" | "right"): GameAction =>
    act("tap_object", side ? { object_id: id, side } : { object_id: id });

  for (const { name, content, difficulty } of cases) {
    const round = resolveGT025RoundData(content, [], [], 1, 0);
    const diffs = round.effectiveDifferences;
    const diff0 = required(diffs[0], "khác biệt");
    const diffIds = new Set(diffs.flatMap((d) => [d.left_id, d.right_id]));
    const leftOnly = content.left_objects.find((o) => !diffIds.has(o.id))?.id;
    const rightOnly = content.right_objects.find((o) => !diffIds.has(o.id))?.id;

    const build = (allowRetry: boolean) => {
      const legacy = new GT025Session(
        content,
        { ...difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      const primitive = new SelectPrimitive({
        variant: "scene",
        allowRetry,
        spot: {
          requiredFoundCount: round.effectiveTargetCount,
          differences: diffs.map((d) => ({
            id: d.id,
            leftId: d.left_id,
            rightId: d.right_id,
          })),
        },
      });
      return { legacy, primitive };
    };
    const same =
      (legacy: GT025Session, primitive: SelectPrimitive) =>
      (where: string): void => {
        expect(primitive.getSelectedIds().length, `${where} đã tìm`).toBe(
          legacy.getFoundCount()
        );
        expect(!legacy.isAcceptingInput(), `${where} đóng`).toBe(
          primitive.isWon || primitive.isClosed
        );
      };
    const noise: GameAction[] = [
      act("khong_biet", { object_id: diff0.left_id }),
      act("tap_object", {}),
      act("tap_object", null),
      act("tap_object", { object_id: 5 }),
      act("tap_object", { object_id: "" }),
      act("tap_object", { item_id: diff0.left_id, side: "giua" }),
    ];
    const findAll: GameAction[] = diffs.flatMap((d, i) =>
      i % 2 === 0
        ? [tap(d.left_id, "left"), tap(d.right_id, "right")]
        : [tap(d.right_id, "right"), tap(d.left_id, "left")]
    );

    it(`${name}: tìm đủ (cả hai địa chỉ, tiền tố, item_id), chạm sai, chạm lại`, () => {
      const { legacy, primitive } = build(true);
      expectSameRun(
        "GT-025",
        legacy,
        primitive,
        [
          ...noise,
          tap("khong-co"),
          tap("khong-co", "left"),
          ...(leftOnly ? [tap(leftOnly, "left"), tap(leftOnly)] : []),
          ...(rightOnly
            ? [tap(rightOnly, "right"), tap(`right:${rightOnly}`)]
            : []),
          // Một vật chỉ thuộc phía kia: sai khi ép sai phía.
          tap(diff0.left_id, "right"),
          tap(`right:${diff0.left_id}`),
          tap(diff0.left_id, "left"),
          tap(diff0.left_id, "left"),
          act("select_item", { item_id: diff0.right_id }),
          tap(`left:${diff0.left_id}`),
          ...findAll,
          tap(diff0.left_id, "left"),
          tap("khong-co"),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`${name}: tiền tố left:/right: ghi đè phía khai báo`, () => {
      const { legacy, primitive } = build(true);
      expectSameRun(
        "GT-025 tiền tố",
        legacy,
        primitive,
        [
          // Legacy phân tích tiền tố hai lần ở bước ghi: `left:left:x` chấm sai nhưng ghi nhận `x`.
          tap(`left:left:${diff0.left_id}`),
          tap(`left:${diff0.right_id}`),
          tap(`right:${diff0.left_id}`, "left"),
          tap(`left:${diff0.left_id}`, "right"),
          tap(`right:${diff0.right_id}`, "left"),
          tap(`left:left:${diff0.left_id}`),
          ...findAll,
        ],
        same(legacy, primitive)
      );
    });

    it(`${name}: allow_retry=false, chạm sai đóng màn`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-025 không thử lại",
        legacy,
        primitive,
        [
          ...noise,
          tap(diff0.left_id, "left"),
          tap("khong-co"),
          tap(diff0.right_id, "right"),
          ...findAll,
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });

    it(`${name}: allow_retry=false, chạm vật không phải khác biệt là sai`, () => {
      for (const target of [leftOnly, rightOnly]) {
        if (!target) {
          continue;
        }
        const { legacy, primitive } = build(false);
        expectSameRun(
          "GT-025 vật thường",
          legacy,
          primitive,
          [tap(target, target === leftOnly ? "left" : "right"), ...findAll],
          same(legacy, primitive)
        );
        expect(primitive.isClosed).toBe(true);
      }
    });

    it(`${name}: allow_retry=false, tìm đủ không chạm sai thì thắng`, () => {
      const { legacy, primitive } = build(false);
      expectSameRun(
        "GT-025 giải ngay",
        legacy,
        primitive,
        findAll,
        same(legacy, primitive)
      );
      expect(primitive.isWon).toBe(true);
    });
  }

  it("cặp hỏng thật sự bị lọc khỏi vòng", () => {
    const round = resolveGT025RoundData(GT025_BROKEN, [], [], 1, 0);
    expect(round.effectiveDifferences.map((d) => d.id)).toEqual([
      "diff-1",
      "diff-2",
    ]);
    expect(round.effectiveTargetCount).toBe(2);
  });
});
