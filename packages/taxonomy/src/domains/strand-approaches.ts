import {
  LEARNING_APPROACHES,
  type LearningApproach,
} from "@mindkid/shared/client";
import { parseTaxonomyKey, type StrandKey } from "./keys.js";

/**
 * Tag `learning-approaches` mặc định theo strand (spec `learning-approaches`: mỗi skill gắn
 * 1-3 tag). Skill legacy (443, `packages/content/src/skills`) chưa khai tag riêng, nên tag
 * của chúng SUY từ strand mới theo bảng này; skill khung (`foundation-skills.ts`) và lesson
 * khai tag riêng.
 *
 * Quy tắc gán:
 * - Tag đầu tiên là tag chủ đạo của strand (dùng cho luật đa dạng gợi ý).
 * - Mỗi strand bắt buộc có đúng một dòng, 1-3 tag hợp lệ, không trùng.
 * - Suy theo strand là mặc định giai đoạn đầu; skill nào cần tag khác thì khai riêng khi
 *   skill đó được soạn lại theo hợp đồng mới. Chuyên gia duyệt cùng task 1.2.
 */
export const STRAND_DEFAULT_APPROACHES: Readonly<
  Record<StrandKey, readonly LearningApproach[]>
> = {
  "physical.gross-motor": ["playfulness", "persistence"],
  "physical.fine-motor": ["persistence", "creativity"],
  "physical.body-awareness": ["curiosity", "playfulness"],
  "physical.health-wellbeing": ["curiosity", "initiative"],
  "cognition.reasoning": ["curiosity", "persistence"],
  "cognition.executive-function": ["persistence", "initiative"],
  "cognition.attention-memory": ["persistence", "curiosity"],
  "cognition.problem-solving": ["persistence", "initiative", "creativity"],
  "cognition.spatial": ["curiosity", "persistence"],
  "mathematics.counting": ["curiosity", "playfulness"],
  "mathematics.operations": ["persistence", "curiosity"],
  "mathematics.measurement": ["curiosity", "initiative"],
  "mathematics.shapes-space": ["curiosity", "creativity"],
  "mathematics.patterns": ["curiosity", "creativity"],
  "mathematics.data-sorting": ["curiosity", "initiative"],
  "language.listening": ["curiosity", "collaboration"],
  "language.speaking": ["initiative", "collaboration"],
  "language.phonological-awareness": ["playfulness", "curiosity"],
  "language.pre-reading": ["curiosity", "persistence"],
  "language.pre-writing": ["persistence", "creativity"],
  "language.storytelling": ["creativity", "collaboration"],
  "arts.drawing-painting": ["creativity", "initiative"],
  "arts.music": ["playfulness", "creativity"],
  "arts.dance-movement": ["playfulness", "creativity"],
  "arts.pretend-drama": ["creativity", "collaboration"],
  "arts.crafts-construction": ["creativity", "persistence"],
  "discovery.science": ["curiosity", "initiative"],
  "discovery.nature": ["curiosity", "initiative"],
  "discovery.community-culture": ["curiosity", "collaboration"],
  "discovery.technology": ["curiosity", "creativity"],
  "social-emotional.self-awareness": ["initiative", "curiosity"],
  "social-emotional.self-regulation": ["persistence", "playfulness"],
  "social-emotional.empathy-relationships": ["collaboration", "curiosity"],
  "social-emotional.safety-boundaries": ["initiative", "curiosity"],
  "social-emotional.identity-belonging": ["curiosity", "collaboration"],
  "life-skills.self-care": ["initiative", "persistence"],
  "life-skills.practical-life": ["initiative", "collaboration"],
  "life-skills.routines-transitions": ["persistence", "initiative"],
};

/** Bảng tag theo strand dạng thô (bảng thật hoặc fixture của cổng). */
export type StrandApproachTable = Readonly<Record<string, readonly string[]>>;

function strandKeyOf(skillKey: string): StrandKey | null {
  const parsed = parseTaxonomyKey(skillKey);
  return parsed.ok && parsed.level === "skill" ? parsed.strandKey : null;
}

/** Tag mặc định của một skill theo strand của nó; `null` nếu khóa sai hoặc strand chưa có dòng. */
export function defaultApproachesForSkill(
  skillKey: string
): readonly LearningApproach[] | null {
  const strandKey = strandKeyOf(skillKey);
  return strandKey === null
    ? null
    : (STRAND_DEFAULT_APPROACHES[strandKey] ?? null);
}

export interface ApproachViolation {
  readonly key: string;
  readonly detail: string;
}

/** Kiểm một danh sách tag: 1-3 tag, thuộc `LEARNING_APPROACHES`, không trùng. */
export function approachTagIssues(tags: readonly string[]): string[] {
  const issues: string[] = [];
  if (tags.length < 1 || tags.length > 3) {
    issues.push(`có ${tags.length} tag, cần 1-3`);
  }
  if (new Set(tags).size !== tags.length) {
    issues.push("tag bị trùng");
  }
  for (const tag of tags) {
    if (!LEARNING_APPROACHES.some((a) => a === tag)) {
      issues.push(`tag "${tag}" không thuộc learning-approaches`);
    }
  }
  return issues;
}

/** Mọi skill trong danh sách phải suy được 1-3 tag hợp lệ từ bảng strand. */
export function checkSkillApproaches(
  skillKeys: readonly string[],
  table: StrandApproachTable = STRAND_DEFAULT_APPROACHES
): ApproachViolation[] {
  const violations: ApproachViolation[] = [];
  for (const key of skillKeys) {
    const strandKey = strandKeyOf(key);
    const tags = strandKey === null ? undefined : table[strandKey];
    if (tags === undefined) {
      violations.push({ key, detail: "không suy được tag từ strand" });
      continue;
    }
    for (const detail of approachTagIssues(tags)) {
      violations.push({ key, detail });
    }
  }
  return violations;
}
