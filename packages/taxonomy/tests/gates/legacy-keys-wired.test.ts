import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { COMPETENCY_CATALOG, STRANDS_CATALOG } from "@mindkid/shared";
import { describe, expect, it } from "vitest";
import {
  FOUNDATION_SKILLS,
  findOrphanUnits,
  KOGUMA_100_UNITS,
  type KogumaUnitRef,
} from "#src/index";
import {
  readLegacySkillCoverage,
  readLegacySkillIdentities,
} from "./helpers/source-scan";

/**
 * Cổng nối khóa mới vào dữ liệu hiện có (tasks 4.2, 4.3): skill, strand, competency và
 * học phần Koguma mang khóa slug cạnh mã legacy, khớp tuyệt đối `legacy-map.json`;
 * không học phần Koguma nào mồ côi.
 */

interface Entry {
  legacy: string;
  key: string;
}
interface LegacyMap {
  competencies: Entry[];
  strands: Entry[];
  skills: Entry[];
  koguma_units: Entry[];
}

const LEGACY = JSON.parse(
  readFileSync(
    repoPath("packages", "taxonomy", "src", "domains", "legacy-map.json"),
    "utf8"
  )
) as LegacyMap;

/** Mọi khóa skill có thật: skill legacy đã mang khóa mới + skill khung (task 6.1). */
function knownSkillKeys(): Set<string> {
  return new Set<string>([
    ...readLegacySkillCoverage().map((e) => e.key),
    ...FOUNDATION_SKILLS.map((s) => s.key),
  ]);
}

describe("legacy-keys-wired: quét nguồn thật", () => {
  it("443 skill legacy đều mang taxonomy_key đúng bảng ánh xạ, không trùng", () => {
    const byCode = new Map(LEGACY.skills.map((e) => [e.legacy, e.key]));
    const identities = readLegacySkillIdentities();
    expect(identities).toHaveLength(byCode.size);
    for (const identity of identities) {
      expect(identity.key, identity.code).toBe(byCode.get(identity.code));
    }
    expect(new Set(identities.map((i) => i.key)).size).toBe(identities.length);
  });

  it("76 strand và 6 competency legacy mang khóa mới đúng bảng ánh xạ", () => {
    const strandMap = new Map(LEGACY.strands.map((e) => [e.legacy, e.key]));
    expect(STRANDS_CATALOG).toHaveLength(strandMap.size);
    for (const strand of STRANDS_CATALOG) {
      expect(strand.taxonomy_key, strand.code).toBe(strandMap.get(strand.code));
    }
    const compMap = new Map(LEGACY.competencies.map((e) => [e.legacy, e.key]));
    expect(COMPETENCY_CATALOG).toHaveLength(compMap.size);
    for (const comp of COMPETENCY_CATALOG) {
      expect(comp.taxonomy_key, comp.code).toBe(compMap.get(comp.code));
    }
  });

  it("mỗi học phần Koguma gắn skill theo khóa mới, không có học phần mồ côi", () => {
    const unitMap = new Map(LEGACY.koguma_units.map((e) => [e.legacy, e.key]));
    expect(KOGUMA_100_UNITS).toHaveLength(100);
    for (const unit of KOGUMA_100_UNITS) {
      expect(unit.primary_skill_key, unit.unit_code).toBe(
        unitMap.get(unit.unit_code)
      );
    }
    expect(findOrphanUnits(KOGUMA_100_UNITS, knownSkillKeys())).toEqual([]);
  });
});

describe("legacy-keys-wired: ca âm (fixture)", () => {
  it("học phần trỏ skill không tồn tại hoặc không có khóa bị báo mồ côi", () => {
    const fixture = JSON.parse(
      readFileSync(
        repoPath(
          "packages",
          "taxonomy",
          "tests",
          "gates",
          "fixtures",
          "koguma-orphan",
          "units.json"
        ),
        "utf8"
      )
    ) as { units: KogumaUnitRef[] };
    const orphans = findOrphanUnits(fixture.units, knownSkillKeys());
    expect(orphans.map((o) => `${o.unit_code}:${o.reason}`)).toEqual([
      "KGM-FIXTURE-A:unknown-skill",
      "KGM-FIXTURE-B:empty-key",
    ]);
  });
});
