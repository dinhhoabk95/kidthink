import { describe, expect, it } from "vitest";
import { DialParamsSchema } from "#src/primitives/dial/dial-primitive";
import { IntroParamsSchema } from "#src/primitives/intro/intro-primitive";
import { StrokeParamsSchema } from "#src/primitives/stroke/stroke-primitive";

/**
 * Hợp đồng tham số của `dial`, `stroke`, `intro` (6.2 lát 3). Mọi ca "từ chối" là một màn KHÔNG
 * THẮNG ĐƯỢC (hoặc thắng sẵn/mơ hồ): hợp đồng phải chặn trước khi chạy. Mỗi nhóm có cả ca nhận
 * ở biên để hợp đồng không chặt quá.
 */

const dial = (p: object) => DialParamsSchema.safeParse(p).success;
const stroke = (p: object) => StrokeParamsSchema.safeParse(p).success;
const intro = (p: object) => IntroParamsSchema.safeParse(p).success;

describe("hợp đồng dial/scale", () => {
  const ok = {
    variant: "scale",
    goal: "balance",
    left: [{ id: "l", weight: 4 }],
    right: [{ id: "r", weight: 6 }],
    tray: [{ id: "t", weight: 2 }],
  };
  it("nhận balance có lời giải và giá trị mặc định", () => {
    expect(dial(ok)).toBe(true);
    const parsed = DialParamsSchema.parse(ok);
    expect(parsed.variant === "scale" && parsed.allowRetry).toBe(true);
  });
  it.each([
    [
      "id vật trùng giữa đĩa và khay",
      { ...ok, tray: [{ id: "l", weight: 2 }] },
    ],
    ["balance không có khay", { ...ok, tray: [] }],
    ["khay không đủ để cân", { ...ok, tray: [{ id: "t", weight: 3 }] }],
    [
      "đã cân bằng sẵn",
      {
        ...ok,
        right: [{ id: "r", weight: 4 }],
        tray: [{ id: "t", weight: 1 }],
      },
    ],
    [
      "so sánh hai đĩa bằng nhau",
      { ...ok, goal: "pick_heavier", right: [{ id: "r", weight: 4 }] },
    ],
    [
      "so sánh hai đĩa trống",
      { ...ok, goal: "pick_lighter", left: [], right: [] },
    ],
    ["vật nặng 0", { ...ok, tray: [{ id: "t", weight: 0 }] }],
  ])("từ chối: %s", (_name, params) => {
    expect(dial(params)).toBe(false);
  });
  it.each([
    ["so sánh nặng hơn", { ...ok, goal: "pick_heavier", tray: [] }],
    ["so sánh nhẹ hơn", { ...ok, goal: "pick_lighter", tray: [] }],
    [
      "balance chỉ cần một tập con của khay",
      {
        ...ok,
        tray: [
          { id: "t1", weight: 2 },
          { id: "t2", weight: 9 },
        ],
      },
    ],
  ])("nhận: %s", (_name, params) => {
    expect(dial(params)).toBe(true);
  });
});

describe("hợp đồng dial/clock-hand", () => {
  const target = { hour: 4, minute: 30 };
  const read = {
    variant: "clock-hand",
    mode: "read",
    target,
    options: [
      { hour: 4, minute: 30, isCorrect: true },
      { hour: 5, minute: 30, isCorrect: false },
    ],
  };
  const set = {
    variant: "clock-hand",
    mode: "set",
    target,
    initial: { hour: 12, minute: 0 },
  };
  const match = {
    variant: "clock-hand",
    mode: "match",
    target,
    cards: [
      { id: "a", hour: 4, minute: 30 },
      { id: "b", hour: 6, minute: 0 },
    ],
  };
  it("nhận ba chế độ hợp lệ", () => {
    expect(dial(read)).toBe(true);
    expect(dial(set)).toBe(true);
    expect(dial(match)).toBe(true);
  });
  it.each([
    [
      "read: không phương án nào đúng",
      {
        ...read,
        options: [
          { hour: 4, minute: 30, isCorrect: false },
          { hour: 5, minute: 0, isCorrect: false },
        ],
      },
    ],
    [
      "read: hai phương án đúng",
      {
        ...read,
        options: [
          { hour: 4, minute: 30, isCorrect: true },
          { hour: 5, minute: 0, isCorrect: true },
        ],
      },
    ],
    [
      "read: phương án đúng khác giờ đích",
      {
        ...read,
        options: [
          { hour: 3, minute: 0, isCorrect: true },
          { hour: 5, minute: 0, isCorrect: false },
        ],
      },
    ],
    ["read: một phương án", { ...read, options: [read.options[0]] }],
    ["set: giờ ban đầu bằng giờ đích", { ...set, initial: target }],
    ["set: phút đích không chạm được (bước 60)", { ...set, minuteStep: 60 }],
    [
      "set: phút đích không chạm được (bước 15 với phút 20)",
      { ...set, target: { hour: 4, minute: 20 }, minuteStep: 15 },
    ],
    [
      "match: id thẻ trùng",
      { ...match, cards: [match.cards[0], { ...match.cards[1], id: "a" }] },
    ],
    [
      "match: không thẻ nào chạm được",
      {
        ...match,
        minuteStep: 60,
        cards: [
          { id: "a", hour: 4, minute: 30 },
          { id: "b", hour: 6, minute: 15 },
        ],
      },
    ],
    ["match: một thẻ", { ...match, cards: [match.cards[0]] }],
    ["bước chỉnh kim lạ", { ...set, minuteStep: 20 }],
  ])("từ chối: %s", (_name, params) => {
    expect(dial(params)).toBe(false);
  });
  it("nhận set bước 60 với phút 0 và match có thẻ phút 0 ở bước 60", () => {
    expect(
      dial({ ...set, target: { hour: 4, minute: 0 }, minuteStep: 60 })
    ).toBe(true);
    expect(
      dial({
        ...match,
        minuteStep: 60,
        cards: [
          { id: "a", hour: 4, minute: 15 },
          { id: "b", hour: 6, minute: 0 },
        ],
      })
    ).toBe(true);
  });
});

describe("hợp đồng dial/pour", () => {
  const cups = [
    { id: "a", capacity: 6, fill: 2 },
    { id: "b", capacity: 6, fill: 5 },
  ];
  const ok = { variant: "pour", questionType: "more", cups };
  it("nhận câu hỏi so sánh và mặc định", () => {
    expect(dial(ok)).toBe(true);
    const parsed = DialParamsSchema.parse(ok);
    expect(parsed.variant === "pour" && parsed.conservationDemoMs).toBe(0);
  });
  it.each([
    ["id cốc trùng", { ...ok, cups: [cups[0], { ...cups[1], id: "a" }] }],
    [
      "mức nước vượt dung tích",
      { ...ok, cups: [cups[0], { ...cups[1], fill: 7 }] },
    ],
    [
      "vạch riêng vượt dung tích",
      { ...ok, cups: [cups[0], { ...cups[1], target: 9 }] },
    ],
    ["same không có cặp cùng mức", { ...ok, questionType: "same" }],
    ["một cốc", { ...ok, cups: [cups[0]] }],
    [
      "năm cốc",
      {
        ...ok,
        cups: [...cups, ...cups, cups[0]].map((c, i) => ({
          ...c,
          id: `c${i}`,
        })),
      },
    ],
    [
      "pour_to_mark: vạch chung vượt mọi cốc",
      { ...ok, questionType: "pour_to_mark", target: 9 },
    ],
    [
      "pour_to_mark có màn trình diễn bảo toàn",
      {
        ...ok,
        questionType: "pour_to_mark",
        target: 3,
        conservationDemoMs: 2000,
      },
    ],
    ["demo âm", { ...ok, conservationDemoMs: -1 }],
  ])("từ chối: %s", (_name, params) => {
    expect(dial(params)).toBe(false);
  });
  it.each([
    [
      "same có cặp cùng mức",
      { ...ok, questionType: "same", cups: [cups[0], { ...cups[1], fill: 2 }] },
    ],
    [
      "pour_to_mark vạch chung vừa một cốc",
      { ...ok, questionType: "pour_to_mark", target: 6 },
    ],
    [
      "pour_to_mark vạch riêng từng cốc",
      {
        ...ok,
        questionType: "pour_to_mark",
        cups: [{ ...cups[0], target: 3 }, cups[1]],
      },
    ],
    ["so sánh có demo bảo toàn", { ...ok, conservationDemoMs: 2000 }],
  ])("nhận: %s", (_name, params) => {
    expect(dial(params)).toBe(true);
  });
});

describe("hợp đồng stroke/trace", () => {
  const wp = (id: string, order: number) => ({
    id,
    x: order * 50,
    y: 20,
    order,
  });
  const ok = {
    variant: "trace",
    waypoints: [wp("a", 0), wp("b", 1), wp("c", 2)],
  };
  it("nhận tham số hợp lệ với dung sai mặc định", () => {
    const parsed = StrokeParamsSchema.parse(ok);
    expect(parsed.variant === "trace" && parsed.tolerancePx).toBe(40);
  });
  it.each([
    ["một điểm", { ...ok, waypoints: [wp("a", 0)] }],
    ["id trùng", { ...ok, waypoints: [wp("a", 0), wp("a", 1)] }],
    ["thứ tự trùng", { ...ok, waypoints: [wp("a", 0), wp("b", 0)] }],
    ["dung sai 15", { ...ok, tolerancePx: 15 }],
    ["dung sai 81", { ...ok, tolerancePx: 81 }],
    [
      "13 điểm",
      {
        ...ok,
        waypoints: Array.from({ length: 13 }, (_, i) => wp(`p${i}`, i)),
      },
    ],
    ["toạ độ âm", { ...ok, waypoints: [{ ...wp("a", 0), x: -1 }, wp("b", 1)] }],
  ])("từ chối: %s", (_name, params) => {
    expect(stroke(params)).toBe(false);
  });
  it("nhận dung sai biên 16 và 80, 12 điểm", () => {
    expect(stroke({ ...ok, tolerancePx: 16 })).toBe(true);
    expect(stroke({ ...ok, tolerancePx: 80 })).toBe(true);
    expect(
      stroke({
        ...ok,
        waypoints: Array.from({ length: 12 }, (_, i) => wp(`p${i}`, i)),
      })
    ).toBe(true);
  });
});

describe("hợp đồng stroke/maze-stroke", () => {
  const ok = {
    variant: "maze-stroke",
    grid: {
      rows: 3,
      cols: 3,
      walls: [],
      start: { row: 0, col: 0 },
      goal: { row: 2, col: 2 },
    },
  };
  it("nhận lưới trống và mặc định", () => {
    const parsed = StrokeParamsSchema.parse(ok);
    expect(parsed.variant === "maze-stroke" && parsed.requiredCells).toEqual(
      []
    );
  });
  it.each([
    ["đầu trùng đích", { ...ok, grid: { ...ok.grid, goal: ok.grid.start } }],
    [
      "đích ngoài lưới",
      { ...ok, grid: { ...ok.grid, goal: { row: 3, col: 0 } } },
    ],
    [
      "tường ngoài lưới",
      { ...ok, grid: { ...ok.grid, walls: [{ row: 5, col: 0, side: "n" }] } },
    ],
    ["ô bắt buộc ngoài lưới", { ...ok, requiredCells: [{ row: 0, col: 9 }] }],
    [
      "tường chặn kín đầu",
      {
        ...ok,
        grid: {
          ...ok.grid,
          walls: [
            { row: 0, col: 0, side: "e" },
            { row: 0, col: 0, side: "s" },
          ],
        },
      },
    ],
    [
      "ô bắt buộc nằm ngõ cụt (vẽ không quay đầu được nên không ghé rồi ra)",
      {
        variant: "maze-stroke",
        grid: {
          rows: 2,
          cols: 3,
          walls: [
            { row: 0, col: 1, side: "e" },
            { row: 1, col: 0, side: "n" },
          ],
          start: { row: 0, col: 0 },
          goal: { row: 0, col: 2 },
        },
        requiredCells: [{ row: 1, col: 0 }],
      },
    ],
    ["lưới một hàng", { ...ok, grid: { ...ok.grid, rows: 1 } }],
  ])("từ chối: %s", (_name, params) => {
    expect(stroke(params)).toBe(false);
  });
  it("nhận ô bắt buộc nằm trên đường đi và lưới 2×2", () => {
    expect(stroke({ ...ok, requiredCells: [{ row: 1, col: 0 }] })).toBe(true);
    expect(
      stroke({
        variant: "maze-stroke",
        grid: {
          rows: 2,
          cols: 2,
          walls: [],
          start: { row: 0, col: 0 },
          goal: { row: 1, col: 1 },
        },
      })
    ).toBe(true);
  });
});

describe("hợp đồng intro", () => {
  const present = (id: string) => ({ action: "present", targetId: id });
  const concept = {
    variant: "concept",
    steps: [
      present("a"),
      { action: "echo", targetId: "a" },
      { action: "recognise", targetId: "a", distractorIds: ["b"] },
      { action: "link", sourceId: "a", targetId: "b" },
      { action: "recall", targetId: "a", optionIds: ["a", "b"] },
    ],
  };
  it("nhận chuỗi đủ năm loại bước và mặc định", () => {
    expect(intro(concept)).toBe(true);
    const parsed = IntroParamsSchema.parse(concept);
    expect(parsed.variant === "concept" && parsed.requiresReintro).toBe(false);
    expect(parsed.variant === "concept" && parsed.startStep).toBe(0);
  });
  it.each([
    ["không bước nào", { ...concept, steps: [] }],
    [
      "recognise: nhiễu trùng đích",
      {
        ...concept,
        steps: [{ action: "recognise", targetId: "a", distractorIds: ["a"] }],
      },
    ],
    [
      "recognise: nhiễu lặp",
      {
        ...concept,
        steps: [
          { action: "recognise", targetId: "a", distractorIds: ["b", "b"] },
        ],
      },
    ],
    [
      "recognise: không có nhiễu",
      {
        ...concept,
        steps: [{ action: "recognise", targetId: "a", distractorIds: [] }],
      },
    ],
    [
      "link: hai đầu trùng",
      { ...concept, steps: [{ action: "link", sourceId: "a", targetId: "a" }] },
    ],
    [
      "recall: phương án không chứa đáp án",
      {
        ...concept,
        steps: [{ action: "recall", targetId: "a", optionIds: ["b", "c"] }],
      },
    ],
    [
      "recall: phương án lặp",
      {
        ...concept,
        steps: [{ action: "recall", targetId: "a", optionIds: ["a", "a"] }],
      },
    ],
    [
      "recall: đáp án đúng khai riêng không nằm trong phương án",
      {
        ...concept,
        steps: [
          {
            action: "recall",
            targetId: "a",
            correctId: "z",
            optionIds: ["a", "b"],
          },
        ],
      },
    ],
    ["bắt đầu ngoài chuỗi (thắng sẵn)", { ...concept, startStep: 5 }],
    [
      "echo nghe lại 0 lần",
      {
        ...concept,
        steps: [{ action: "echo", targetId: "a", repeatCount: 0 }],
      },
    ],
    ["storybook không trang", { variant: "storybook", pages: [] }],
    [
      "storybook trùng id",
      { variant: "storybook", pages: [{ id: "a" }, { id: "a" }] },
    ],
  ])("từ chối: %s", (_name, params) => {
    expect(intro(params)).toBe(false);
  });
  it("nhận bước bắt đầu biên (cuối chuỗi), recall có correctId khác đích, storybook một trang", () => {
    expect(intro({ ...concept, startStep: 4 })).toBe(true);
    expect(
      intro({
        ...concept,
        steps: [
          {
            action: "recall",
            targetId: "a",
            correctId: "b",
            optionIds: ["a", "b"],
          },
        ],
      })
    ).toBe(true);
    expect(intro({ variant: "storybook", pages: [{ id: "a" }] })).toBe(true);
  });
});
