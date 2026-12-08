import { describe, expect, it } from "vitest";
import { clientToViewBox } from "~/utils/svg-pointer";

describe("clientToViewBox", () => {
  it("dùng nghịch đảo getScreenCTM (offset + scale khác viewBox)", () => {
    // Màn hình = viewBox * 2 + (100, 50)  =>  viewBox = (client - offset) / 2
    const svg = {
      getScreenCTM: () => ({
        inverse: () => ({ a: 0.5, b: 0, c: 0, d: 0.5, e: -50, f: -25 }),
      }),
    };
    expect(clientToViewBox(svg, 300, 150)).toEqual({ x: 100, y: 50 });
  });

  it("rơi về coi client là toạ độ viewBox khi CTM null hoặc không có", () => {
    expect(clientToViewBox({ getScreenCTM: () => null }, 12, 34)).toEqual({
      x: 12,
      y: 34,
    });
    expect(clientToViewBox({}, 5, 6)).toEqual({ x: 5, y: 6 });
    expect(clientToViewBox(null, 7, 8)).toEqual({ x: 7, y: 8 });
  });
});
