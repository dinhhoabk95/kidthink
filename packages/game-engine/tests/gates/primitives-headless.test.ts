import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  findHeadlessViolations,
  listSourceFiles,
} from "./primitives-headless.js";

const PRIMITIVES_SRC = path.resolve(
  import.meta.dirname,
  "../../src/primitives"
);

/** Primitive là logic headless: không đồng hồ, không RNG ẩn, không DOM/Canvas. */
describe("primitives-headless — primitive chạy được trong Node/Worker", () => {
  it("nguồn src/primitives không đọc đồng hồ, Math.random, window/document/Canvas", () => {
    const files = listSourceFiles(PRIMITIVES_SRC);
    expect(files.length).toBeGreaterThan(5);
    const violations = files.flatMap((file) =>
      findHeadlessViolations(file, fs.readFileSync(file, "utf8"))
    );
    expect(violations).toEqual([]);
  });

  it("ca âm: fixture đọc Date.now, Math.random, window bị báo", () => {
    const fixture = path.join(
      import.meta.dirname,
      "fixtures/primitives-headless/violation.ts"
    );
    const tokens = findHeadlessViolations(
      fixture,
      fs.readFileSync(fixture, "utf8")
    ).map((v) => v.token);
    expect(tokens).toEqual(["Date.now", "Math.random", "window"]);
  });

  it("chú thích nhắc tên API không bị tính là vi phạm", () => {
    expect(
      findHeadlessViolations(
        "x.ts",
        "// không dùng Date.now\n/* window */\nexport const a = 1;"
      )
    ).toEqual([]);
  });
});
