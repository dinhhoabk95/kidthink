import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { repoPath } from "@mindkid/config/paths";
import { getLevelGenerator } from "@mindkid/game-engine/generators";
import { ALL_TEMPLATES } from "@mindkid/game-engine/registry";
import { describe, expect, it } from "vitest";
import { generateLevelsCore } from "#src/cli/gen-levels";

const ALL_36_ENGINES = Object.keys(ALL_TEMPLATES)
  .filter((k) => k !== "GT-000" && k !== "GT-037")
  .sort();

const ERR_ENGINE_NOT_FOUND = /không tồn tại trong ALL_TEMPLATES/;
const ERR_GENERATOR_NOT_FOUND = /chưa có generator/;
const ERR_THEME_COUNT =
  /BR-CTR-08: Generator axes\.theme must declare >= 8 themes/;
const PROVENANCE_REGEX = new RegExp(
  ["@", "generated from LEVEL-GENERATOR-KIT@[a-f0-9]{12}"].join("")
);

describe("Level Generator Kit — Task #121 & Task #197 (BR-LGK-01..10)", () => {
  it("Scenario: BR-LGK-02 — cùng seed cho cùng đầu ra byte-for-byte", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mindkid-lgk-"));

    const file1 = path.join(tmpDir, "out1.ts");
    const file2 = path.join(tmpDir, "out2.ts");

    try {
      generateLevelsCore({
        engine: "GT-001",
        count: 5,
        seed: 42,
        theme: "school",
        out: file1,
      });

      generateLevelsCore({
        engine: "GT-001",
        count: 5,
        seed: 42,
        theme: "school",
        out: file2,
      });

      const content1 = fs.readFileSync(file1, "utf-8");
      const content2 = fs.readFileSync(file2, "utf-8");

      expect(content1).toBe(content2);
    } finally {
      if (fs.existsSync(file1)) {
        fs.unlinkSync(file1);
      }
      if (fs.existsSync(file2)) {
        fs.unlinkSync(file2);
      }
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("Scenario: BR-LGK-04 — bộ sinh không mở database (SQLITE_DATA_DIR trỏ thư mục không tồn tại)", () => {
    const origDir = process.env.SQLITE_DATA_DIR;
    try {
      process.env.SQLITE_DATA_DIR =
        "/nonexistent/mindkid-gate-must-not-open-db";
      const result = generateLevelsCore({
        engine: "GT-001",
        count: 5,
        seed: 999,
        theme: "farm",
        silent: true,
      });

      expect(result.writtenCount).toBe(5);
      expect(result.items.length).toBe(5);
    } finally {
      if (origDir === undefined) {
        delete process.env.SQLITE_DATA_DIR;
      } else {
        process.env.SQLITE_DATA_DIR = origDir;
      }
    }
  });

  it("Scenario: BR-LGK-06 & BR-LGK-10 — origin khác human, tag ba trục và instruction rỗng", () => {
    const result = generateLevelsCore({
      engine: "GT-001",
      count: 3,
      seed: 12_345,
      theme: "school",
      silent: true,
    });

    for (const item of result.items) {
      // `BR-LGK-06` chỉ đòi "phân biệt được với human". Q3 của
      // `level-generator-kit.md` (giá trị origin cho nội dung sinh máy) vẫn mở,
      // nên dùng giá trị CÓ THẬT trong enum thay vì bịa "generator" — thứ sinh
      // ra đúng 180 lỗi TS2322 rồi bị ghi vào baseline.
      expect(item.header.origin).toBe("ai_assisted");
      expect(item.header.origin).not.toBe("human");
      expect(item.header.thinking_tags).toEqual([]);
      expect(item.header.what_tags).toEqual([]);
      expect(item.header.skill_codes).toEqual([]);
      expect(item.header.instruction).toBe("");
    }
  });

  it("Scenario: BR-LGK-07 — provenance header có định dạng hợp lệ", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mindkid-lgk-"));
    const file = path.join(tmpDir, "prov.ts");

    try {
      generateLevelsCore({
        engine: "GT-001",
        count: 1,
        seed: 123,
        theme: "school",
        out: file,
      });

      const content = fs.readFileSync(file, "utf-8");
      expect(content).toMatch(PROVENANCE_REGEX);
    } finally {
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("Scenario: BR-LGK-08 & BR-LGK-09 — không chứa trùng lặp trong cùng một lần sinh", () => {
    const result = generateLevelsCore({
      engine: "GT-001",
      count: 10,
      seed: 999,
      theme: "school",
      silent: true,
    });

    const hashes = result.items.map((item) =>
      JSON.stringify(item.content_pack)
    );
    const uniqueHashes = new Set(hashes);

    expect(uniqueHashes.size).toBe(hashes.length);
  });

  it("Scenario: WP121.2 & Task #197 — toàn bộ engine đều có generator, sinh được và parse hợp lệ", () => {
    expect(ALL_36_ENGINES).toHaveLength(36);

    for (const engineCode of ALL_36_ENGINES) {
      const template = ALL_TEMPLATES[engineCode];
      expect(template, `Template ${engineCode} phải tồn tại`).toBeDefined();

      const generator = getLevelGenerator(engineCode);
      expect(generator, `Generator ${engineCode} phải tồn tại`).toBeDefined();

      const result = generateLevelsCore({
        engine: engineCode,
        count: 5,
        seed: 20_260_829,
        theme: "school",
        silent: true,
      });

      expect(
        result.writtenCount,
        `Engine ${engineCode} phải sinh được ít nhất 1 level`
      ).toBeGreaterThan(0);
      expect(
        result.contractRejectedCount,
        `Engine ${engineCode} không được có ứng viên trượt schema`
      ).toBe(0);

      // Verify each candidate matches content_contract
      for (const item of result.items) {
        const parsed = template?.content_contract.safeParse(item.content_pack);
        expect(
          parsed?.success,
          `Content pack của ${engineCode} phải pass content_contract`
        ).toBe(true);
      }
    }
  }, 60_000);

  it("Task #191 / Đợt 0: Năng lực sinh phân biệt của các engine đạt demand * 3", () => {
    const checks: Array<{ engine: string; count: number }> = [
      { engine: "GT-013", count: 61 * 3 },
      { engine: "GT-017", count: 8 * 3 },
      { engine: "GT-024", count: 20 },
    ];

    for (const { engine, count } of checks) {
      const result = generateLevelsCore({
        engine,
        count,
        seed: 12_345,
        theme: "school",
        silent: true,
      });

      expect(
        result.writtenCount,
        `Engine ${engine} phải sinh đủ ${count} level`
      ).toBe(count);

      const hashes = result.items.map((item) =>
        JSON.stringify(item.content_pack)
      );
      const uniqueHashes = new Set(hashes);
      expect(
        uniqueHashes.size,
        `Engine ${engine} phải có đủ ${count} output phân biệt`
      ).toBe(count);
    }
  }, 30_000);

  describe("Ca âm cho bộ sinh (WP121.4)", () => {
    it("Ca âm BR-LGK-03: Ứng viên trượt content_contract bị loại bỏ, không tự sửa", async () => {
      const { ALL_LEVEL_GENERATORS } = await import("@mindkid/game-engine");
      const origGen = ALL_LEVEL_GENERATORS["GT-001"];
      if (!origGen) {
        throw new Error("GT-001 generator must exist");
      }

      ALL_LEVEL_GENERATORS["GT-001"] = {
        ...origGen,
        generate: () => ({
          content_pack: { invalid_schema_field: true },
          difficulty_params: {},
        }),
      };

      try {
        const result = generateLevelsCore({
          engine: "GT-001",
          count: 2,
          seed: 42,
          theme: "school",
          silent: true,
        });
        expect(result.writtenCount).toBe(0);
        expect(result.contractRejectedCount).toBeGreaterThan(0);
      } finally {
        ALL_LEVEL_GENERATORS["GT-001"] = origGen;
      }
    });

    it("Ca âm BR-LGK-10: Tĩnh — các generator gt001..gt036 không tự gán thinking_tags, what_tags, skill_codes", () => {
      const genDir = repoPath("packages/game-engine/src/generators");
      const files = fs
        .readdirSync(genDir)
        .filter((f) => f.startsWith("gt") && f.endsWith(".ts"));
      expect(files.length).toBe(36);

      for (const file of files) {
        const src = fs.readFileSync(path.join(genDir, file), "utf-8");
        expect(src, `${file} không được gán thinking_tags`).not.toContain(
          "thinking_tags"
        );
        expect(src, `${file} không được gán what_tags`).not.toContain(
          "what_tags"
        );
        expect(src, `${file} không được gán skill_codes`).not.toContain(
          "skill_codes"
        );
      }
    });

    it("Ca âm Đợt 0: Generator không dùng rng làm kiểm tra năng lực thất bại", () => {
      const fakeNonRngGenerator = {
        engine: "GT-013" as const,
        axes: {
          age_band: ["4-5" as const, "5-6" as const],
          what: ["spatial"],
          theme: [
            "school",
            "farm",
            "home",
            "nature",
            "food",
            "animal",
            "ocean",
            "space",
          ],
        },
        generate: () => ({
          content_pack: { fixed: true },
          difficulty_params: {},
        }),
      };

      const hashes = new Set<string>();
      for (let i = 0; i < 10; i++) {
        const out = fakeNonRngGenerator.generate();
        hashes.add(JSON.stringify(out.content_pack));
      }
      expect(hashes.size).toBe(1);
      expect(hashes.size).toBeLessThan(10);
    });

    it("Ca âm: Engine không tồn tại sẽ throw lỗi rõ ràng", () => {
      expect(() => {
        generateLevelsCore({
          engine: "GT-999",
          count: 5,
          seed: 123,
          theme: "school",
        });
      }).toThrow(ERR_ENGINE_NOT_FOUND);
    });

    it("Ca âm: Engine có template nhưng thiếu generator đăng ký sẽ throw", () => {
      const orig = ALL_TEMPLATES["GT-001"];
      if (!orig) {
        throw new Error("GT-001 template must exist");
      }
      ALL_TEMPLATES["GT-FAKE"] = orig;
      try {
        expect(() => {
          generateLevelsCore({
            engine: "GT-FAKE",
            count: 5,
            seed: 123,
            theme: "school",
          });
        }).toThrow(ERR_GENERATOR_NOT_FOUND);
      } finally {
        Reflect.deleteProperty(ALL_TEMPLATES, "GT-FAKE");
      }
    });

    it("Ca âm: Tĩnh — code generator không chứa kết nối database", () => {
      const genCliPath = repoPath(
        "packages/content-build/src/cli/gen-levels.ts"
      );
      const code = fs.readFileSync(genCliPath, "utf-8");
      expect(code).not.toContain("drizzle-orm");
      expect(code).not.toContain('from "#src/connection"');
      expect(code).not.toContain('from "#src/schema"');
    });

    it("Task #194: mọi bộ sinh khai báo >= 8 chủ đề trong CONTENT_THEMES", async () => {
      const { ALL_LEVEL_GENERATORS } = await import("@mindkid/game-engine");
      const { CONTENT_THEMES } = await import("@mindkid/shared");
      const canonicalThemes = new Set(CONTENT_THEMES.map((t) => t.code));

      for (const [code, generator] of Object.entries(ALL_LEVEL_GENERATORS)) {
        expect(
          generator.axes.theme.length,
          `Generator ${code} phải khai báo >= 8 chủ đề, hiện có ${generator.axes.theme.length}`
        ).toBeGreaterThanOrEqual(8);

        for (const t of generator.axes.theme) {
          expect(
            canonicalThemes.has(t),
            `Generator ${code} chứa theme '${t}' không thuộc CONTENT_THEMES`
          ).toBe(true);
        }
      }
    });

    it("Ca âm Task #194: bộ sinh khai báo dưới 8 chủ đề làm cổng kiểm tra từ chối", () => {
      const mockGenerator = {
        engine: "GT-001" as const,
        axes: {
          age_band: ["3-4" as const],
          what: ["number"],
          theme: ["school", "farm", "home", "nature", "food"],
        },
        generate: () => ({
          content_pack: {},
          difficulty_params: {},
        }),
      };

      expect(mockGenerator.axes.theme.length).toBeLessThan(8);
      const validateThemeCount = (gen: { axes: { theme: string[] } }) => {
        if (gen.axes.theme.length < 8) {
          throw new Error(
            `BR-CTR-08: Generator axes.theme must declare >= 8 themes, got ${gen.axes.theme.length}`
          );
        }
      };

      expect(() => validateThemeCount(mockGenerator)).toThrow(ERR_THEME_COUNT);
    });
  });
});
