import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { LEARNING_APPROACHES } from "@mindkid/shared";
import { describe, expect, it } from "vitest";
import {
  FOUNDATION_SKILLS,
  isStrandKey,
  parseTaxonomyKey,
  requiredStrandKeys,
} from "#src/index";
import { readLegacySkillIdentities } from "./helpers/source-scan";

/**
 * Cổng độ phủ strand → skill (task 6.1): mỗi strand bắt buộc có ít nhất một skill
 * (skill legacy đã ánh xạ hoặc skill khung); skill khung đạt chuẩn biên soạn sư phạm.
 */

/** Strand bắt buộc chưa có skill trong tập `skillKeys`. */
function strandsWithoutSkill(skillKeys: readonly string[]): string[] {
  const covered = new Set<string>();
  for (const key of skillKeys) {
    const parsed = parseTaxonomyKey(key);
    if (parsed.ok && parsed.level === "skill") {
      covered.add(parsed.strandKey);
    }
  }
  return requiredStrandKeys().filter((k) => !covered.has(k));
}

const SLUG = /^[a-z]+(?:-[a-z]+)*$/;
const SCORING_LANGUAGE =
  /điểm số|chấm điểm|đạt chuẩn|không đạt|thua|kém|chậm phát triển|bất thường|thất bại/;

describe("strand-skill-coverage: quét nguồn thật", () => {
  const legacyKeys = readLegacySkillIdentities().map((i) => i.key);
  const foundationKeys = FOUNDATION_SKILLS.map((s) => s.key);

  it("mọi strand bắt buộc có ít nhất một skill", () => {
    expect(strandsWithoutSkill([...legacyKeys, ...foundationKeys])).toEqual([]);
  });

  it("skill khung lấp đúng các strand chưa có skill legacy (16 strand)", () => {
    const missingBefore = strandsWithoutSkill(legacyKeys);
    expect(missingBefore).toHaveLength(16);
    expect(strandsWithoutSkill(foundationKeys).length).toBeGreaterThan(0);
    const covered = new Set<string>(
      foundationKeys.map((k) => {
        const p = parseTaxonomyKey(k);
        return p.ok && p.level === "skill" ? p.strandKey : "";
      })
    );
    for (const strand of missingBefore) {
      expect(covered.has(strand), strand).toBe(true);
    }
  });

  it("skill khung: khóa hợp lệ, không trùng, không trùng skill legacy, dưới strand bắt buộc", () => {
    expect(new Set(foundationKeys).size).toBe(foundationKeys.length);
    const required = new Set<string>(requiredStrandKeys());
    for (const skill of FOUNDATION_SKILLS) {
      const parsed = parseTaxonomyKey(skill.key);
      expect(parsed.ok && parsed.level === "skill", skill.key).toBe(true);
      if (parsed.ok && parsed.level === "skill") {
        expect(required.has(parsed.strandKey), skill.key).toBe(true);
        expect(isStrandKey(parsed.strandKey)).toBe(true);
      }
      expect(legacyKeys.includes(skill.key), skill.key).toBe(false);
    }
  });

  it("skill khung: tuổi 2-6, 1-3 tag approaches hợp lệ, ít nhất ba objective", () => {
    for (const skill of FOUNDATION_SKILLS) {
      expect(skill.age_min, skill.key).toBeGreaterThanOrEqual(2);
      expect(skill.age_max, skill.key).toBeLessThanOrEqual(6);
      expect(skill.age_min, skill.key).toBeLessThanOrEqual(skill.age_max);
      expect(skill.approaches.length, skill.key).toBeGreaterThanOrEqual(1);
      expect(skill.approaches.length, skill.key).toBeLessThanOrEqual(3);
      for (const a of skill.approaches) {
        expect(LEARNING_APPROACHES).toContain(a);
      }
      expect(skill.objectives.length, skill.key).toBeGreaterThanOrEqual(3);
    }
  });

  it("objective: slug tiếng Anh không chữ số, không trùng trong skill, mô tả quan sát được, không điểm số", () => {
    for (const skill of FOUNDATION_SKILLS) {
      const slugs = skill.objectives.map((o) => o.slug);
      expect(new Set(slugs).size, skill.key).toBe(slugs.length);
      for (const o of skill.objectives) {
        expect(o.slug, `${skill.key}.${o.slug}`).toMatch(SLUG);
        expect(o.behaviour.length).toBeGreaterThan(0);
        expect(o.observable_criteria.length).toBeGreaterThan(0);
        expect(`${o.behaviour} ${o.observable_criteria}`).not.toMatch(
          SCORING_LANGUAGE
        );
      }
      expect(skill.name).not.toMatch(SCORING_LANGUAGE);
    }
  });
});

describe("strand-skill-coverage: ca âm (fixture)", () => {
  it("danh sách skill thiếu strand thì cổng báo đúng các strand thiếu", () => {
    const fixture = JSON.parse(
      readFileSync(
        repoPath(
          "packages",
          "taxonomy",
          "tests",
          "gates",
          "fixtures",
          "strand-coverage",
          "declared-skills.json"
        ),
        "utf8"
      )
    ) as { skill_keys: string[] };
    const missing = strandsWithoutSkill(fixture.skill_keys);
    expect(missing).toContain("physical.gross-motor");
    expect(missing).toContain("arts.music");
    expect(missing).not.toContain("physical.fine-motor");
    expect(missing).not.toContain("arts.drawing-painting");
  });
});
