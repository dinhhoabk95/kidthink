import type { ThinkingProcess } from "@mindkid/shared";
import {
  assertDag,
  buildSkillTree,
  type SkillRow,
  STRANDS,
} from "@mindkid/taxonomy";
import type { ParsedSkill } from "./parser.js";

const EXPECTED_SKILL_COUNTS: Record<string, number> = {
  C1: 110,
  C2: 56,
  C3: 42,
  C4: 86,
  C5: 119,
  C6: 30,
};

const CANONICAL_THINKING_SET: ReadonlySet<string> = new Set([
  "observe",
  "compare",
  "sort",
  "match",
  "count",
  "sequence",
  "infer",
  "predict",
  "deduce",
  "solve",
  "verify",
  "create",
  "plan",
  "recall",
  "inhibit",
  "shift",
  "describe",
  "listen",
]);

function validateCounts(skillsToSeed: ParsedSkill[]): void {
  const compCounts: Record<string, number> = {};
  for (const s of skillsToSeed) {
    compCounts[s.competency_code] = (compCounts[s.competency_code] ?? 0) + 1;
  }

  for (const [compCode, expectedCount] of Object.entries(
    EXPECTED_SKILL_COUNTS
  )) {
    const actualCount = compCounts[compCode] ?? 0;
    if (actualCount !== expectedCount) {
      throw new Error(
        `BR-TAX-09 violation: Competency ${compCode} expected ${expectedCount} skills, found ${actualCount}`
      );
    }
  }
}

function validateSkillPrerequisites(
  skillsToSeed: ParsedSkill[],
  skillMap: Map<string, ParsedSkill>
): void {
  for (const s of skillsToSeed) {
    for (const pCode of s.prerequisites) {
      const pSkill = skillMap.get(pCode);
      if (pSkill && pSkill.difficulty > s.difficulty) {
        throw new Error(
          `BR-TAX-05 violation: Prerequisite ${pCode} (diff ${pSkill.difficulty}) > skill ${s.code} (diff ${s.difficulty})`
        );
      }
    }
  }
}

function isThinkingProcess(tp: string): tp is ThinkingProcess {
  return CANONICAL_THINKING_SET.has(tp);
}

function validateHierarchyChains(skillsToSeed: ParsedSkill[]): void {
  const strandCompMap = new Map<string, string>();
  for (const st of STRANDS) {
    strandCompMap.set(st.code, st.competency_code);
  }
  const seenLoCodes = new Set<string>();

  for (const s of skillsToSeed) {
    const expectedComp = strandCompMap.get(s.strand_code);
    if (!expectedComp) {
      throw new Error(
        `BR-TAX-03 violation: Skill ${s.code} references unknown strand '${s.strand_code}'`
      );
    }
    if (expectedComp !== s.competency_code) {
      throw new Error(
        `BR-TAX-03 violation: Skill ${s.code} competency '${s.competency_code}' does not match strand '${s.strand_code}' (${expectedComp})`
      );
    }
    for (const lo of s.learning_objectives) {
      if (seenLoCodes.has(lo.code)) {
        throw new Error(
          `BR-TAX-03 violation: Learning objective '${lo.code}' belongs to multiple skills`
        );
      }
      seenLoCodes.add(lo.code);
    }
  }
}

function validateSkillBounds(skillsToSeed: ParsedSkill[]): void {
  for (const s of skillsToSeed) {
    if (s.age_min < 3 || s.age_max > 7 || s.age_min > s.age_max) {
      throw new Error(
        `BR-TAX-04 violation: Invalid age range for skill ${s.code}`
      );
    }
    if (s.difficulty < 1 || s.difficulty > 5) {
      throw new Error(
        `BR-TAX-04 violation: Invalid difficulty for skill ${s.code}`
      );
    }
    if (s.thinking_processes.length === 0) {
      throw new Error(
        `BR-TAX-04 violation: Skill ${s.code} missing thinking process`
      );
    }
    for (const tp of s.thinking_processes) {
      if (!CANONICAL_THINKING_SET.has(tp)) {
        throw new Error(
          `BR-TAX-04 violation: Skill ${s.code} has invalid thinking process '${tp}'`
        );
      }
    }
  }
}

/**
 * Validates pre-flight taxonomy invariants before inserting into DB.
 */
export function validateTaxonomyInvariants(skillsToSeed: ParsedSkill[]): void {
  validateCounts(skillsToSeed);

  const skillMap = new Map<string, ParsedSkill>();
  for (const s of skillsToSeed) {
    skillMap.set(s.code, s);
    if (s.learning_objectives.length < 3) {
      throw new Error(
        `BR-TAX-02 violation: Skill ${s.code} has ${s.learning_objectives.length} LOs (< 3)`
      );
    }
  }

  validateHierarchyChains(skillsToSeed);
  validateSkillBounds(skillsToSeed);
  validateSkillPrerequisites(skillsToSeed, skillMap);

  const skillRows: SkillRow[] = skillsToSeed.map((s) => ({
    code: s.code,
    strand_code: s.strand_code,
    competency_code: s.competency_code,
    name: s.name,
    age_min: s.age_min,
    age_max: s.age_max,
    difficulty: s.difficulty,
    thinking_processes: s.thinking_processes.filter(isThinkingProcess),
    tier: s.tier,
    prerequisites: s.prerequisites.map((pCode) => ({
      prerequisite_code: pCode,
    })),
    learning_objectives: s.learning_objectives.map((lo) => ({
      code: lo.code,
      behaviour: lo.behaviour,
      observable_criteria: lo.observable_criteria,
      position: lo.position,
    })),
  }));

  const tree = buildSkillTree(skillRows);
  assertDag(tree);
}
