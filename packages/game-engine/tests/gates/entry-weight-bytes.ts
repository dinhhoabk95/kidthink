import path from "node:path";
import { gzipSync } from "node:zlib";
import { build, type Metafile } from "esbuild";

/**
 * Đo kích thước THẬT của đồ thị tĩnh một điểm vào client (engine-kernel 6.3):
 * esbuild `--bundle --minify --splitting --format=esm --platform=browser`,
 * "đồ thị tĩnh" = chunk entry + mọi chunk nạp bằng `import` tĩnh (chunk
 * `import()` động không tính), gzip -9 từng file. Cùng cách đo với số nền ở
 * `design.md` (task 1.2) nên so sánh được với nhau.
 */
export interface EntryWeight {
  readonly staticFiles: number;
  readonly rawBytes: number;
  readonly gzipBytes: number;
  /** Đường dẫn nguồn của primitive nằm trong gói tĩnh (rỗng = nạp lười đúng). */
  readonly primitivesInStaticGraph: readonly string[];
}

const PRIMITIVE_SOURCE =
  /\/src\/primitives\/(?:select|place|grid-rule|sequence|timing|dial|pair|stroke|intro)\//;

function staticOutputs(metafile: Metafile, entryOutput: string): Set<string> {
  const seen = new Set<string>();
  const stack = [entryOutput];
  while (stack.length > 0) {
    const current = stack.pop();
    if (current === undefined || seen.has(current)) {
      continue;
    }
    seen.add(current);
    for (const imp of metafile.outputs[current]?.imports ?? []) {
      if (imp.kind === "import-statement" && !imp.external) {
        stack.push(imp.path);
      }
    }
  }
  return seen;
}

/**
 * Output của CHÍNH điểm vào `entryRelative` (đường dẫn tương đối `absWorkingDir`, dấu `/`).
 * esbuild gắn `entryPoint` cả cho chunk của `import()` động (vd. `stroke`, `intro`), nên KHÔNG
 * được lấy output đầu tiên có `entryPoint`: lấy nhầm chunk động làm gốc thì đồ thị tĩnh đo sai.
 * Cách cũ (đợt C, số nền 1.2) đã đo nhầm chunk `session` của GT-031 cho cả ba điểm vào thật
 * (review đợt G); 6.2 lát 3 lộ ra khi thứ tự output đổi.
 */
export function findEntryOutput(
  metafile: Metafile,
  entryRelative: string
): string | undefined {
  return Object.keys(metafile.outputs).find(
    (out) => metafile.outputs[out]?.entryPoint === entryRelative
  );
}

export async function measureEntryWeight(
  entryFile: string,
  absWorkingDir: string
): Promise<EntryWeight> {
  const result = await build({
    entryPoints: [entryFile],
    absWorkingDir,
    bundle: true,
    minify: true,
    splitting: true,
    format: "esm",
    platform: "browser",
    outdir: "out",
    write: false,
    metafile: true,
    logLevel: "silent",
  });
  const metafile = result.metafile;
  const entryRelative = path
    .relative(absWorkingDir, entryFile)
    .split(path.sep)
    .join("/");
  const entryOutput = findEntryOutput(metafile, entryRelative);
  if (!entryOutput) {
    throw new Error(`esbuild không sinh chunk entry cho ${entryFile}`);
  }
  const staticSet = staticOutputs(metafile, entryOutput);
  const byPath = new Map(
    result.outputFiles.map((file) => [
      file.path.slice(absWorkingDir.length + 1),
      file,
    ])
  );
  let rawBytes = 0;
  let gzipBytes = 0;
  const primitives = new Set<string>();
  for (const out of staticSet) {
    const file = byPath.get(out);
    if (!file) {
      throw new Error(`Thiếu output ${out}`);
    }
    rawBytes += file.contents.byteLength;
    gzipBytes += gzipSync(file.contents, { level: 9 }).byteLength;
    for (const [input, info] of Object.entries(
      metafile.outputs[out]?.inputs ?? {}
    )) {
      if (info.bytesInOutput > 0 && PRIMITIVE_SOURCE.test(`/${input}`)) {
        primitives.add(input);
      }
    }
  }
  return {
    staticFiles: staticSet.size,
    rawBytes,
    gzipBytes,
    primitivesInStaticGraph: [...primitives].sort(),
  };
}

export interface WeightCeiling {
  readonly rawBytes: number;
  readonly gzipBytes: number;
}

export interface WeightViolation {
  readonly kind: "raw" | "gzip" | "primitive-in-static-graph";
  readonly detail: string;
}

export function checkEntryWeight(
  weight: EntryWeight,
  ceiling: WeightCeiling
): WeightViolation[] {
  const violations: WeightViolation[] = [];
  if (weight.rawBytes > ceiling.rawBytes) {
    violations.push({
      kind: "raw",
      detail: `${weight.rawBytes} > ${ceiling.rawBytes} byte raw`,
    });
  }
  if (weight.gzipBytes > ceiling.gzipBytes) {
    violations.push({
      kind: "gzip",
      detail: `${weight.gzipBytes} > ${ceiling.gzipBytes} byte gzip`,
    });
  }
  for (const input of weight.primitivesInStaticGraph) {
    violations.push({ kind: "primitive-in-static-graph", detail: input });
  }
  return violations;
}
