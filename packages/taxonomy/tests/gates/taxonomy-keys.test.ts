import { readdirSync, readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import { parseTaxonomyKey } from "#src/domains/keys";
import {
  findMissingStrands,
  requiredStrandKeys,
} from "#src/domains/required-strands";
import { KOGUMA_100_UNITS } from "#src/index";

/**
 * Cổng `taxonomy-keys` (spec `taxonomy-domains`): khóa taxonomy là slug từ khóa,
 * không mã số; mỗi strand thuộc một domain, mỗi skill thuộc một strand bắt buộc;
 * bảng legacy ánh xạ mỗi skill cũ đúng một khóa mới, không trùng.
 */

interface LegacyEntry {
  legacy: string;
  key: string;
}

interface LegacyMap {
  competencies: LegacyEntry[];
  strands: LegacyEntry[];
  skills: LegacyEntry[];
  koguma_units: (LegacyEntry & { primary_skill_legacy: string })[];
}

interface KeyViolation {
  key: string;
  detail: string;
}

/** Quét một danh sách khóa; trả về các khóa vi phạm định dạng. */
function scanKeys(keys: readonly string[]): KeyViolation[] {
  const violations: KeyViolation[] = [];
  for (const key of keys) {
    const parsed = parseTaxonomyKey(key);
    if (!parsed.ok) {
      violations.push({ key, detail: `${parsed.reason}: ${parsed.detail}` });
    }
  }
  return violations;
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

const LEGACY: LegacyMap = readJson<LegacyMap>(
  repoPath("packages", "taxonomy", "src", "domains", "legacy-map.json")
);

/** Skill legacy thật: quét thư mục content (chỉ đọc). */
function readLegacySkillCodes(): string[] {
  const root = repoPath("packages", "content", "src", "skills");
  const codes: string[] = [];
  for (const comp of readdirSync(root, { withFileTypes: true })) {
    if (!comp.isDirectory()) {
      continue;
    }
    for (const strand of readdirSync(`${root}/${comp.name}`, {
      withFileTypes: true,
    })) {
      if (!strand.isDirectory()) {
        continue;
      }
      for (const file of readdirSync(`${root}/${comp.name}/${strand.name}`)) {
        if (file.endsWith(".ts")) {
          codes.push(file.slice(0, -3));
        }
      }
    }
  }
  return codes.sort();
}

function readLegacyStrandCodes(): string[] {
  const text = readFileSync(
    repoPath("packages", "shared", "src", "strands-catalog.ts"),
    "utf8"
  );
  return [...text.matchAll(/code: "([^"]+)" as StrandCode/g)]
    .map((m) => m[1])
    .filter((c): c is string => c !== undefined)
    .sort();
}

describe("taxonomy-keys: quét nguồn thật", () => {
  const allKeys: string[] = [
    ...requiredStrandKeys(),
    ...LEGACY.competencies.map((e) => e.key),
    ...LEGACY.strands.map((e) => e.key),
    ...LEGACY.skills.map((e) => e.key),
    ...LEGACY.koguma_units.map((e) => e.key),
  ];

  it("mọi khóa mới đều là slug từ khóa, không mã số", () => {
    expect(scanKeys(allKeys)).toEqual([]);
  });

  it("khóa skill nằm dưới strand bắt buộc đã khai", () => {
    const required = new Set<string>(requiredStrandKeys());
    const orphans = LEGACY.skills
      .map((e) => parseTaxonomyKey(e.key))
      .filter((p) => p.ok && p.level === "skill" && !required.has(p.strandKey));
    expect(orphans).toEqual([]);
  });

  it("bảng strand bắt buộc đủ (không thiếu strand)", () => {
    expect(findMissingStrands(requiredStrandKeys())).toEqual([]);
  });
});

describe("taxonomy-keys: ánh xạ legacy", () => {
  it("mỗi skill legacy đúng một khóa mới, không skill mới nào trùng", () => {
    const real = readLegacySkillCodes();
    const mapped = LEGACY.skills.map((e) => e.legacy).sort();
    expect(mapped).toEqual(real);
    expect(new Set(mapped).size).toBe(mapped.length);
    const keys = LEGACY.skills.map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("mỗi strand legacy đúng một strand mới hợp lệ", () => {
    expect(LEGACY.strands.map((e) => e.legacy).sort()).toEqual(
      readLegacyStrandCodes()
    );
    const required = new Set<string>(requiredStrandKeys());
    for (const entry of LEGACY.strands) {
      expect(required.has(entry.key), `${entry.legacy} -> ${entry.key}`).toBe(
        true
      );
    }
  });

  it("sáu competency C1-C6 ánh xạ đúng theo spec", () => {
    const byLegacy = new Map(LEGACY.competencies.map((e) => [e.legacy, e.key]));
    expect(Object.fromEntries(byLegacy)).toEqual({
      C1: "mathematics",
      C2: "mathematics",
      C3: "cognition",
      C4: "discovery",
      C5: "language",
      C6: "cognition.executive-function",
    });
  });

  it("100 học phần Koguma đều có đúng một khóa skill mới của skill chính", () => {
    const skillKey = new Map(LEGACY.skills.map((e) => [e.legacy, e.key]));
    expect(LEGACY.koguma_units.map((e) => e.legacy).sort()).toEqual(
      KOGUMA_100_UNITS.map((u) => u.unit_code).sort()
    );
    for (const unit of KOGUMA_100_UNITS) {
      const entry = LEGACY.koguma_units.find(
        (e) => e.legacy === unit.unit_code
      );
      expect(entry?.primary_skill_legacy).toBe(unit.primary_skill_code);
      expect(entry?.key).toBe(skillKey.get(unit.primary_skill_code));
    }
  });
});

describe("taxonomy-keys: ca âm", () => {
  it("fixture khóa mã số làm cổng đỏ", () => {
    const fixture = readJson<{ keys: string[] }>(
      repoPath(
        "packages",
        "taxonomy",
        "tests",
        "gates",
        "fixtures",
        "numeric-keys",
        "keys.json"
      )
    );
    const violations = scanKeys(fixture.keys).map((v) => v.key);
    expect(violations).toEqual(["c3.s12", "gt-001", "kgm-001"]);
  });

  it("thiếu strand bắt buộc làm cổng đỏ", () => {
    const declared = requiredStrandKeys().filter((k) => k !== "arts.music");
    expect(findMissingStrands(declared)).toHaveLength(1);
  });
});
