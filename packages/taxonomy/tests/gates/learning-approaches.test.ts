import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import {
  approachTagIssues,
  checkSkillApproaches,
  defaultApproachesForSkill,
  FOUNDATION_SKILLS,
  requiredStrandKeys,
  STRAND_DEFAULT_APPROACHES,
  type StrandApproachTable,
} from "#src/index";
import { readLegacySkillIdentities } from "./helpers/source-scan";

/**
 * Cổng `learning-approaches` (spec `learning-approaches`: mỗi skill gắn 1-3 tag hợp lệ).
 * Skill legacy suy tag từ bảng mặc định theo strand (`strand-approaches.ts`); skill khung
 * khai tag riêng. Quét nguồn thật: mọi skill trong `packages/content/src/skills`.
 * Ca âm: bảng fixture ở `tests/gates/fixtures/learning-approaches/`.
 */

describe("learning-approaches: quét nguồn thật", () => {
  it("bảng mặc định phủ đúng các strand bắt buộc, mỗi dòng 1-3 tag hợp lệ", () => {
    expect(Object.keys(STRAND_DEFAULT_APPROACHES).sort()).toEqual(
      [...requiredStrandKeys()].sort()
    );
    for (const [strand, tags] of Object.entries(STRAND_DEFAULT_APPROACHES)) {
      expect(approachTagIssues(tags), strand).toEqual([]);
    }
  });

  it("mọi skill legacy suy được 1-3 tag hợp lệ", () => {
    const identities = readLegacySkillIdentities();
    expect(identities.length).toBeGreaterThan(400);
    expect(checkSkillApproaches(identities.map((i) => i.key))).toEqual([]);
    for (const identity of identities) {
      expect(defaultApproachesForSkill(identity.key), identity.code).not.toBe(
        null
      );
    }
  });

  it("mọi skill khung khai 1-3 tag hợp lệ", () => {
    for (const skill of FOUNDATION_SKILLS) {
      expect(approachTagIssues(skill.approaches), skill.key).toEqual([]);
    }
  });
});

describe("learning-approaches: ca âm (fixture)", () => {
  const fixture = JSON.parse(
    readFileSync(
      repoPath(
        "packages",
        "taxonomy",
        "tests",
        "gates",
        "fixtures",
        "learning-approaches",
        "bad-table.json"
      ),
      "utf8"
    )
  ) as { table: StrandApproachTable; skill_keys: string[] };

  it("tag ngoài danh sách, quá ba tag, không tag, strand không có dòng đều bị báo", () => {
    const violations = checkSkillApproaches(fixture.skill_keys, fixture.table);
    const byKey = (k: string): string[] =>
      violations.filter((v) => v.key === k).map((v) => v.detail);
    expect(byKey("physical.gross-motor.jump-with-both-feet")).toEqual([
      'tag "speed" không thuộc learning-approaches',
    ]);
    expect(byKey("arts.music.sing-along")).toEqual(["có 4 tag, cần 1-3"]);
    expect(byKey("language.speaking.vocab-family")).toEqual([
      "có 0 tag, cần 1-3",
    ]);
    expect(byKey("discovery.nature.living-animal-habitat")).toEqual([
      "không suy được tag từ strand",
    ]);
  });
});
