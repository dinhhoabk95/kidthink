import fs from "node:fs";
import path from "node:path";
import { SKILL_IDENTITIES } from "@mindkid/content";
import type { SkillProgressionTier } from "@mindkid/shared";

export interface ParsedSkill {
  code: string;
  strand_code: string;
  competency_code: string;
  name: string;
  age_min: number;
  age_max: number;
  difficulty: number;
  thinking_processes: string[];
  tier: SkillProgressionTier;
  prerequisites: string[];
  learning_objectives: {
    code: string;
    behaviour: string;
    observable_criteria: string;
    position: number;
  }[];
}

const COMPETENCY_FILES = [
  "c1-mathematical-thinking.md",
  "c2-spatial-thinking.md",
  "c3-logical-thinking.md",
  "c4-observation-thinking.md",
  "c5-language-thinking.md",
  "c6-executive-function.md",
];

const SKILL_CODE_REGEX = /^C[1-6]\.[A-Z]{2,5}\.\d{2}$/;
const STRAND_HEADER_REGEX = /^##\s+(C[1-6]\.[A-Z]{2,5})\s+—/;
const AGE_RANGE_SPLIT_REGEX = /[–-]/;
const PREREQ_SPLIT_REGEX = /[·,]/;

function parseAgeRange(ageStr: string): { age_min: number; age_max: number } {
  if (ageStr.includes("–") || ageStr.includes("-")) {
    const parts = ageStr
      .split(AGE_RANGE_SPLIT_REGEX)
      .map((p) => Number.parseInt(p.trim(), 10));
    const min = parts[0] || 3;
    const max = parts[1] || min;
    return { age_min: min, age_max: max };
  }
  const age = Number.parseInt(ageStr, 10) || 3;
  return { age_min: age, age_max: age };
}

function parsePrereqs(prereqStr: string): string[] {
  if (prereqStr === "—" || !prereqStr) {
    return [];
  }
  return prereqStr
    .split(PREREQ_SPLIT_REGEX)
    .map((p) => p.trim())
    .filter((p) => p.startsWith("C"));
}

function parseThinkingProcesses(thinkingStr: string): string[] {
  const matches = (thinkingStr.match(/`([^`]+)`/g) ?? []).map((t) =>
    t.replace(/`/g, "")
  );
  return matches.length > 0 ? matches : ["observe"];
}

function generateDefaultLOs(code: string, name: string) {
  return [
    {
      code: `LO-${code}-01`,
      behaviour: `Nhận biết và thực hành ${name} ở mức cơ bản`,
      observable_criteria:
        "Trẻ thực hiện đúng không qua gợi ý trong 3 lần thử liên tiếp.",
      position: 1,
    },
    {
      code: `LO-${code}-02`,
      behaviour: `Vận dụng ${name} trong môi trường tương tác`,
      observable_criteria:
        "Trẻ hoàn thành thử thách độc lập trong vòng 2 phút.",
      position: 2,
    },
    {
      code: `LO-${code}-03`,
      behaviour: `Giải quyết vấn đề nâng cao liên quan tới ${name}`,
      observable_criteria:
        "Trẻ trả lời chính xác câu hỏi phân loại/suy luận liên quan.",
      position: 3,
    },
  ];
}

function extractTableCells(line: string): string[] | null {
  if (!(line.startsWith("|") && line.includes("C")) || line.includes("Code")) {
    return null;
  }
  const cells = line
    .split("|")
    .map((c) => c.trim())
    .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
  return cells.length >= 6 ? cells : null;
}

/**
 * Bậc tiến triển trong strand — cột 7 của bảng kỹ năng.
 *
 * Cột này thay cho `Status` cũ. `Status` viết tay đã chết: seeder ghi cứng
 * `"seeded"` cho mọi hàng, còn markdown thì ghi 96 kỹ năng là `chờ` trong khi
 * cả 96 đều đã có ≥10 game level thật. Bậc thì suy được và dùng được.
 */
function parseSkillTier(tierStr: string): SkillProgressionTier {
  const token = tierStr.trim().toLowerCase();
  if (token === "a" || token === "advanced") {
    return "advanced";
  }
  if (token === "c" || token === "core") {
    return "core";
  }
  return "basic";
}

function parseSkillTableRow(
  line: string,
  currentStrandCode: string,
  currentCompCode: string
): ParsedSkill | null {
  const cells = extractTableCells(line);
  if (!cells) {
    return null;
  }

  const code = cells[0];
  const name = cells[1];
  if (!(code && name && SKILL_CODE_REGEX.test(code))) {
    return null;
  }

  const { age_min, age_max } = parseAgeRange(cells[2] ?? "");
  const difficulty = Number.parseInt(cells[3] ?? "", 10) || 1;
  const prerequisites = parsePrereqs(cells[4] ?? "");
  const thinking_processes = parseThinkingProcesses(cells[5] ?? "");
  const tier = parseSkillTier(cells[6] ?? "");

  return {
    code,
    strand_code: currentStrandCode || code.slice(0, code.lastIndexOf(".")),
    competency_code: currentCompCode || (code.split(".")[0] ?? ""),
    name,
    age_min,
    age_max,
    difficulty,
    thinking_processes,
    tier,
    prerequisites,
    learning_objectives: generateDefaultLOs(code, name),
  };
}

function resolveTaxonomyDocsDir(docsDir: string): string {
  const resolvedDir = path.isAbsolute(docsDir)
    ? docsDir
    : path.resolve(process.cwd(), docsDir);

  const firstCompFile = COMPETENCY_FILES[0];
  if (firstCompFile && fs.existsSync(path.join(resolvedDir, firstCompFile))) {
    return resolvedDir;
  }

  let curr = process.cwd();
  for (let i = 0; i < 4; i++) {
    const candidate = path.resolve(curr, "docs/taxonomy");
    if (firstCompFile && fs.existsSync(path.join(candidate, firstCompFile))) {
      return candidate;
    }
    const parent = path.dirname(curr);
    if (parent === curr) {
      break;
    }
    curr = parent;
  }
  return resolvedDir;
}

/**
 * Parses markdown files in `docs/taxonomy/` to extract all skills & LOs.
 */
export function parseTaxonomyDocs(docsDir = "docs/taxonomy"): ParsedSkill[] {
  const parsedSkills: ParsedSkill[] = [];
  const resolvedDir = resolveTaxonomyDocsDir(docsDir);

  for (const filename of COMPETENCY_FILES) {
    const filePath = path.join(resolvedDir, filename);
    if (!fs.existsSync(filePath)) {
      continue;
    }

    const content = fs.readFileSync(filePath, "utf-8");
    const lines = content.split("\n");

    let currentStrandCode = "";
    let currentCompCode = "";

    for (const rawLine of lines) {
      const line = rawLine.trim();

      const strandMatch = line.match(STRAND_HEADER_REGEX);
      if (strandMatch) {
        currentStrandCode = strandMatch[1] ?? "";
        currentCompCode = currentStrandCode.split(".")[0] ?? "";
        continue;
      }

      const parsedSkill = parseSkillTableRow(
        line,
        currentStrandCode,
        currentCompCode
      );
      if (parsedSkill) {
        parsedSkills.push(parsedSkill);
      }
    }
  }

  return parsedSkills;
}

/**
 * Loads all 408 skills directly from TypeScript SkillIdentities (Task #208 / Q2).
 */
export function getAllTaxonomySkills(): ParsedSkill[] {
  return Object.values(SKILL_IDENTITIES).map((s) => ({
    code: s.code,
    strand_code: s.strand_code,
    competency_code: s.competency_code,
    name: s.name,
    age_min: s.age_min,
    age_max: s.age_max,
    difficulty: s.difficulty,
    thinking_processes: [...s.thinking_processes],
    tier: s.tier,
    prerequisites: [...s.prerequisites],
    learning_objectives: s.learning_objectives
      ? [...s.learning_objectives]
      : generateDefaultLOs(s.code, s.name),
  }));
}
