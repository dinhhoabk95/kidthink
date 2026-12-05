import { ACTION_CORRECT, ACTION_IGNORED, ACTION_RETRY } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { isLoadablePrimitive, loadPrimitive } from "#src/primitives/loader";
import {
  PlaceParamsSchema,
  PlacePrimitive,
} from "#src/primitives/place/place-primitive";
import {
  SelectParamsSchema,
  SelectPrimitive,
} from "#src/primitives/select/select-primitive";
import { GT002_FIXTURES } from "#src/templates/GT-002/fixtures";
import { GT002Session } from "#src/templates/GT-002/session";
import { GT003_FIXTURES } from "#src/templates/GT-003/fixtures";
import { GT003Session } from "#src/templates/GT-003/session";

const OPTIONS: { id: string; isCorrect: boolean }[] = [
  { id: "a", isCorrect: true },
  { id: "b", isCorrect: false },
  { id: "c", isCorrect: true },
];

describe("SelectPrimitive", () => {
  it("hợp đồng từ chối id trùng, không có đáp án đúng, single nhiều đáp án", () => {
    expect(
      SelectParamsSchema.safeParse({
        variant: "multi",
        options: [
          { id: "a", isCorrect: true },
          { id: "a", isCorrect: false },
        ],
      }).success
    ).toBe(false);
    expect(
      SelectParamsSchema.safeParse({
        variant: "multi",
        options: [{ id: "a", isCorrect: false }],
      }).success
    ).toBe(false);
    expect(
      SelectParamsSchema.safeParse({ variant: "single", options: OPTIONS })
        .success
    ).toBe(false);
    expect(
      SelectParamsSchema.safeParse({
        variant: "multi",
        options: OPTIONS,
        requiredSelectCount: 1,
      }).success
    ).toBe(false);
    expect(
      SelectParamsSchema.safeParse({ variant: "sai", options: OPTIONS }).success
    ).toBe(false);
  });

  it("hợp đồng từ chối probe trùng hành động chọn và id không phải số ở kiểu value", () => {
    const single = [
      { id: "1", isCorrect: true },
      { id: "2", isCorrect: false },
    ];
    expect(
      SelectParamsSchema.safeParse({
        variant: "single",
        options: single,
        probes: [{ actionType: "select_item", kind: "id", ids: ["1"] }],
      }).success
    ).toBe(false);
    expect(
      SelectParamsSchema.safeParse({
        variant: "single",
        answerStyle: "value",
        options: single,
      }).success
    ).toBe(true);
    expect(
      SelectParamsSchema.safeParse({
        variant: "single",
        answerStyle: "value",
        options: [
          { id: "01", isCorrect: true },
          { id: "x", isCorrect: false },
        ],
      }).success
    ).toBe(false);
  });

  it("multi: tự thắng khi tập chọn khớp, không cần nộp; submit_selection bị bỏ qua", () => {
    const p = new SelectPrimitive({ variant: "multi", options: OPTIONS });
    expect(p.dispatch({ type: "submit_selection", data: {} })).toEqual(
      ACTION_IGNORED
    );
    p.dispatch({ type: "toggle_item", data: { item_id: "a" } });
    expect(p.isWon).toBe(false);
    p.dispatch({ type: "toggle_item", data: { item_id: "c" } });
    expect(p.isWon).toBe(true);
    expect(p.dispatch({ type: "toggle_item", data: { item_id: "b" } })).toEqual(
      ACTION_IGNORED
    );
  });

  it("multi-confirm: khớp tập chọn vẫn chưa thắng cho tới khi nộp", () => {
    const p = new SelectPrimitive({
      variant: "multi-confirm",
      options: OPTIONS,
    });
    p.dispatch({ type: "toggle_item", data: { item_id: "a" } });
    p.dispatch({ type: "toggle_item", data: { item_id: "c" } });
    expect(p.isWon).toBe(false);
    expect(p.dispatch({ type: "submit_selection", data: {} })).toEqual(
      ACTION_CORRECT
    );
    expect(p.isWon).toBe(true);
  });

  it("allowRetry=false: một lần sai đóng màn, mọi hành động sau bị bỏ qua", () => {
    const single = new SelectPrimitive({
      variant: "single",
      options: [
        { id: "a", isCorrect: true },
        { id: "b", isCorrect: false },
      ],
      allowRetry: false,
    });
    expect(
      single.dispatch({ type: "select_item", data: { item_id: "b" } })
    ).toEqual(ACTION_RETRY);
    expect(single.isClosed).toBe(true);
    expect(
      single.dispatch({ type: "select_item", data: { item_id: "a" } })
    ).toEqual(ACTION_IGNORED);
    expect(single.isWon).toBe(false);
  });

  it("reset đưa về trạng thái đầu", () => {
    const p = new SelectPrimitive({ variant: "scene", options: OPTIONS });
    p.dispatch({ type: "tap_object", data: { item_id: "b" } });
    p.dispatch({ type: "tap_object", data: { item_id: "a" } });
    expect(p.getSelectedIds()).toEqual(["a"]);
    p.reset();
    expect(p.getSelectedIds()).toEqual([]);
    expect(p.wrongAttempts).toBe(0);
  });
});

describe("PlacePrimitive", () => {
  it("hợp đồng từ chối đích ngoài danh sách, single-target nhiều đích, ô có hai vật đúng", () => {
    expect(
      PlaceParamsSchema.safeParse({
        variant: "groups",
        targets: ["g1"],
        items: [{ id: "x", targetId: "g2" }],
      }).success
    ).toBe(false);
    expect(
      PlaceParamsSchema.safeParse({
        variant: "single-target",
        targets: ["g1", "g2"],
        items: [{ id: "x", targetId: "g1" }],
      }).success
    ).toBe(false);
    expect(
      PlaceParamsSchema.safeParse({
        variant: "slot",
        targets: ["s1"],
        items: [
          { id: "x", targetId: "s1" },
          { id: "y", targetId: "s1" },
        ],
      }).success
    ).toBe(false);
  });

  it("allowRetry=false: thả sai đóng màn; thả đúng sau đó không được ghi", () => {
    const p = new PlacePrimitive({
      variant: "groups",
      targets: ["g1", "g2"],
      items: [{ id: "x", targetId: "g1" }],
      allowRetry: false,
    });
    p.dispatch({ type: "sort_item", data: { item_id: "x", group_id: "g2" } });
    expect(p.isClosed).toBe(true);
    p.dispatch({ type: "sort_item", data: { item_id: "x", group_id: "g1" } });
    expect(p.isWon).toBe(false);
    expect(p.getPlacements().size).toBe(0);
  });

  it("legacy allow_retry=false: cùng trạng thái cuối với primitive (GT-003)", () => {
    const fixture = GT003_FIXTURES[0];
    if (!fixture) {
      throw new Error("thiếu fixture GT-003");
    }
    const container = fixture.content.container.container_id;
    const wrong = fixture.content.items.find((i) => !i.is_correct);
    const right = fixture.content.items.filter((i) => i.is_correct);
    if (!wrong) {
      return;
    }
    const legacy = new GT003Session(
      fixture.content,
      { ...fixture.difficulty, allow_retry: false },
      1
    );
    legacy.prepareRound("4-5");
    const primitive = new PlacePrimitive({
      variant: "single-target",
      targets: [container],
      allowRetry: false,
      items: fixture.content.items.map((i) => ({
        id: i.item_id,
        targetId: container,
        isCorrect: i.is_correct,
      })),
    });
    const script = [wrong, ...right].map((i) => ({
      type: "drop_item",
      data: { item_id: i.item_id, container_id: container },
    }));
    for (const action of script) {
      if (!legacy.checkWinCondition()) {
        legacy.validateAction(action);
        legacy.commit(action);
      }
      primitive.dispatch(action);
      expect(primitive.isWon).toBe(legacy.checkWinCondition());
    }
    expect(primitive.isWon).toBe(false);
  });

  it("legacy allow_retry=false: GT-002 sai khi nộp đóng màn như primitive", () => {
    const fixture = GT002_FIXTURES[0];
    if (!fixture) {
      throw new Error("thiếu fixture GT-002");
    }
    const legacy = new GT002Session(
      fixture.content,
      { ...fixture.difficulty, allow_retry: false },
      1
    );
    legacy.prepareRound("4-5");
    const items = fixture.content.items;
    const primitive = new SelectPrimitive({
      variant: "multi-confirm",
      allowRetry: false,
      options: items.map((i) => ({ id: i.item_id, isCorrect: i.is_correct })),
    });
    const wrong = items.find((i) => !i.is_correct);
    const right = items.filter((i) => i.is_correct);
    const script = [
      { type: "toggle_item", data: { item_id: wrong?.item_id } },
      { type: "submit_selection", data: {} },
      ...right.map((i) => ({
        type: "toggle_item",
        data: { item_id: i.item_id },
      })),
      { type: "submit_selection", data: {} },
    ];
    for (const action of script) {
      if (!legacy.checkWinCondition()) {
        legacy.validateAction(action);
        legacy.commit(action);
      }
      primitive.dispatch(action);
      expect(primitive.isWon).toBe(legacy.checkWinCondition());
    }
    expect(primitive.isWon).toBe(false);
  });
});

describe("PlacePrimitive valued/remove — hợp đồng", () => {
  it("valued/remove bắt buộc có tham số riêng; kiểu anchor chỉ dùng với slot", () => {
    expect(PlaceParamsSchema.safeParse({ variant: "valued" }).success).toBe(
      false
    );
    expect(PlaceParamsSchema.safeParse({ variant: "remove" }).success).toBe(
      false
    );
    expect(
      PlaceParamsSchema.safeParse({
        variant: "groups",
        slotStyle: "anchor",
        targets: ["g"],
        items: [{ id: "x", targetId: "g" }],
      }).success
    ).toBe(false);
    expect(
      PlaceParamsSchema.safeParse({ variant: "groups", targets: [], items: [] })
        .success
    ).toBe(false);
  });

  it("remove: đáp án đúng phải bằng số vật còn lại, removeCount < số vật", () => {
    const base = {
      variant: "remove",
      remove: {
        items: [{ id: "a" }, { id: "b" }, { id: "c" }],
        removeCount: 1,
        options: [
          { id: "o2", value: 2, isCorrect: true },
          { id: "o1", value: 1, isCorrect: false },
        ],
      },
    };
    expect(PlaceParamsSchema.safeParse(base).success).toBe(true);
    expect(
      PlaceParamsSchema.safeParse({
        ...base,
        remove: { ...base.remove, removeCount: 3 },
      }).success
    ).toBe(false);
    expect(
      PlaceParamsSchema.safeParse({
        ...base,
        remove: {
          ...base.remove,
          options: [
            { id: "o1", value: 1, isCorrect: true },
            { id: "o2", value: 2, isCorrect: false },
          ],
        },
      }).success
    ).toBe(false);
  });

  it("hợp đồng từ chối màn không thắng được (slot thiếu vật đúng, valued không đủ)", () => {
    expect(
      PlaceParamsSchema.safeParse({
        variant: "slot",
        targets: ["s1", "s2"],
        items: [{ id: "x", targetId: "s1" }],
      }).success
    ).toBe(false);
    const total = {
      rule: "total",
      targetAmount: 4,
      coins: [
        { id: "a", value: 3 },
        { id: "b", value: 5 },
      ],
    } as const;
    expect(
      PlaceParamsSchema.safeParse({ variant: "valued", valued: total }).success
    ).toBe(false);
    expect(
      PlaceParamsSchema.safeParse({
        variant: "valued",
        valued: { ...total, exactChange: false },
      }).success
    ).toBe(true);
    expect(
      PlaceParamsSchema.safeParse({
        variant: "valued",
        valued: {
          rule: "units",
          unitCount: 2,
          options: [
            { id: "o3", value: 3, isCorrect: true },
            { id: "o2", value: 2, isCorrect: false },
          ],
        },
      }).success
    ).toBe(false);
    expect(
      PlaceParamsSchema.safeParse({
        variant: "valued",
        slotStyle: "anchor",
        valued: { ...total, exactChange: false },
      }).success
    ).toBe(false);
  });

  it("valued/total: gỡ xu lùi tổng; trả thiếu là sai, trả đủ thắng", () => {
    const p = new PlacePrimitive({
      variant: "valued",
      valued: {
        rule: "total",
        targetAmount: 3,
        coins: [
          { id: "a", value: 1 },
          { id: "b", value: 2 },
        ],
      },
    });
    p.dispatch({ type: "deposit_coin", data: { coin_id: "a" } });
    expect(p.dispatch({ type: "pay", data: {} })).toEqual(ACTION_RETRY);
    expect(p.wrongAttempts).toBe(1);
    p.dispatch({ type: "deposit_coin", data: { coin_id: "b" } });
    p.dispatch({ type: "remove_coin", data: {} });
    expect(p.getProgress()).toBe(1);
    p.dispatch({ type: "deposit_coin", data: { coin_id: "b" } });
    expect(p.dispatch({ type: "pay", data: {} })).toEqual(ACTION_CORRECT);
    expect(p.isWon).toBe(true);
  });

  it("reset đưa valued và remove về trạng thái đầu", () => {
    const p = new PlacePrimitive({
      variant: "valued",
      valued: {
        rule: "units",
        unitCount: 2,
        options: [
          { id: "o2", value: 2, isCorrect: true },
          { id: "o3", value: 3, isCorrect: false },
        ],
      },
    });
    p.dispatch({ type: "place_unit", data: {} });
    expect(p.getProgress()).toBe(1);
    p.reset();
    expect(p.getProgress()).toBe(0);
    expect(p.isWon).toBe(false);
  });
});

describe("loader nạp lười", () => {
  it("nạp được select và place, lớp dựng được thể hiện", async () => {
    expect(isLoadablePrimitive("select")).toBe(true);
    expect(isLoadablePrimitive("dial")).toBe(true);
    const Select = await loadPrimitive("select");
    const Place = await loadPrimitive("place");
    expect(
      new Select({ variant: "single", options: [{ id: "a", isCorrect: true }] })
        .variant
    ).toBe("single");
    expect(
      new Place({
        variant: "groups",
        targets: ["g"],
        items: [{ id: "x", targetId: "g" }],
      }).variant
    ).toBe("groups");
  });

  it("nạp lười sequence và pair, lớp dựng được thể hiện", async () => {
    expect(isLoadablePrimitive("sequence")).toBe(true);
    expect(isLoadablePrimitive("pair")).toBe(true);
    const Sequence = await loadPrimitive("sequence");
    const Pair = await loadPrimitive("pair");
    expect(
      new Sequence({
        variant: "order",
        items: [{ id: "a" }, { id: "b" }],
        target: ["b", "a"],
      }).variant
    ).toBe("order");
    expect(
      new Pair({
        variant: "match",
        pairs: [
          { id: "p1", leftId: "l1", rightId: "r1" },
          { id: "p2", leftId: "l2", rightId: "r2" },
        ],
      }).variant
    ).toBe("match");
  });
});

describe("loader nạp lười grid-rule và timing", () => {
  it("nạp được cả hai, lớp dựng được thể hiện", async () => {
    expect(isLoadablePrimitive("grid-rule")).toBe(true);
    expect(isLoadablePrimitive("timing")).toBe(true);
    expect(isLoadablePrimitive("dial")).toBe(true);
    const GridRule = await loadPrimitive("grid-rule");
    const Timing = await loadPrimitive("timing");
    expect(
      new GridRule({
        variant: "pattern",
        rule: "motif",
        palette: ["a", "b"],
      }).variant
    ).toBe("pattern");
    expect(
      new Timing({
        variant: "go-no-go",
        trials: [
          { id: "t1", kind: "go" },
          { id: "t2", kind: "nogo" },
        ],
      }).variant
    ).toBe("go-no-go");
  });
});

describe("loader nạp lười dial, stroke, intro", () => {
  it("nạp được cả ba, lớp dựng được thể hiện", async () => {
    for (const id of ["dial", "stroke", "intro"] as const) {
      expect(isLoadablePrimitive(id)).toBe(true);
    }
    const Dial = await loadPrimitive("dial");
    const Stroke = await loadPrimitive("stroke");
    const Intro = await loadPrimitive("intro");
    expect(
      new Dial({
        variant: "scale",
        goal: "pick_heavier",
        left: [{ id: "a", weight: 3 }],
        right: [{ id: "b", weight: 1 }],
        tray: [],
        allowRetry: true,
      }).variant
    ).toBe("scale");
    expect(
      new Stroke({
        variant: "trace",
        waypoints: [
          { id: "p1", x: 0, y: 0, order: 0 },
          { id: "p2", x: 10, y: 0, order: 1 },
        ],
        tolerancePx: 20,
        allowRetry: true,
      }).variant
    ).toBe("trace");
    expect(
      new Intro({ variant: "storybook", pages: [{ id: "a" }] }).variant
    ).toBe("storybook");
  });
});

describe("loader nạp lười sequence: đủ năm biến thể và dial/rotate (6.2 lát 4)", () => {
  it("dựng được từng biến thể sequence qua lớp nạp lười", async () => {
    const Sequence = await loadPrimitive("sequence");
    const grid = {
      rows: 3,
      cols: 3,
      walls: [],
      start: { row: 0, col: 0 },
      goal: { row: 2, col: 2 },
    };
    expect(new Sequence({ variant: "maze", grid }).variant).toBe("maze");
    expect(
      new Sequence({
        variant: "command",
        grid: { rows: 3, cols: 3 },
        start: { col: 0, row: 0, facing: "right" },
        goal: { col: 2, row: 0 },
        palette: ["forward"],
        maxCommands: 2,
      }).variant
    ).toBe("command");
    expect(
      new Sequence({
        variant: "rhythm",
        instruments: [{ id: "a" }, { id: "b" }],
        pattern: ["a", "b", "a", "b"],
      }).variant
    ).toBe("rhythm");
    expect(
      new Sequence({
        variant: "count",
        step: 5,
        items: [{ id: "a" }, { id: "b" }],
        targetTotal: 10,
      }).variant
    ).toBe("count");
  });

  it("dựng được dial/rotate qua lớp nạp lười", async () => {
    const Dial = await loadPrimitive("dial");
    expect(
      new Dial({
        variant: "rotate",
        dials: [{ id: "a", targetRotation: 90 }],
      }).variant
    ).toBe("rotate");
  });
});
