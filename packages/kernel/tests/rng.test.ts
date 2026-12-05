import { describe, expect, it } from "vitest";
import {
  createRng,
  deriveDerangement,
  deriveStream,
  shuffle,
} from "#src/index";

function draw(count: number, next: () => number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    out.push(next());
  }
  return out;
}

describe("kernel RNG", () => {
  it("cùng seed cho cùng dãy số", () => {
    const a = createRng(42);
    const b = createRng(42);
    expect(draw(20, () => a.next())).toEqual(draw(20, () => b.next()));
  });

  it("snapshot rồi restore phát lại đúng dãy số tiếp theo", () => {
    const rng = createRng(2026);
    draw(7, () => rng.next());
    const state = rng.snapshot();
    const expected = draw(30, () => rng.next());

    draw(11, () => rng.next());
    rng.restore(state);
    expect(draw(30, () => rng.next())).toEqual(expected);
  });

  it("restore sang instance khác phát lại đúng dãy, kể cả nextInt và shuffle", () => {
    const source = createRng(99);
    draw(5, () => source.next());
    const state = source.snapshot();
    const items = ["a", "b", "c", "d", "e", "f"];
    const expectedInts = draw(10, () => source.nextInt(100));
    const expectedShuffle = shuffle(items, source);

    const clone = createRng(1);
    clone.restore(state);
    expect(draw(10, () => clone.nextInt(100))).toEqual(expectedInts);
    expect(shuffle(items, clone)).toEqual(expectedShuffle);
  });

  it("snapshot không làm dịch dãy", () => {
    const a = createRng(7);
    const b = createRng(7);
    a.snapshot();
    expect(a.next()).toBe(b.next());
  });

  it("luồng đặt tên tùy ý: tất định theo tên, tách biệt giữa các tên", () => {
    const seed = 123;
    const x1 = draw(5, deriveStream(seed, "my-custom-stream").next);
    const rngX = deriveStream(seed, "my-custom-stream");
    const rngY = deriveStream(seed, "another-stream");
    const x = draw(5, () => rngX.next());
    expect(x1).toHaveLength(5);
    expect(x).toEqual(x1);
    expect(draw(5, () => rngY.next())).not.toEqual(x);
  });

  it("snapshot/restore hoạt động trên luồng dẫn xuất", () => {
    const stream = deriveStream(5, "feedback");
    stream.next();
    const state = stream.snapshot();
    const expected = draw(8, () => stream.next());
    stream.restore(state);
    expect(draw(8, () => stream.next())).toEqual(expected);
  });

  it("deriveDerangement không để phần tử nào ở vị trí cũ", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = deriveDerangement(input, createRng(3));
    out.forEach((v, i) => {
      expect(v).not.toBe(input[i]);
    });
  });
});
