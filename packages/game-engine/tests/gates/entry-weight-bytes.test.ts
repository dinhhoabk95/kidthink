import fs from "node:fs";
import path from "node:path";
import type { Metafile } from "esbuild";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  checkEntryWeight,
  findEntryOutput,
  measureEntryWeight,
  type WeightCeiling,
} from "./entry-weight-bytes.js";

const PKG = path.resolve(import.meta.dirname, "../..");
const CEILING_FILE = path.join(
  import.meta.dirname,
  "entry-weight-ceilings.json"
);
const ENTRIES = [
  "src/index.ts",
  "src/runtime.ts",
  "src/generated/session-loader.ts",
] as const;

/** Khoá `_note` là chuỗi ghi chú; mọi khoá khác là trần byte của một điểm vào. */
const CeilingFileSchema = z.record(
  z.string(),
  z.union([
    z.string(),
    z.object({
      rawBytes: z.number().int().positive(),
      gzipBytes: z.number().int().positive(),
    }),
  ])
);

function readCeilings(): Record<string, WeightCeiling> {
  const parsed = CeilingFileSchema.parse(
    JSON.parse(fs.readFileSync(CEILING_FILE, "utf8"))
  );
  const out: Record<string, WeightCeiling> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value !== "string") {
      out[key] = value;
    }
  }
  return out;
}

/**
 * BR-PRF-01 / engine-kernel 6.3: gate đo byte THẬT của điểm vào client, bổ sung
 * cho gate import tĩnh ở `client-entry-weight.test.ts`.
 */
describe("entry-weight-bytes — kích thước điểm vào client", () => {
  const ceilings = readCeilings();

  for (const entry of ENTRIES) {
    it(`${entry}: không vượt trần byte và không có primitive trong gói tĩnh`, async () => {
      const ceiling = ceilings[entry];
      if (!ceiling) {
        throw new Error(`Thiếu trần cho ${entry}`);
      }
      const weight = await measureEntryWeight(path.join(PKG, entry), PKG);
      expect(checkEntryWeight(weight, ceiling)).toEqual([]);
    }, 120_000);
  }

  it("ca âm: điểm vào import tĩnh một primitive bị báo", async () => {
    const weight = await measureEntryWeight(
      path.join(
        import.meta.dirname,
        "fixtures/entry-weight-primitive-static/entry.ts"
      ),
      PKG
    );
    const violations = checkEntryWeight(weight, {
      rawBytes: Number.MAX_SAFE_INTEGER,
      gzipBytes: Number.MAX_SAFE_INTEGER,
    });
    expect(violations.map((v) => v.kind)).toEqual([
      "primitive-in-static-graph",
    ]);
    expect(violations[0]?.detail).toContain("primitives/select");
  }, 120_000);

  it("ca âm: vượt trần byte bị báo (trần 1 byte trên điểm vào thật)", async () => {
    const weight = await measureEntryWeight(
      path.join(PKG, "src/runtime.ts"),
      PKG
    );
    const kinds = checkEntryWeight(weight, { rawBytes: 1, gzipBytes: 1 }).map(
      (v) => v.kind
    );
    expect(kinds).toEqual(["raw", "gzip"]);
  }, 120_000);

  it("ca dương: import loader tĩnh vẫn giữ primitive ngoài gói tĩnh (nạp lười)", async () => {
    const weight = await measureEntryWeight(
      path.join(
        import.meta.dirname,
        "fixtures/entry-weight-loader-lazy/entry.ts"
      ),
      PKG
    );
    expect(weight.primitivesInStaticGraph).toEqual([]);
  }, 120_000);

  it("gốc đo là chunk của chính điểm vào, không phải chunk import() động đứng trước (review đợt G)", () => {
    const chunk = (entryPoint?: string): Metafile["outputs"][string] => ({
      bytes: 1,
      inputs: {},
      imports: [],
      exports: [],
      ...(entryPoint === undefined ? {} : { entryPoint }),
    });
    // Thứ tự như esbuild thật sinh ra: chunk động của primitive có `entryPoint` đứng TRƯỚC.
    const metafile: Metafile = {
      inputs: {},
      outputs: {
        "out/stroke-AAAA.js": chunk("src/primitives/stroke/index.ts"),
        "out/chunk-BBBB.js": chunk(),
        "out/entry.js": chunk("tests/gates/fixtures/x/entry.ts"),
      },
    };
    expect(findEntryOutput(metafile, "tests/gates/fixtures/x/entry.ts")).toBe(
      "out/entry.js"
    );
    expect(findEntryOutput(metafile, "src/khong-co.ts")).toBeUndefined();
  });

  it("catalog (dữ liệu thuần) không kéo mã primitive vào gói tĩnh", async () => {
    const tmpEntry = path.join(
      import.meta.dirname,
      "fixtures/entry-weight-loader-lazy/catalog-entry.ts"
    );
    const weight = await measureEntryWeight(tmpEntry, PKG);
    expect(weight.primitivesInStaticGraph).toEqual([]);
  }, 120_000);
});
