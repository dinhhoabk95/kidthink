import { describe, expect, it } from "vitest";
import { GridRuleParamsSchema } from "#src/primitives/grid-rule/grid-rule-primitive";
import { TimingParamsSchema } from "#src/primitives/timing/timing-primitive";

/**
 * Hợp đồng tham số của `grid-rule` và `timing` (6.2 lát 2). Mọi ca "từ chối" là một màn KHÔNG
 * THẮNG ĐƯỢC (hoặc vô nghĩa): hợp đồng phải chặn trước khi chạy, không để nhận im lặng.
 */

const grid = (p: object) => GridRuleParamsSchema.safeParse(p).success;
const timing = (p: object) => TimingParamsSchema.safeParse(p).success;

// --- timing --------------------------------------------------------------------------------

describe("hợp đồng timing/flash-recall", () => {
  const ok = {
    variant: "flash-recall",
    itemCount: 2,
    options: [{ value: 1 }, { value: 2 }, { value: 3 }],
  };
  it("nhận tham số hợp lệ với mặc định", () => {
    const parsed = TimingParamsSchema.parse(ok);
    expect(parsed.variant === "flash-recall" && parsed.flashMs).toBe(1500);
    expect(parsed.variant === "flash-recall" && parsed.allowReplay).toBe(true);
    expect(parsed.variant === "flash-recall" && parsed.allowRetry).toBe(true);
  });
  it.each([
    ["không phương án nào bằng itemCount", { ...ok, itemCount: 4 }],
    [
      "giá trị phương án trùng",
      { ...ok, options: [{ value: 2 }, { value: 2 }] },
    ],
    ["một phương án", { ...ok, options: [{ value: 2 }] }],
    ["chớp dưới sàn 800 ms", { ...ok, flashMs: 799 }],
    ["chớp quá 3000 ms", { ...ok, flashMs: 3001 }],
    ["không có vật nào", { ...ok, itemCount: 0 }],
    [
      "giá trị không nguyên",
      { ...ok, options: [{ value: 1.5 }, { value: 2 }] },
    ],
  ])("từ chối: %s", (_name, params) => {
    expect(timing(params)).toBe(false);
  });
  it("nhận ranh giới 800 và 3000 ms", () => {
    expect(timing({ ...ok, flashMs: 800 })).toBe(true);
    expect(timing({ ...ok, flashMs: 3000 })).toBe(true);
  });
});

describe("hợp đồng timing/go-no-go", () => {
  const trials = [
    { id: "t1", kind: "go" },
    { id: "t2", kind: "nogo" },
  ];
  const ok = { variant: "go-no-go", trials };
  it("nhận tham số hợp lệ với mặc định", () => {
    const parsed = TimingParamsSchema.parse(ok);
    expect(parsed.variant === "go-no-go" && parsed.stimulusWindowMs).toBe(2000);
    expect(parsed.variant === "go-no-go" && parsed.isiMs).toBe(500);
    expect(parsed.variant === "go-no-go" && parsed.untimed).toBe(false);
  });
  it.each([
    ["một lượt", { ...ok, trials: [{ id: "t1", kind: "go" }] }],
    [
      "id lượt trùng",
      {
        ...ok,
        trials: [
          { id: "t1", kind: "go" },
          { id: "t1", kind: "nogo" },
        ],
      },
    ],
    [
      "loại lượt lạ",
      {
        ...ok,
        trials: [
          { id: "t1", kind: "go" },
          { id: "t2", kind: "x" },
        ],
      },
    ],
    ["cửa sổ dưới 500 ms", { ...ok, stimulusWindowMs: 499 }],
    ["nghỉ âm", { ...ok, isiMs: -1 }],
  ])("từ chối: %s", (_name, params) => {
    expect(timing(params)).toBe(false);
  });
});

describe("hợp đồng timing/rule-switch", () => {
  const items = [
    { id: "i1", color: "red", shape: "circle" },
    { id: "i2", color: "blue", shape: "star", size: "big" },
  ];
  const rules = [
    { id: "r1", dimension: "color", targetValue: "red" },
    { id: "r2", dimension: "shape", targetValue: "star" },
  ];
  const ok = { variant: "rule-switch", rules, items };
  it("nhận tham số hợp lệ với mặc định", () => {
    const parsed = TimingParamsSchema.parse(ok);
    expect(parsed.variant === "rule-switch" && parsed.switchAfterTrials).toBe(
      2
    );
    expect(parsed.variant === "rule-switch" && parsed.signalDurationMs).toBe(
      2000
    );
  });
  it("nhận luật theo cỡ khi có vật mang đúng cỡ", () => {
    expect(
      timing({
        ...ok,
        rules: [rules[0], { id: "r3", dimension: "size", targetValue: "big" }],
      })
    ).toBe(true);
  });
  it.each([
    [
      "luật không vật nào khớp (kẹt ở luật đó)",
      {
        ...ok,
        rules: [
          rules[0],
          { id: "r2", dimension: "color", targetValue: "green" },
        ],
      },
    ],
    [
      "luật theo cỡ mà không vật nào có cỡ đó",
      {
        ...ok,
        rules: [rules[0], { id: "r2", dimension: "size", targetValue: "huge" }],
      },
    ],
    ["một luật", { ...ok, rules: [rules[0]] }],
    ["năm luật", { ...ok, rules: [...rules, ...rules, rules[0]] }],
    [
      "id luật trùng",
      {
        ...ok,
        rules: [
          rules[0],
          { ...rules[0], dimension: "shape", targetValue: "star" },
        ],
      },
    ],
    ["id vật trùng", { ...ok, items: [items[0], { ...items[1], id: "i1" }] }],
    [
      "chiều luật lạ",
      {
        ...ok,
        rules: [rules[0], { id: "r2", dimension: "weight", targetValue: "x" }],
      },
    ],
    ["đổi luật sau 0 lần", { ...ok, switchAfterTrials: 0 }],
    ["báo hiệu dưới 500 ms", { ...ok, signalDurationMs: 499 }],
  ])("từ chối: %s", (_name, params) => {
    expect(timing(params)).toBe(false);
  });
});

// --- grid-rule -----------------------------------------------------------------------------

describe("hợp đồng grid-rule/fill", () => {
  const cells = (rows: (string | null)[][]) =>
    rows.flatMap((line, row) =>
      line.map((symbolId, col) => ({ row, col, symbolId }))
    );
  const ok = {
    variant: "fill",
    size: 3,
    symbols: ["a", "b", "c"],
    cells: cells([
      ["a", null, "c"],
      ["b", "c", "a"],
      ["c", "a", "b"],
    ]),
  };
  it("nhận lưới hợp lệ với mặc định", () => {
    const parsed = GridRuleParamsSchema.parse(ok);
    expect(parsed.variant === "fill" && parsed.regions).toBe("row_col");
    expect(parsed.variant === "fill" && parsed.allowRetry).toBe(true);
  });
  it("nhận lưới 4x4 có vùng 2x2 giải được", () => {
    expect(
      grid({
        variant: "fill",
        size: 4,
        regions: "row_col_box",
        symbols: ["a", "b", "c", "d"],
        cells: cells([
          ["a", "b", "c", "d"],
          ["c", "d", "a", "b"],
          ["b", "a", "d", "c"],
          ["d", "c", "b", null],
        ]),
      })
    ).toBe(true);
  });
  it.each([
    ["số hình khác kích thước lưới", { ...ok, symbols: ["a", "b"] }],
    ["hình trùng nhau", { ...ok, symbols: ["a", "a", "b"] }],
    ["thiếu ô", { ...ok, cells: ok.cells.slice(1) }],
    [
      "toạ độ trùng",
      {
        ...ok,
        cells: [
          ...ok.cells.slice(1),
          { row: 0, col: 1, symbolId: null },
          ok.cells[1],
        ].slice(0, 9),
      },
    ],
    [
      "toạ độ ngoài lưới",
      {
        ...ok,
        cells: [...ok.cells.slice(0, 8), { row: 0, col: 3, symbolId: null }],
      },
    ],
    [
      "ô cho sẵn mang hình lạ",
      {
        ...ok,
        cells: [{ row: 0, col: 0, symbolId: "z" }, ...ok.cells.slice(1)],
      },
    ],
    [
      "không có ô trống",
      {
        ...ok,
        cells: cells([
          ["a", "b", "c"],
          ["b", "c", "a"],
          ["c", "a", "b"],
        ]),
      },
    ],
    [
      "ô cho sẵn đã trùng hàng (vô nghiệm)",
      {
        ...ok,
        cells: cells([
          ["a", "a", null],
          ["b", "c", "a"],
          ["c", "a", "b"],
        ]),
      },
    ],
    [
      "chưa trùng nhưng không điền kín được (vô nghiệm)",
      {
        ...ok,
        cells: cells([
          ["a", "b", null],
          [null, null, "c"],
          [null, null, null],
        ]),
      },
    ],
    ["kích thước lạ", { ...ok, size: 5 }],
  ])("từ chối: %s", (_name, params) => {
    expect(grid(params)).toBe(false);
  });
});

describe("hợp đồng grid-rule/symmetry", () => {
  const ok = {
    variant: "symmetry",
    targets: [{ id: "t1", expectedRef: "wing" }],
    options: [
      { id: "o1", assetRef: "wing" },
      { id: "o2", assetRef: "flower" },
    ],
  };
  it("nhận tham số hợp lệ với mặc định", () => {
    const parsed = GridRuleParamsSchema.parse(ok);
    expect(parsed.variant === "symmetry" && parsed.wrongFlashMs).toBe(400);
    expect(parsed.variant === "symmetry" && parsed.allowRetry).toBe(true);
  });
  it("nhận hai vật cùng hình thay nhau", () => {
    expect(
      grid({ ...ok, options: [...ok.options, { id: "o3", assetRef: "wing" }] })
    ).toBe(true);
  });
  it.each([
    [
      "ô đích đòi hình không vật nào có (không thắng được)",
      {
        ...ok,
        targets: [
          { id: "t1", expectedRef: "wing" },
          { id: "t2", expectedRef: "moon" },
        ],
      },
    ],
    ["id ô đích trùng", { ...ok, targets: [ok.targets[0], ok.targets[0]] }],
    [
      "id vật trùng",
      { ...ok, options: [ok.options[0], { id: "o1", assetRef: "x" }] },
    ],
    ["một vật", { ...ok, options: [ok.options[0]] }],
    ["không có ô đích", { ...ok, targets: [] }],
    ["nhịp sai bằng 0", { ...ok, wrongFlashMs: 0 }],
  ])("từ chối: %s", (_name, params) => {
    expect(grid(params)).toBe(false);
  });
});

describe("hợp đồng grid-rule/build", () => {
  const ok = {
    variant: "build",
    model: [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ],
    options: [
      { id: "o1", isCorrect: true },
      { id: "o2", isCorrect: false },
    ],
  };
  it("nhận tham số hợp lệ với mặc định", () => {
    const parsed = GridRuleParamsSchema.parse(ok);
    expect(parsed.variant === "build" && parsed.allowRotate).toBe(false);
    expect(parsed.variant === "build" && parsed.initialRotation).toBe(0);
    expect(parsed.variant === "build" && parsed.allowRetry).toBe(true);
  });
  it.each([
    [
      "không phương án nào đúng (không thắng được)",
      {
        ...ok,
        options: [
          { id: "o1", isCorrect: false },
          { id: "o2", isCorrect: false },
        ],
      },
    ],
    [
      "id phương án trùng",
      { ...ok, options: [ok.options[0], { id: "o1", isCorrect: false }] },
    ],
    ["một phương án", { ...ok, options: [ok.options[0]] }],
    [
      "khối lơ lửng",
      {
        ...ok,
        model: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 2 },
        ],
      },
    ],
    [
      "mô hình rời rạc",
      {
        ...ok,
        model: [
          { x: 0, y: 0, z: 0 },
          { x: 3, y: 3, z: 0 },
        ],
      },
    ],
    ["mô hình rỗng", { ...ok, model: [] }],
    ["góc xoay lạ", { ...ok, initialRotation: 45 }],
  ])("từ chối: %s", (_name, params) => {
    expect(grid(params)).toBe(false);
  });
});

describe("hợp đồng grid-rule/pattern (motif)", () => {
  const ok = { variant: "pattern", rule: "motif", palette: ["a", "b"] };
  it("nhận tham số hợp lệ với mặc định", () => {
    const parsed = GridRuleParamsSchema.parse(ok);
    expect(
      parsed.variant === "pattern" &&
        parsed.rule === "motif" &&
        parsed.trackLength
    ).toBe(8);
    expect(
      parsed.variant === "pattern" &&
        parsed.rule === "motif" &&
        parsed.minRepetitions
    ).toBe(2);
    expect(
      parsed.variant === "pattern" &&
        parsed.rule === "motif" &&
        parsed.strictness
    ).toBe("relaxed");
  });
  it("nhận đường ray vừa đủ 2 * minRepetitions ô", () => {
    expect(grid({ ...ok, trackLength: 6, minRepetitions: 3 })).toBe(true);
    expect(grid({ ...ok, trackLength: 8, minRepetitions: 4 })).toBe(true);
  });
  it.each([
    [
      "đường ray ngắn hơn 2 * minRepetitions (không dựng nổi mô-típ)",
      { ...ok, trackLength: 5, minRepetitions: 3 },
    ],
    ["một loại hạt (không có mô-típ >= 2 loại)", { ...ok, palette: ["a"] }],
    ["id hạt trùng", { ...ok, palette: ["a", "a"] }],
    ["độ chặt lạ", { ...ok, strictness: "medium" }],
    ["lặp lại một lần", { ...ok, minRepetitions: 1 }],
    ["đường ray quá dài", { ...ok, trackLength: 17 }],
  ])("từ chối: %s", (_name, params) => {
    expect(grid(params)).toBe(false);
  });
});

describe("hợp đồng grid-rule/pattern (weave)", () => {
  const ok = {
    variant: "pattern",
    rule: "weave",
    rows: 2,
    cols: 2,
    palette: ["r", "b"],
    cells: ["r", "b", "b", null],
    solution: ["r", "b", "b", "r"],
  };
  it("nhận tham số hợp lệ với mặc định", () => {
    const parsed = GridRuleParamsSchema.parse(ok);
    expect(
      parsed.variant === "pattern" &&
        parsed.rule === "weave" &&
        parsed.allowRetry
    ).toBe(true);
  });
  it("nhận lưới chữ nhật theo chu kỳ (3x4, ba màu)", () => {
    expect(
      grid({
        ...ok,
        rows: 3,
        cols: 4,
        palette: ["r", "y", "b"],
        cells: [
          "r",
          "y",
          "b",
          "r",
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
        ],
        solution: [
          "r",
          "y",
          "b",
          "r",
          "y",
          "b",
          "r",
          "y",
          "b",
          "r",
          "y",
          "b",
        ].map((c, i) => {
          const row = Math.floor(i / 4);
          const col = i % 4;
          return ["r", "y", "b"][(col + row) % 3] ?? c;
        }),
      })
    ).toBe(true);
  });
  it.each([
    [
      "lời giải phá luật hàng (không thắng được)",
      { ...ok, solution: ["r", "b", "b", "b"] },
    ],
    [
      "lời giải không khớp ô cho sẵn",
      { ...ok, solution: ["b", "r", "r", "b"] },
    ],
    ["không có ô trống", { ...ok, cells: ["r", "b", "b", "r"] }],
    ["thiếu ô trong cells", { ...ok, cells: ["r", "b", null] }],
    ["thiếu ô trong solution", { ...ok, solution: ["r", "b", "b"] }],
    ["màu ngoài palette trong cells", { ...ok, cells: ["z", "b", "b", null] }],
    [
      "màu ngoài palette trong solution",
      { ...ok, solution: ["r", "b", "b", "z"] },
    ],
    ["id màu trùng", { ...ok, palette: ["r", "r"] }],
    ["một màu", { ...ok, palette: ["r"] }],
    ["lưới quá lớn", { ...ok, rows: 6 }],
  ])("từ chối: %s", (_name, params) => {
    expect(grid(params)).toBe(false);
  });
});

describe("hợp đồng grid-rule: biến thể lạ", () => {
  it.each([
    ["biến thể không có", { variant: "khong-co" }],
    ["pattern thiếu luật", { variant: "pattern", palette: ["a", "b"] }],
    [
      "pattern luật lạ",
      { variant: "pattern", rule: "khac", palette: ["a", "b"] },
    ],
  ])("từ chối: %s", (_name, params) => {
    expect(grid(params)).toBe(false);
  });
});
