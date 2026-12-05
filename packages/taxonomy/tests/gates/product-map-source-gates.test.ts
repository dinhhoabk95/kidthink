import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import {
  findCurrencyTokens,
  findRoleTokens,
  type SourceFinding,
  stripNonCode,
} from "#src/index";

/**
 * Hai cổng quét nguồn của change `product-map`:
 * - phần thưởng sưu tập không tiền tệ, số dư, giá (spec `progression`, task 2.4);
 * - bề mặt người lớn không role/persona, gate bằng khóa tính năng (`BR-ACT-05`, task 3.4).
 * Quét nguồn thật; ca âm dùng fixture `.txt` trong `tests/gates/fixtures/`.
 */

function read(...segments: string[]): string {
  return readFileSync(repoPath(...segments), "utf8");
}

function fixture(group: string, name: string): string {
  return read(
    "packages",
    "taxonomy",
    "tests",
    "gates",
    "fixtures",
    group,
    name
  );
}

/** Cắt khối `export const <name> = sqliteTable(` đến khai báo export kế tiếp. */
function sliceTable(source: string, name: string): string {
  const start = source.indexOf(`export const ${name} = sqliteTable(`);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = source.indexOf("\nexport const ", start + 1);
  return source.slice(start, next < 0 ? source.length : next);
}

function tokens(findings: readonly SourceFinding[]): string[] {
  return findings.map((f) => f.token);
}

describe("reward-gate: phần thưởng không tiền tệ (quét nguồn thật)", () => {
  const codeTargets: readonly (readonly string[])[] = [
    ["packages", "shared", "src", "constants", "mascot-gear.ts"],
    ["packages", "shared", "src", "kid-world.ts"],
    ["packages", "taxonomy", "src", "product-map", "progression.ts"],
  ];
  const schemaTargets: readonly (readonly string[])[] = [
    ["packages", "db", "src", "schema", "child-stickers.ts"],
    ["packages", "db", "src", "schema", "kid-world.ts"],
  ];

  it("mã phần thưởng (sticker, mascot, progression) không có số dư, giá, cửa hàng", () => {
    for (const target of codeTargets) {
      expect(
        findCurrencyTokens(target.join("/"), read(...target), {
          includeStrings: false,
        })
      ).toEqual([]);
    }
  });

  it("bảng DB của sticker và mascot không có cột tiền tệ (kể cả tên cột trong chuỗi)", () => {
    for (const target of schemaTargets) {
      expect(
        findCurrencyTokens(target.join("/"), read(...target), {
          includeStrings: true,
        })
      ).toEqual([]);
    }
  });
});

describe("reward-gate: ca âm và ca dương (fixture)", () => {
  it("phần thưởng có giá, số dư, cửa hàng bị báo", () => {
    const found = tokens(
      findCurrencyTokens(
        "currency-reward",
        fixture("reward-gate", "currency-reward.ts.txt"),
        { includeStrings: false }
      )
    );
    expect(found).toContain("sticker_price");
    expect(found).toContain("coinBalance");
    expect(found).toContain("shopItems");
  });

  it("lời văn trong comment và nhãn chuỗi không làm đỏ cổng", () => {
    expect(
      findCurrencyTokens(
        "clean-reward",
        fixture("reward-gate", "clean-reward.ts.txt"),
        { includeStrings: false }
      )
    ).toEqual([]);
  });
});

describe("role-gate: không role/persona (quét nguồn thật)", () => {
  it("bề mặt người lớn, progression, zone không có nhánh theo nghề hay cột role", () => {
    for (const file of ["adult-surfaces.ts", "progression.ts", "zones.ts"]) {
      const target = ["packages", "taxonomy", "src", "product-map", file];
      expect(
        findRoleTokens(target.join("/"), read(...target), {
          includeStrings: false,
        })
      ).toEqual([]);
    }
  });

  it("bảng `users` không có cột role/persona (BR-ACT-05)", () => {
    const source = read("packages", "db", "src", "schema", "identity.ts");
    expect(
      findRoleTokens("users", sliceTable(source, "users"), {
        includeStrings: true,
      })
    ).toEqual([]);
  });

  it("bề mặt hiện theo `has(khóa)`: nguồn adult-surfaces dùng khóa classroom_tools", () => {
    const source = read(
      "packages",
      "taxonomy",
      "src",
      "product-map",
      "adult-surfaces.ts"
    );
    expect(source).toContain('"classroom_tools"');
    expect(source).toContain('"create_custom_activity"');
  });
});

describe("role-gate: ca âm và ca dương (fixture)", () => {
  it("nhánh isTeacher và thuộc tính role bị báo", () => {
    const found = tokens(
      findRoleTokens(
        "role-branch",
        fixture("role-gate", "role-branch.ts.txt"),
        {
          includeStrings: false,
        }
      )
    );
    expect(found).toContain("role");
    expect(found).toContain("isTeacher");
  });

  it("cột role trong bảng users (tên cột nằm trong chuỗi) bị báo", () => {
    const found = tokens(
      findRoleTokens(
        "role-column",
        fixture("role-gate", "role-column.ts.txt"),
        {
          includeStrings: true,
        }
      )
    );
    expect(found.filter((t) => t === "role").length).toBeGreaterThan(0);
  });

  it("chỉ gate bằng khóa tính năng thì không bị báo", () => {
    expect(
      findRoleTokens(
        "entitlement-only",
        fixture("role-gate", "entitlement-only.ts.txt"),
        { includeStrings: false }
      )
    ).toEqual([]);
  });
});

describe("stripNonCode", () => {
  it("giữ số dòng và bỏ comment, chuỗi", () => {
    const out = stripNonCode('a // role\nb "price"\n/* gem\n*/ c', {
      includeStrings: false,
    });
    expect(out.split("\n")).toHaveLength(4);
    expect(out).not.toContain("role");
    expect(out).not.toContain("price");
    expect(out).not.toContain("gem");
  });
});
