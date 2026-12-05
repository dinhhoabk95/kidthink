import fs from "node:fs";
import path from "node:path";
import { AGE_PROFILES } from "@mindkid/shared/age-bands";
import { describe, expect, it } from "vitest";
import {
  findVariant,
  listVariants,
  maxChoicesFor,
  PRIMITIVE_CATALOG,
  validateActivityVariant,
} from "#src/primitives/catalog";
import {
  LEGACY_TEMPLATE_MAP,
  legacyInputModesOf,
  legacyModesOf,
  legacyTemplatesOf,
} from "#src/primitives/legacy-map";
import { PRIMITIVE_IDS, REQUIRED_VARIANTS } from "#src/primitives/types";

const TEMPLATE_DIR_NAME = /^GT-\d{3}$/;
const TEMPLATES_DIR = path.resolve(import.meta.dirname, "../../src/templates");

describe("primitive-catalog — danh mục chín primitive", () => {
  it("có đúng chín primitive theo spec", () => {
    expect([...PRIMITIVE_IDS].sort()).toEqual(
      [
        "dial",
        "grid-rule",
        "intro",
        "pair",
        "place",
        "select",
        "sequence",
        "stroke",
        "timing",
      ].sort()
    );
    expect(Object.keys(PRIMITIVE_CATALOG).sort()).toEqual(
      [...PRIMITIVE_IDS].sort()
    );
  });

  it("mỗi primitive liệt kê đủ biến thể bắt buộc (không thiếu, không thừa)", () => {
    for (const id of PRIMITIVE_IDS) {
      expect(listVariants(id).slice().sort()).toEqual(
        [...REQUIRED_VARIANTS[id]].sort()
      );
    }
  });

  it("mỗi biến thể khai đủ bốn hồ sơ tuổi, minProfile là hồ sơ thấp nhất có trần > 0", () => {
    for (const id of PRIMITIVE_IDS) {
      for (const v of PRIMITIVE_CATALOG[id].variants) {
        for (const profile of AGE_PROFILES) {
          expect(Number.isInteger(v.maxChoices[profile])).toBe(true);
          expect(v.maxChoices[profile]).toBeGreaterThanOrEqual(0);
        }
        expect(v.maxChoices[v.minProfile]).toBeGreaterThan(0);
        const lower = AGE_PROFILES.slice(0, AGE_PROFILES.indexOf(v.minProfile));
        for (const profile of lower) {
          expect(v.maxChoices[profile]).toBe(0);
        }
      }
    }
  });

  it("biến thể select đơn hỗ trợ toddler và không quá ba lựa chọn", () => {
    expect(findVariant("select", "single")?.minProfile).toBe("toddler");
    expect(maxChoicesFor("select", "single", "toddler")).toBeGreaterThan(0);
    expect(maxChoicesFor("select", "single", "toddler")).toBeLessThanOrEqual(3);
  });

  it("biến thể không hợp lệ bị cổng nội dung báo lỗi", () => {
    expect(validateActivityVariant("select", "single")).toBeNull();
    expect(validateActivityVariant("select", "khong-co")?.code).toBe(
      "unknown_variant"
    );
    expect(validateActivityVariant("place", "single")?.code).toBe(
      "unknown_variant"
    );
    expect(validateActivityVariant("nope", "single")?.code).toBe(
      "unknown_primitive"
    );
  });
});

describe("primitive-catalog — bảng strangler 38 template", () => {
  const onDisk = fs
    .readdirSync(TEMPLATES_DIR)
    .filter((name) => TEMPLATE_DIR_NAME.test(name))
    .sort();

  it("phủ đúng tập template trên đĩa (GT-000..GT-037)", () => {
    expect(onDisk).toHaveLength(38);
    expect(Object.keys(LEGACY_TEMPLATE_MAP).sort()).toEqual(onDisk);
  });

  it("mọi ánh xạ trỏ tới biến thể có trong catalog", () => {
    for (const [code, mapping] of Object.entries(LEGACY_TEMPLATE_MAP)) {
      expect(
        validateActivityVariant(mapping.primitive, mapping.variant),
        code
      ).toBeNull();
      for (const [mode, modeMapping] of Object.entries(
        mapping.byResponseMode ?? {}
      )) {
        expect(
          validateActivityVariant(modeMapping.primitive, modeMapping.variant),
          `${code}/${mode}`
        ).toBeNull();
      }
    }
  });

  it("template tách chế độ chỉ có test khi MỌI chế độ có test và biến thể đã implemented", () => {
    for (const [code, mapping] of Object.entries(LEGACY_TEMPLATE_MAP)) {
      const modes = Object.values(mapping.byResponseMode ?? {});
      if (modes.length === 0) {
        continue;
      }
      expect(mapping.hasEquivalentTest, code).toBe(
        modes.every((m) => m.hasEquivalentTest)
      );
      for (const m of modes) {
        if (m.hasEquivalentTest) {
          expect(findVariant(m.primitive, m.variant)?.status, code).toBe(
            "implemented"
          );
        }
      }
    }
    expect(legacyModesOf("sequence")).toEqual([
      { code: "GT-018", mode: "sequence" },
    ]);
  });

  it("template đánh dấu có test tương đương chỉ trỏ tới biến thể đã implemented", () => {
    for (const [code, mapping] of Object.entries(LEGACY_TEMPLATE_MAP)) {
      if (mapping.hasEquivalentTest) {
        expect(
          findVariant(mapping.primitive, mapping.variant)?.status,
          code
        ).toBe("implemented");
      }
    }
  });

  it("lát cắt 6.1: place + select phủ số template đã ghi", () => {
    const slice = [
      ...legacyTemplatesOf("place"),
      ...legacyTemplatesOf("select"),
    ];
    // 17 khi GT-037 còn ở `grid-rule`; nay GT-037 về `select/scene` (tham số `hunt`) nên là 18.
    expect(slice.length).toBe(18);
    expect(slice).toContain("GT-037");
  });

  it("danh sách template có test tương đương khớp đúng các test đã viết (không nói quá)", () => {
    const withTest = Object.entries(LEGACY_TEMPLATE_MAP)
      .filter(([, mapping]) => mapping.hasEquivalentTest)
      .map(([code]) => code)
      .sort();
    expect(withTest).toEqual([
      "GT-000",
      "GT-001",
      "GT-002",
      "GT-003",
      "GT-004",
      "GT-005",
      "GT-006",
      "GT-007",
      "GT-008",
      "GT-009",
      "GT-010",
      "GT-011",
      "GT-012",
      "GT-013",
      "GT-014",
      "GT-015",
      "GT-016",
      "GT-017",
      "GT-018",
      "GT-019",
      "GT-020",
      "GT-021",
      "GT-022",
      "GT-023",
      "GT-024",
      "GT-025",
      "GT-026",
      "GT-027",
      "GT-028",
      "GT-029",
      "GT-030",
      "GT-031",
      "GT-032",
      "GT-033",
      "GT-034",
      "GT-035",
      "GT-036",
      "GT-037",
    ]);
  });

  it("template place/select còn thiếu test tương đương (6.1 chưa xong)", () => {
    const missing = [
      ...legacyTemplatesOf("place"),
      ...legacyTemplatesOf("select"),
    ]
      .filter((code) => !LEGACY_TEMPLATE_MAP[code]?.hasEquivalentTest)
      .sort();
    // GT-007 đã có test tương đương (bond + candy-split); GT-037 đã ra khỏi place/select.
    expect(missing).toEqual([]);
  });

  it("biến thể sequence/pair đã có mã chính là biến thể có test tương đương", () => {
    const implemented = (["sequence", "pair"] as const).flatMap((id) =>
      listVariants(id)
        .filter((name) => findVariant(id, name)?.status === "implemented")
        .map((name) => `${id}/${name}`)
    );
    // Lát 4: `sequence` đủ năm biến thể (maze, command, rhythm, count có mã).
    expect(implemented.sort()).toEqual([
      "pair/flip-cards",
      "pair/match",
      "sequence/command",
      "sequence/count",
      "sequence/maze",
      "sequence/order",
      "sequence/rhythm",
    ]);
  });

  it("GT-037 đã chuyển sang grid-rule và chưa có test (biến thể chưa có mã)", () => {
    // Tên test giữ nguyên để so baseline; nội dung đã đổi: GT-037 là luật tìm-hết-đích (không phải
    // luật lưới) nên về `select/scene` (tham số `hunt`) và CÓ test tương đương
    // (`legacy-parity-hunt.test.ts`).
    const mapping = LEGACY_TEMPLATE_MAP["GT-037"];
    expect(mapping?.primitive).toBe("select");
    expect(mapping?.variant).toBe("scene");
    expect(mapping?.hasEquivalentTest).toBe(true);
    expect(findVariant("select", mapping?.variant ?? "")?.status).toBe(
      "implemented"
    );
  });

  it("place và select: mọi biến thể bắt buộc đã implemented", () => {
    for (const id of ["place", "select"] as const) {
      for (const name of listVariants(id)) {
        expect(findVariant(id, name)?.status, `${id}/${name}`).toBe(
          "implemented"
        );
      }
    }
  });

  it("chưa template nào bị gỡ: mọi GT-* còn trong session-loader", () => {
    const loader = fs.readFileSync(
      path.resolve(
        import.meta.dirname,
        "../../src/generated/session-loader.ts"
      ),
      "utf8"
    );
    for (const code of onDisk) {
      expect(loader.includes(`case "${code}"`), code).toBe(true);
    }
  });
});

describe("primitive-catalog — 6.2 lát 2 (grid-rule, timing)", () => {
  it("grid-rule và timing: mọi biến thể bắt buộc đã implemented", () => {
    for (const id of ["grid-rule", "timing"] as const) {
      for (const name of listVariants(id)) {
        expect(findVariant(id, name)?.status, `${id}/${name}`).toBe(
          "implemented"
        );
      }
    }
  });

  it("lát grid-rule/timing: template có test tương đương đúng như đã viết, GT-037 thì không", () => {
    const slice = (["grid-rule", "timing"] as const).flatMap((id) =>
      legacyTemplatesOf(id)
    );
    // GT-037 đã rời `grid-rule` (tìm-hết-đích là `select/scene`), nên lát này không còn thiếu gì.
    expect(slice.sort()).toEqual([
      "GT-012",
      "GT-015",
      "GT-017",
      "GT-021",
      "GT-026",
      "GT-027",
      "GT-033",
      "GT-036",
    ]);
    const missing = slice
      .filter((code) => !LEGACY_TEMPLATE_MAP[code]?.hasEquivalentTest)
      .sort();
    expect(missing).toEqual([]);
  });

  it("biến thể đã có mã của 6.2 chỉ gồm những biến thể có test tương đương", () => {
    const implemented = (["grid-rule", "timing"] as const).flatMap((id) =>
      listVariants(id)
        .filter((name) => findVariant(id, name)?.status === "implemented")
        .map((name) => `${id}/${name}`)
    );
    expect(implemented.sort()).toEqual([
      "grid-rule/build",
      "grid-rule/fill",
      "grid-rule/pattern",
      "grid-rule/symmetry",
      "timing/flash-recall",
      "timing/go-no-go",
      "timing/rule-switch",
    ]);
  });
});

describe("primitive-catalog — 6.2 lát 3 (dial, stroke, intro)", () => {
  it("biến thể đã có mã của lát 3, dial/rotate còn declared", () => {
    const implemented = (["dial", "stroke", "intro"] as const).flatMap((id) =>
      listVariants(id)
        .filter((name) => findVariant(id, name)?.status === "implemented")
        .map((name) => `${id}/${name}`)
    );
    // Lát 4: `dial/rotate` đã có mã (giả định, không có template để so).
    expect(implemented.sort()).toEqual([
      "dial/clock-hand",
      "dial/pour",
      "dial/rotate",
      "dial/scale",
      "intro/concept",
      "intro/storybook",
      "stroke/maze-stroke",
      "stroke/trace",
    ]);
    expect(findVariant("dial", "rotate")?.status).toBe("implemented");
  });

  it("template của lát 3: chỉ GT-000 thiếu test tương đương (có lý do trong legacy-map)", () => {
    const slice = (["dial", "stroke", "intro"] as const).flatMap((id) =>
      legacyTemplatesOf(id)
    );
    expect(slice.sort()).toEqual([
      "GT-000",
      "GT-013",
      "GT-014",
      "GT-016",
      "GT-024",
      "GT-032",
    ]);
    const missing = slice
      .filter((code) => !LEGACY_TEMPLATE_MAP[code]?.hasEquivalentTest)
      .sort();
    // GT-000 đã có test tương đương giọng đọc + phân đoạn (legacy-parity-intro-voice.test.ts).
    expect(missing).toEqual([]);
  });

  it("GT-013 đã chuyển từ sequence/maze sang stroke/maze-stroke; sequence/maze còn declared", () => {
    expect(LEGACY_TEMPLATE_MAP["GT-013"]?.primitive).toBe("stroke");
    expect(legacyTemplatesOf("sequence")).not.toContain("GT-013");
    // Lát 4 tách GT-013 theo `input_mode`: `arrows` -> `sequence/maze` nên biến thể đã có mã.
    expect(findVariant("sequence", "maze")?.status).toBe("implemented");
  });
});

describe("primitive-catalog — 6.2 lát 4 (nốt biến thể còn thiếu)", () => {
  it("mọi biến thể bắt buộc của chín primitive đều đã implemented", () => {
    for (const id of PRIMITIVE_IDS) {
      for (const name of REQUIRED_VARIANTS[id]) {
        expect(findVariant(id, name)?.status, `${id}/${name}`).toBe(
          "implemented"
        );
      }
    }
  });

  it("GT-013 tách theo input_mode: draw -> stroke/maze-stroke, arrows -> sequence/maze, cả hai có test", () => {
    const mapping = LEGACY_TEMPLATE_MAP["GT-013"];
    expect(mapping?.byInputMode).toEqual({
      draw: {
        primitive: "stroke",
        variant: "maze-stroke",
        hasEquivalentTest: true,
      },
      arrows: {
        primitive: "sequence",
        variant: "maze",
        hasEquivalentTest: true,
      },
    });
    expect(legacyInputModesOf("sequence")).toEqual([
      { code: "GT-013", mode: "arrows" },
    ]);
    expect(legacyInputModesOf("stroke")).toEqual([
      { code: "GT-013", mode: "draw" },
    ]);
    // Ánh xạ chính vẫn tính ở `stroke`, nên GT-013 không bị đếm hai lần.
    expect(legacyTemplatesOf("stroke")).toContain("GT-013");
    expect(legacyTemplatesOf("sequence")).not.toContain("GT-013");
  });

  it("template tách theo input_mode chỉ có test khi MỌI chế độ có test và biến thể đã implemented", () => {
    for (const [code, mapping] of Object.entries(LEGACY_TEMPLATE_MAP)) {
      const modes = Object.entries(mapping.byInputMode ?? {});
      if (modes.length === 0) {
        continue;
      }
      expect(mapping.hasEquivalentTest, code).toBe(
        modes.every(([, m]) => m.hasEquivalentTest)
      );
      for (const [mode, m] of modes) {
        expect(
          validateActivityVariant(m.primitive, m.variant),
          `${code}/${mode}`
        ).toBeNull();
        if (m.hasEquivalentTest) {
          expect(findVariant(m.primitive, m.variant)?.status, code).toBe(
            "implemented"
          );
        }
      }
    }
  });

  it("GT-028/034/035 ánh xạ sang sequence/count, rhythm, command và có test tương đương phần luật", () => {
    for (const [code, variant] of [
      ["GT-028", "count"],
      ["GT-034", "rhythm"],
      ["GT-035", "command"],
    ] as const) {
      const mapping = LEGACY_TEMPLATE_MAP[code];
      expect(mapping?.primitive, code).toBe("sequence");
      expect(mapping?.variant, code).toBe(variant);
      expect(mapping?.hasEquivalentTest, code).toBe(true);
    }
  });

  it("sequence: mọi template ánh xạ chính có test tương đương; chế độ phụ GT-018 và GT-013 tách riêng", () => {
    const slice = [...legacyTemplatesOf("sequence")].sort();
    expect(slice).toEqual(["GT-006", "GT-028", "GT-034", "GT-035"]);
    expect(
      slice.filter((code) => !LEGACY_TEMPLATE_MAP[code]?.hasEquivalentTest)
    ).toEqual([]);
  });

  it("dial/rotate không template legacy nào trỏ vào (không có gì để so, ghi trong design)", () => {
    const pointing = Object.entries(LEGACY_TEMPLATE_MAP).filter(
      ([, mapping]) =>
        (mapping.primitive === "dial" && mapping.variant === "rotate") ||
        Object.values(mapping.byResponseMode ?? {}).some(
          (m) => m.primitive === "dial" && m.variant === "rotate"
        ) ||
        Object.values(mapping.byInputMode ?? {}).some(
          (m) => m.primitive === "dial" && m.variant === "rotate"
        )
    );
    expect(pointing).toEqual([]);
  });
});
