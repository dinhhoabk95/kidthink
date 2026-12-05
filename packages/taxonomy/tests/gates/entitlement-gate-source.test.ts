import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import { findPackageGateTokens } from "./helpers/package-gate-scan";

/**
 * Cổng của change `commerce-entitlements` (task 1.2): mã gate tính năng chỉ hỏi KHÓA entitlement,
 * không so tên gói. Quét nguồn thật; ca âm dùng fixture `.txt` trong `tests/gates/fixtures/`.
 */

const GATE_SOURCES: readonly (readonly string[])[] = [
  ["packages", "shared", "src", "feature-gates.ts"],
  ["packages", "taxonomy", "src", "product-map", "adult-surfaces.ts"],
  ["packages", "taxonomy", "src", "product-map", "progression.ts"],
];

function fixture(name: string): string {
  return readFileSync(
    repoPath(
      "packages",
      "taxonomy",
      "tests",
      "gates",
      "fixtures",
      "entitlement-gate",
      name
    ),
    "utf8"
  );
}

describe("entitlement-gate: gate theo khóa, không theo tên gói (quét nguồn thật)", () => {
  it("mã gate tính năng không chứa mã gói PKG-* hay đọc PACKAGE_CATALOG", () => {
    for (const target of GATE_SOURCES) {
      const source = readFileSync(repoPath(...target), "utf8");
      expect(findPackageGateTokens(target.join("/"), source)).toEqual([]);
    }
  });
});

describe("entitlement-gate: ca âm và ca dương (fixture)", () => {
  it("gate theo tên gói và đọc PACKAGE_CATALOG bị báo", () => {
    const tokens = findPackageGateTokens(
      "violation",
      fixture("package-gate-violation.ts.txt")
    ).map((f) => f.token);
    expect(tokens).toContain("PKG-premium");
    expect(tokens).toContain("PACKAGE_CATALOG");
    expect(tokens).toContain("packageCode");
  });

  it("chỉ hỏi khóa tính năng (mã gói chỉ nằm trong comment) thì không bị báo", () => {
    expect(
      findPackageGateTokens("clean", fixture("key-only-gate.ts.txt"))
    ).toEqual([]);
  });
});
