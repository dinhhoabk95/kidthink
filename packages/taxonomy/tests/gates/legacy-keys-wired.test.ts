import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { COMPETENCY_CATALOG, STRANDS_CATALOG } from "@mindkid/shared";
import { describe, expect, it } from "vitest";
import { readLegacySkillIdentities } from "./helpers/source-scan";

/**
 * Cổng nối khóa mới vào dữ liệu hiện có (task 4.2): skill, strand và competency
 * mang khóa slug cạnh mã legacy, khớp tuyệt đối `legacy-map.json`.
 */

interface Entry {
  legacy: string;
  key: string;
}
interface LegacyMap {
  competencies: Entry[];
  strands: Entry[];
  skills: Entry[];
}

const LEGACY = JSON.parse(
  readFileSync(
    repoPath("packages", "taxonomy", "src", "domains", "legacy-map.json"),
    "utf8"
  )
) as LegacyMap;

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
});
