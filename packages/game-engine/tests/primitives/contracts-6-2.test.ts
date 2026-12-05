import { describe, expect, it } from "vitest";
import { PairParamsSchema } from "#src/primitives/pair/pair-primitive";
import { PlaceParamsSchema } from "#src/primitives/place/place-primitive";
import { SelectParamsSchema } from "#src/primitives/select/select-primitive";
import { SequenceParamsSchema } from "#src/primitives/sequence/sequence-primitive";

/** Hợp đồng tham số của `sequence`, `pair` và hai mở rộng `oriented`, `spot` (6.1, 6.2 lát 1). */

const ITEMS = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("hợp đồng sequence/order", () => {
  const ok = { variant: "order", items: ITEMS, target: ["a", "b", "c"] };
  it("nhận tham số hợp lệ, mặc định thử lại và hành động nộp", () => {
    const parsed = SequenceParamsSchema.parse(ok);
    expect(parsed.allowRetry).toBe(true);
    expect(parsed.matchMode).toBe("exact");
    expect(parsed.submitActions).toEqual([
      "submit_order",
      "sequence_submitted",
    ]);
  });
  it.each([
    ["biến thể chưa có mã", { ...ok, variant: "maze" }],
    ["id bước trùng", { ...ok, items: [{ id: "a" }, { id: "a" }] }],
    ["target lặp", { ...ok, target: ["a", "a", "b"] }],
    ["target có id lạ", { ...ok, target: ["a", "b", "z"] }],
    ["exact mà target thiếu bước", { ...ok, target: ["a", "b"] }],
    [
      "initialSequence không phải hoán vị",
      { ...ok, initialSequence: ["a", "b"] },
    ],
    ["một bước", { ...ok, items: [{ id: "a" }], target: ["a"] }],
  ])("từ chối: %s", (_name, params) => {
    expect(SequenceParamsSchema.safeParse(params).success).toBe(false);
  });
  it("prefix cho phép target ngắn hơn số bước", () => {
    expect(
      SequenceParamsSchema.safeParse({
        ...ok,
        matchMode: "prefix",
        target: ["b"],
      }).success
    ).toBe(true);
  });
});

describe("hợp đồng pair", () => {
  const pairs = [
    { id: "p1", leftId: "l1", rightId: "r1" },
    { id: "p2", leftId: "l2", rightId: "r2" },
  ];
  const cards = [
    { id: "c1", pairKey: "k1" },
    { id: "c2", pairKey: "k1" },
    { id: "c3", pairKey: "k2" },
    { id: "c4", pairKey: "k2" },
  ];
  it("nhận match và flip-cards hợp lệ", () => {
    expect(
      PairParamsSchema.safeParse({ variant: "match", pairs }).success
    ).toBe(true);
    expect(
      PairParamsSchema.safeParse({ variant: "flip-cards", cards }).success
    ).toBe(true);
  });
  it.each([
    ["biến thể lạ", { variant: "khong-co", pairs }],
    ["một cặp", { variant: "match", pairs: pairs.slice(0, 1) }],
    [
      "id vật phải trùng",
      { variant: "match", pairs: [pairs[0], { ...pairs[1], rightId: "r1" }] },
    ],
    [
      "thẻ lẻ (pairKey có ba thẻ)",
      {
        variant: "flip-cards",
        cards: [...cards.slice(0, 3), { id: "c4", pairKey: "k1" }],
      },
    ],
    [
      "id thẻ trùng",
      {
        variant: "flip-cards",
        cards: [...cards.slice(0, 3), { id: "c1", pairKey: "k2" }],
      },
    ],
    ["ít hơn bốn thẻ", { variant: "flip-cards", cards: cards.slice(0, 2) }],
  ])("từ chối: %s", (_name, params) => {
    expect(PairParamsSchema.safeParse(params).success).toBe(false);
  });
});

describe("hợp đồng place/slot có hướng mảnh (oriented)", () => {
  const oriented = {
    pieces: [{ id: "p", slotId: "s" }],
    slots: [{ id: "s", targetRotation: 90 }],
  };
  it("nhận tham số hợp lệ với mặc định hướng", () => {
    const parsed = PlaceParamsSchema.parse({ variant: "slot", oriented });
    expect(parsed.oriented?.allowFlip).toBe(false);
    expect(parsed.oriented?.pieces[0]?.initialRotation).toBe(0);
  });
  it.each([
    ["ngoài biến thể slot", { variant: "groups", oriented }],
    [
      "mảnh trỏ ô lạ",
      {
        variant: "slot",
        oriented: { ...oriented, pieces: [{ id: "p", slotId: "z" }] },
      },
    ],
    [
      "góc xoay không phải bội 90",
      {
        variant: "slot",
        oriented: { ...oriented, slots: [{ id: "s", targetRotation: 45 }] },
      },
    ],
    [
      "đi cùng slotStyle anchor",
      { variant: "slot", slotStyle: "anchor", oriented },
    ],
    [
      "không lật được mà hướng lật ban đầu khác ô (không thắng được)",
      {
        variant: "slot",
        oriented: {
          ...oriented,
          slots: [{ id: "s", targetRotation: 90, targetFlip: "horizontal" }],
        },
      },
    ],
  ])("từ chối: %s", (_name, params) => {
    expect(PlaceParamsSchema.safeParse(params).success).toBe(false);
  });
});

describe("hợp đồng select/scene kiểu tìm khác biệt (spot)", () => {
  const spot = {
    differences: [{ id: "d1", leftId: "l", rightId: "r" }],
    requiredFoundCount: 1,
  };
  it("nhận spot không cần options", () => {
    expect(
      SelectParamsSchema.safeParse({ variant: "scene", spot }).success
    ).toBe(true);
  });
  it.each([
    ["ngoài biến thể scene", { variant: "multi", spot }],
    [
      "đi cùng options",
      { variant: "scene", spot, options: [{ id: "x", isCorrect: true }] },
    ],
    [
      "đòi tìm nhiều hơn số khác biệt",
      { variant: "scene", spot: { ...spot, requiredFoundCount: 2 } },
    ],
    [
      "id khác biệt trùng",
      {
        variant: "scene",
        spot: {
          requiredFoundCount: 1,
          differences: [spot.differences[0], spot.differences[0]],
        },
      },
    ],
    ["không có options lẫn spot", { variant: "scene" }],
    [
      "điểm khác biệt trùng cả hai vật với điểm trước (không chạm tới được)",
      {
        variant: "scene",
        spot: {
          requiredFoundCount: 2,
          differences: [
            { id: "d1", leftId: "l", rightId: "r" },
            { id: "d2", leftId: "l", rightId: "r" },
          ],
        },
      },
    ],
  ])("từ chối: %s", (_name, params) => {
    expect(SelectParamsSchema.safeParse(params).success).toBe(false);
  });
  it("điểm khác biệt chung một vế vẫn chạm tới được qua vế kia", () => {
    expect(
      SelectParamsSchema.safeParse({
        variant: "scene",
        spot: {
          requiredFoundCount: 2,
          differences: [
            { id: "d1", leftId: "l", rightId: "r1" },
            { id: "d2", leftId: "l", rightId: "r2" },
          ],
        },
      }).success
    ).toBe(true);
  });
  it("lật được thì hướng lật ban đầu khác ô vẫn hợp lệ", () => {
    expect(
      PlaceParamsSchema.safeParse({
        variant: "slot",
        oriented: {
          allowFlip: true,
          pieces: [{ id: "p", slotId: "s", initialFlip: "vertical" }],
          slots: [{ id: "s", targetFlip: "horizontal" }],
        },
      }).success
    ).toBe(true);
  });
});
