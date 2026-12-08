import { describe, expect, it } from "vitest";
import {
  type CellPoint,
  matchStrokeCheckpoints,
  pathLength,
} from "~/utils/stroke-trace";

const DOWN: readonly CellPoint[] = [
  { x: 1, y: 0.5 },
  { x: 1, y: 1.5 },
  { x: 1, y: 2.5 },
];

describe("matchStrokeCheckpoints", () => {
  it("đạt khi đi qua mọi mốc đúng thứ tự, kể cả khi sự kiện thưa", () => {
    const path: CellPoint[] = [
      { x: 1.1, y: 0.6 },
      { x: 0.95, y: 2.4 },
    ];
    expect(matchStrokeCheckpoints(path, DOWN)).toEqual({
      reached: 3,
      completed: true,
    });
  });

  it("không đạt khi tô ngược chiều", () => {
    const path: CellPoint[] = [
      { x: 1, y: 2.5 },
      { x: 1, y: 0.5 },
    ];
    const result = matchStrokeCheckpoints(path, DOWN);
    expect(result.completed).toBe(false);
  });

  it("không đạt khi lệch xa khỏi đường mẫu", () => {
    const path: CellPoint[] = [
      { x: 3, y: 0.5 },
      { x: 3, y: 2.5 },
    ];
    expect(matchStrokeCheckpoints(path, DOWN).reached).toBe(0);
  });

  it("pathLength cộng độ dài các đoạn", () => {
    expect(
      pathLength([
        { x: 0, y: 0 },
        { x: 3, y: 4 },
      ])
    ).toBe(5);
  });
});
