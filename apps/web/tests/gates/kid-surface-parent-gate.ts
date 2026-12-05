import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { REPO_ROOT } from "@mindkid/config/paths";

/**
 * Cổng `product-map` 3.2 — Bảo vệ 4 chức năng người lớn trên bề mặt bé:
 * mọi điều hướng từ `pages/play/**` hoặc `components/kid/**` tới các route
 * cài đặt, thanh toán, đơn hàng, bảng giá phải đi qua `ParentGateModal` hoặc
 * `ParentLockButton`.
 */
export const KID_SURFACE_PARENT_GATE_PATHS: readonly string[] = [
  "apps/web/app/pages/play",
  "apps/web/app/components/kid",
];

export const ADULT_PROTECTED_ROUTES: readonly string[] = [
  "/me/settings",
  "/me/subscription",
  "/me/orders",
  "/pricing",
];

export interface KidParentGateViolation {
  readonly file: string;
  readonly line: number;
  readonly route: string;
  readonly snippet: string;
}

const ROUTE_PATTERN =
  /(?:<NuxtLink\b[^>]*\b:?to\s*=|\b:?to\s*=|\bnavigateTo\s*\(|\brouter\.push\s*\()[^"'`]*["'`]((?:\/me\/settings|\/me\/subscription|\/me\/orders|\/pricing)(?:[/?#][^"'`]*)?)["'`]/g;

const PARENT_GATE_USAGE_REGEX = /\b(?:ParentGateModal|ParentLockButton)\b/;

function collectVueFiles(relPaths: readonly string[]): string[] {
  const result: string[] = [];

  function walk(absPath: string): void {
    const stat = statSync(absPath);
    if (stat.isDirectory()) {
      for (const entry of readdirSync(absPath).sort()) {
        walk(join(absPath, entry));
      }
      return;
    }
    if (absPath.endsWith(".vue") || absPath.endsWith(".ts")) {
      result.push(absPath);
    }
  }

  for (const rel of relPaths) {
    walk(join(REPO_ROOT, rel));
  }
  return result;
}

export function scanKidSurfaceParentGate(
  content: string,
  fileLabel = "inline.vue"
): KidParentGateViolation[] {
  if (PARENT_GATE_USAGE_REGEX.test(content)) {
    return [];
  }

  const violations: KidParentGateViolation[] = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    const lineNumber = i + 1;

    for (const match of line.matchAll(ROUTE_PATTERN)) {
      const route = match[1] ?? "";
      if (route.length > 0) {
        violations.push({
          file: fileLabel,
          line: lineNumber,
          route,
          snippet: line.trim(),
        });
      }
    }
  }

  return violations;
}

export function runKidSurfaceParentGate(): KidParentGateViolation[] {
  const files = collectVueFiles(KID_SURFACE_PARENT_GATE_PATHS);
  if (files.length === 0) {
    throw new Error(
      "product-map 3.2: Không tìm thấy file bề mặt trẻ nào để quét — kiểm tra lại đường dẫn."
    );
  }

  const allViolations: KidParentGateViolation[] = [];
  for (const absFile of files) {
    const relFile = relative(REPO_ROOT, absFile);
    const content = readFileSync(absFile, "utf8");
    allViolations.push(...scanKidSurfaceParentGate(content, relFile));
  }
  return allViolations;
}
