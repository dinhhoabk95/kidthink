import { describe, expect, it } from "vitest";
import {
  DialParamsSchema,
  DialPrimitive,
} from "#src/primitives/dial/dial-primitive";
import {
  SequenceAnyParamsSchema,
  SequencePrimitive,
} from "#src/primitives/sequence/sequence-primitive";

/**
 * Hợp đồng tham số của 6.2 lát 4: `sequence/{maze,command,rhythm,count}` và `dial/rotate`.
 * Mỗi biến thể: một màn hợp lệ, rồi mọi kiểu màn KHÔNG thắng được phải bị từ chối, và biên nhận.
 */

const ok = (params: object): boolean =>
  SequenceAnyParamsSchema.safeParse(params).success;
const okDial = (params: object): boolean =>
  DialParamsSchema.safeParse(params).success;

// --- sequence/maze --------------------------------------------------------------------------

const MAZE_GRID = {
  rows: 3,
  cols: 3,
  walls: [{ row: 0, col: 0, side: "s" }],
  start: { row: 0, col: 0 },
  goal: { row: 2, col: 2 },
};

describe("hợp đồng sequence/maze", () => {
  const base = { variant: "maze", grid: MAZE_GRID, requiredCells: [] };
  it("nhận màn hợp lệ, mặc định thử lại và không ô bắt buộc", () => {
    const parsed = SequenceAnyParamsSchema.parse({
      variant: "maze",
      grid: MAZE_GRID,
    });
    expect(parsed.variant).toBe("maze");
    expect(ok(base)).toBe(true);
    expect(
      new SequencePrimitive({
        variant: "maze",
        grid: { ...MAZE_GRID, walls: [{ row: 0, col: 0, side: "s" }] },
      }).variant
    ).toBe("maze");
  });
  it.each([
    [
      "ô đầu trùng ô đích",
      { ...base, grid: { ...MAZE_GRID, goal: MAZE_GRID.start } },
    ],
    [
      "ô đích ngoài lưới",
      { ...base, grid: { ...MAZE_GRID, goal: { row: 3, col: 2 } } },
    ],
    [
      "tường ngoài lưới",
      {
        ...base,
        grid: { ...MAZE_GRID, walls: [{ row: 5, col: 0, side: "n" }] },
      },
    ],
    ["ô bắt buộc ngoài lưới", { ...base, requiredCells: [{ row: 0, col: 3 }] }],
    [
      "tường bít hết lối",
      {
        ...base,
        grid: {
          ...MAZE_GRID,
          walls: [
            { row: 0, col: 0, side: "s" },
            { row: 0, col: 0, side: "e" },
          ],
        },
      },
    ],
    [
      "lưới một hàng",
      { ...base, grid: { ...MAZE_GRID, rows: 1, goal: { row: 0, col: 2 } } },
    ],
    [
      "quá ba ô bắt buộc",
      {
        ...base,
        requiredCells: [
          { row: 0, col: 1 },
          { row: 0, col: 2 },
          { row: 1, col: 2 },
          { row: 1, col: 1 },
        ],
      },
    ],
  ])("từ chối: %s", (_name, params) => {
    expect(ok(params)).toBe(false);
  });
  it("từ chối ô bắt buộc ở ngõ cụt: nét không quay đầu giữ lại được ô đó (cùng luật với stroke/maze-stroke)", () => {
    // (1,0) là ngõ cụt: vào được từ ô đầu nhưng chỉ ra bằng cách quay đầu, mà quay đầu là lùi.
    const deadEnd = {
      variant: "maze",
      grid: {
        rows: 3,
        cols: 3,
        walls: [
          { row: 1, col: 0, side: "e" },
          { row: 1, col: 0, side: "s" },
        ],
        start: { row: 0, col: 0 },
        goal: { row: 0, col: 2 },
      },
    };
    expect(ok({ ...deadEnd, requiredCells: [] })).toBe(true);
    expect(ok({ ...deadEnd, requiredCells: [{ row: 1, col: 0 }] })).toBe(false);
  });
  it("nhận ô bắt buộc nằm trên đường qua được", () => {
    expect(ok({ ...base, requiredCells: [{ row: 1, col: 1 }] })).toBe(true);
  });
});

// --- sequence/count -------------------------------------------------------------------------

describe("hợp đồng sequence/count", () => {
  const items = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ id: `i${i}` }));
  const base = { variant: "count", step: 2, items: items(4), targetTotal: 8 };
  it("nhận màn hợp lệ, mặc định cho bỏ chọn", () => {
    const parsed = SequenceAnyParamsSchema.parse(base);
    expect(parsed.variant === "count" && parsed.allowUndo).toBe(true);
  });
  it("nhận vừa đủ vật (số vật x step = tổng cần)", () => {
    expect(ok(base)).toBe(true);
  });
  it.each([
    ["không đủ vật để đếm tới đích", { ...base, targetTotal: 10 }],
    ["tổng không chia hết cho step", { ...base, targetTotal: 7 }],
    ["step ngoài 2/5/10", { ...base, step: 3, targetTotal: 9 }],
    [
      "id vật trùng nhau (đếm được ít vật hơn khai báo)",
      { ...base, items: [{ id: "a" }, { id: "a" }, { id: "b" }, { id: "c" }] },
    ],
    ["tổng cần quá nhỏ", { ...base, step: 5, targetTotal: 0 }],
    ["tổng cần không nguyên", { ...base, targetTotal: 2.5 }],
    ["không có vật", { ...base, items: [] }],
  ])("từ chối: %s", (_name, params) => {
    expect(ok(params)).toBe(false);
  });
});

// --- sequence/rhythm ------------------------------------------------------------------------

describe("hợp đồng sequence/rhythm", () => {
  const instruments = [{ id: "drum" }, { id: "bell" }];
  const base = {
    variant: "rhythm",
    instruments,
    pattern: ["drum", "bell", "drum", "bell"],
  };
  it("nhận màn hợp lệ với mặc định nhịp 80, dung sai 160, nghe 3 lần, tự phát lại", () => {
    const parsed = SequenceAnyParamsSchema.parse(base);
    expect(parsed.variant === "rhythm" && parsed.tempoBpm).toBe(80);
    expect(parsed.variant === "rhythm" && parsed.toleranceMs).toBe(160);
    expect(parsed.variant === "rhythm" && parsed.replayLimit).toBe(3);
    expect(parsed.variant === "rhythm" && parsed.allowReplay).toBe(true);
  });
  it.each([
    [
      "mẫu nhắc nhạc cụ lạ",
      { ...base, pattern: ["drum", "bell", "drum", "lạ"] },
    ],
    [
      "mẫu không có đoạn lặp",
      { ...base, pattern: ["drum", "bell", null, "drum"] },
    ],
    ["mẫu ngắn hơn 4 bước", { ...base, pattern: ["drum", "bell", "drum"] }],
    [
      "mẫu dài hơn 12 bước",
      {
        ...base,
        pattern: Array.from({ length: 13 }, (_, i) =>
          i % 2 === 0 ? "drum" : "bell"
        ),
      },
    ],
    ["nhịp độ dưới 60", { ...base, tempoBpm: 59 }],
    ["nhịp độ trên 120", { ...base, tempoBpm: 121 }],
    ["một nhạc cụ", { ...base, instruments: [{ id: "drum" }] }],
    [
      "năm nhạc cụ",
      {
        ...base,
        instruments: Array.from({ length: 5 }, (_, i) => ({ id: `n${i}` })),
      },
    ],
    [
      "id nhạc cụ trùng",
      { ...base, instruments: [{ id: "drum" }, { id: "drum" }] },
    ],
    ["dung sai không dương", { ...base, toleranceMs: 0 }],
    ["quá năm lần nghe", { ...base, replayLimit: 6 }],
  ])("từ chối: %s", (_name, params) => {
    expect(ok(params)).toBe(false);
  });
  it("nhận biên: mẫu 4 và 12 bước, nhịp 60 và 120, nhịp nghỉ, không cho nghe", () => {
    expect(ok({ ...base, tempoBpm: 60 })).toBe(true);
    expect(ok({ ...base, tempoBpm: 120 })).toBe(true);
    expect(ok({ ...base, pattern: ["drum", null, "drum", null] })).toBe(true);
    expect(ok({ ...base, replayLimit: 0 })).toBe(true);
    expect(
      ok({
        ...base,
        pattern: Array.from({ length: 12 }, (_, i) =>
          i % 2 === 0 ? "drum" : "bell"
        ),
      })
    ).toBe(true);
  });
});

// --- sequence/command -----------------------------------------------------------------------

describe("hợp đồng sequence/command", () => {
  const base = {
    variant: "command",
    grid: { rows: 3, cols: 3 },
    start: { col: 0, row: 0, facing: "right" },
    goal: { col: 2, row: 0 },
    palette: ["forward", "turn_left", "turn_right"],
    maxCommands: 3,
  };
  it("nhận màn thắng được trong đúng số lệnh ngắn nhất (forward, forward)", () => {
    expect(ok({ ...base, maxCommands: 2 })).toBe(true);
    expect(
      new SequencePrimitive({
        variant: "command",
        grid: { rows: 3, cols: 3 },
        start: { col: 0, row: 0, facing: "right" },
        goal: { col: 2, row: 0 },
        palette: ["forward", "turn_left", "turn_right"],
        maxCommands: 3,
      }).variant
    ).toBe("command");
  });
  it.each([
    ["không đủ lệnh cho đường ngắn nhất", { ...base, maxCommands: 1 }],
    [
      "ô đầu bị vật cản bít kín",
      {
        ...base,
        obstacles: [
          { col: 1, row: 0 },
          { col: 0, row: 1 },
        ],
      },
    ],
    [
      "bộ lệnh thiếu lệnh rẽ nên không tới được đích khác hàng",
      { ...base, goal: { col: 2, row: 2 }, palette: ["forward"] },
    ],
    [
      "vật nhặt đè vật cản",
      {
        ...base,
        obstacles: [{ col: 1, row: 1 }],
        collectibles: [{ id: "g", col: 1, row: 1 }],
      },
    ],
    [
      "vật nhặt đè ô đích",
      { ...base, collectibles: [{ id: "g", col: 2, row: 0 }] },
    ],
    [
      "vật nhặt ngoài lưới",
      { ...base, collectibles: [{ id: "g", col: 5, row: 5 }] },
    ],
    [
      "hai vật nhặt cùng một ô (không nhặt đủ được)",
      {
        ...base,
        collectibles: [
          { id: "g1", col: 1, row: 0 },
          { id: "g2", col: 1, row: 0 },
        ],
      },
    ],
    ["vật cản đè ô đầu", { ...base, obstacles: [{ col: 0, row: 0 }] }],
    ["vật cản đè ô đích", { ...base, obstacles: [{ col: 2, row: 0 }] }],
    ["ô đầu trùng ô đích", { ...base, goal: { col: 0, row: 0 } }],
    ["ô đích ngoài lưới", { ...base, goal: { col: 3, row: 0 } }],
    ["lưới nhỏ hơn hai", { ...base, grid: { rows: 1, cols: 3 } }],
    ["khay rỗng", { ...base, palette: [] }],
    ["trần lệnh quá 8", { ...base, maxCommands: 9 }],
    [
      "trộn lệnh tuyệt đối và tương đối (BR-E035-15)",
      { ...base, palette: ["forward", "go_right"] },
    ],
    ["lệnh lạ trong khay", { ...base, palette: ["forward", "nhay"] }],
    ["chỉ có loop (không có lệnh nào để lặp)", { ...base, palette: ["loop"] }],
  ])("từ chối: %s", (_name, params) => {
    expect(ok(params)).toBe(false);
  });
  it("nhận lệnh tuyệt đối riêng, và nhặt đủ vật rồi mới tới đích", () => {
    expect(
      ok({
        ...base,
        palette: ["go_up", "go_right", "go_down", "go_left"],
        goal: { col: 2, row: 2 },
        maxCommands: 4,
        collectibles: [{ id: "g", col: 1, row: 1 }],
      })
    ).toBe(true);
  });
  it("chỉ có vật nhặt ở ô đầu thì không cản đường (nhặt ngay từ đầu)", () => {
    expect(
      ok({
        ...base,
        maxCommands: 2,
        collectibles: [{ id: "s", col: 0, row: 0 }],
      })
    ).toBe(true);
  });
});

// --- dial/rotate ----------------------------------------------------------------------------

describe("hợp đồng dial/rotate", () => {
  const base = {
    variant: "rotate",
    dials: [{ id: "a", startRotation: 0, targetRotation: 90 }],
  };
  it("nhận màn hợp lệ", () => {
    expect(okDial(base)).toBe(true);
    expect(
      new DialPrimitive({
        variant: "rotate",
        dials: [{ id: "a", startRotation: 0, targetRotation: 90 }],
      }).variant
    ).toBe("rotate");
  });
  it.each([
    ["không có mặt quay", { ...base, dials: [] }],
    [
      "năm mặt quay",
      {
        ...base,
        dials: Array.from({ length: 5 }, (_, i) => ({
          id: `d${i}`,
          targetRotation: 90,
        })),
      },
    ],
    [
      "id trùng",
      {
        ...base,
        dials: [
          { id: "a", targetRotation: 90 },
          { id: "a", targetRotation: 180 },
        ],
      },
    ],
    [
      "đã khớp sẵn mọi mặt (thắng ngay)",
      { ...base, dials: [{ id: "a", startRotation: 90, targetRotation: 90 }] },
    ],
    [
      "cần lật mà không cho lật",
      {
        ...base,
        dials: [{ id: "a", targetRotation: 0, targetFlip: "horizontal" }],
      },
    ],
    [
      "góc không phải bội của 90",
      { ...base, dials: [{ id: "a", targetRotation: 45 }] },
    ],
    [
      "hướng lật lạ",
      {
        ...base,
        allowFlip: true,
        dials: [{ id: "a", targetRotation: 90, targetFlip: "xoay" }],
      },
    ],
  ])("từ chối: %s", (_name, params) => {
    expect(okDial(params)).toBe(false);
  });
  it("nhận: một mặt khớp sẵn nếu mặt khác còn phải làm; lật khi cho lật; bốn mặt", () => {
    expect(
      okDial({
        ...base,
        dials: [
          { id: "a", startRotation: 90, targetRotation: 90 },
          { id: "b", startRotation: 0, targetRotation: 270 },
        ],
      })
    ).toBe(true);
    expect(
      okDial({
        variant: "rotate",
        allowFlip: true,
        dials: [{ id: "a", targetRotation: 0, targetFlip: "vertical" }],
      })
    ).toBe(true);
    expect(
      okDial({
        ...base,
        dials: Array.from({ length: 4 }, (_, i) => ({
          id: `d${i}`,
          targetRotation: 180,
        })),
      })
    ).toBe(true);
  });
});
