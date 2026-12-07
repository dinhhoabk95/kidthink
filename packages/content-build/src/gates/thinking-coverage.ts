/**
 * Thinking Coverage Matrix Library & CLI Gate (BR-TCM-01..11, BR-TGB-03, BR-TCL-04).
 * Spec: docs/specs/08-quality/thinking-coverage-matrix.md
 *
 * Rules:
 * - BR-TCM-01: Closed vocabulary check across what, thinking, mechanic, theme.
 * - BR-TCM-02: Negative test support for fabricated tags.
 * - BR-TCM-03: Published-only accounting.
 * - BR-TCM-04: Competency x AgeBand coverage floor (>= 6 game levels / cell).
 * - BR-TCM-05: Mechanic diversity floor (>= 2 mechanics / cell).
 * - BR-TCM-06: Thinking process catalog floor (>= 5 items / tag, warns in P3, blocks in P4).
 * - BR-TCM-07: Balance ratio (max / min <= 3, warns in P3, blocks in P4).
 * - BR-TCM-08: Publish drops = error, archive drops = warning.
 * - BR-TCM-09: Report missing cells and counts explicitly, NO percentage.
 * - BR-TCM-10: Catalog measurement only, distinct from pedagogical evidence.
 * - BR-TCM-11: Configurable thresholds via external JSON config.
 */

/* biome-ignore-all lint/performance/useTopLevelRegex: script runs once, regex perf irrelevant */
/* biome-ignore-all lint/complexity/noExcessiveCognitiveComplexity: script logic */

import {
  AGE_BANDS,
  type AgeBand,
  CANONICAL_THEME_CODES,
} from "@mindkid/shared";

export interface ThinkingCoverageConfig {
  phase: "P3" | "P4";
  gameLevelPerCellFloor: number;
  mechanicPerCellFloor: number;
  thinkingTagFloor: number;
  balanceRatioCeiling: number;
  activeCompetencies?: string[];
  activeAgeBands?: AgeBand[];
  enforceFloors?: boolean;
}

export const DEFAULT_CONFIG: ThinkingCoverageConfig = {
  phase: "P3",
  gameLevelPerCellFloor: 6,
  mechanicPerCellFloor: 2,
  thinkingTagFloor: 5,
  balanceRatioCeiling: 3,
  activeCompetencies: ["C1", "C2", "C3", "C4", "C5", "C6"],
  activeAgeBands: [...AGE_BANDS],
  enforceFloors: false,
};

export const CANONICAL_WHAT_TAGS = new Set([
  // Spec codes
  "number",
  "quantity",
  "geometry",
  "space",
  "pattern",
  "colour",
  "size",
  "category",
  "sequence",
  "time",
  "money",
  "rule",
  "letter",
  "sound",
  // DB seed-master abbreviations
  "cnt",
  "cmp",
  "ops",
  "shp",
  "spt",
  "msr",
  "pat",
  "cls",
  "log",
  "mem",
  "voc",
  "lst",
  "flw",
  "fnc",
]);

/**
 * Trục `thinking` — đúng 12 giá trị của content-tagging.md §7.1, không hơn.
 *
 * BR-TCM-01 nói từ vựng đóng thật. Danh sách này từng có thêm 12 "DB seed-master
 * abbreviation" (`visual`, `analytical`, `inhibitory`, …) được thêm vào để seed đang
 * lệch đi qua được cổng — đúng thứ AGENTS.md cấm ("không nới rule chỉ để code hiện tại
 * qua được cổng"). Nới như vậy làm ma trận phủ đo một trục không tồn tại trong spec.
 */
export const CANONICAL_THINKING_TAGS = new Set([
  "observe",
  "compare",
  "sort",
  "match",
  "sequence",
  "infer",
  "predict",
  "plan",
  "recall",
  "inhibit",
  "shift",
  "count",
]);

/**
 * Trục `mechanic` — suy ra từ `game_templates.mechanic`, không nhập tay
 * (content-tagging.md §7.1). Danh sách này phải khớp từng cái một với `mechanic` của
 * mọi template trong registry (38 khuôn GT-000..GT-037);
 * `packages/content-build/tests/gates/thinking-coverage.test.ts` khẳng định điều đó,
 * nên thêm template mới mà quên đăng ký ở đây sẽ làm test đỏ.
 */
export const CANONICAL_MECHANIC_TAGS = new Set([
  "tap-select",
  "tap-select-multi",
  "drag-to-container",
  "sort-groups",
  "pair-match",
  "sequence-order",
  "number-bond",
  "drag-to-slot",
  "clue-deduction",
  "substitution",
  "matrix-choice",
  "flash-recall",
  "maze-route",
  "balance-scale",
  "sudoku-mini",
  "clock-hands",
  "block-stack",
  "listen-respond",
  "rotate-transform",
  "memory-flip",
  "mirror-complete",
  "hidden-object",
  "construct",
  "trace-path",
  "spot-difference",
  "go-nogo",
  "rule-switch",
  "tap-count",
  "remove-from-set",
  "measure-with-unit",
  "coin-compose",
  "pour-quantity",
  "weave-grid",
  "beat-sequence",
  "command-sequence",
  "free-create",
  "concept-intro",
  "symbol-hunt",
]);

export const CANONICAL_THEME_TAGS = new Set(CANONICAL_THEME_CODES);

export const CLOSED_TAG_VOCABULARY = {
  what: CANONICAL_WHAT_TAGS,
  thinking: CANONICAL_THINKING_TAGS,
  mechanic: CANONICAL_MECHANIC_TAGS,
  theme: CANONICAL_THEME_TAGS,
} as const;

export interface ContentItem {
  id?: number | string;
  code: string;
  kind: "game_level";
  status: "draft" | "in_review" | "approved" | "published" | "archived";
  competencyCode: string;
  ageBand: AgeBand;
  templateCode?: string;
  mechanicCode?: string;
  whatTags?: string[];
  thinkingTags?: string[];
  themeTag?: string;
  origin?: "human" | "ai_assisted";
}

export interface CellCoverage {
  count: number;
  mechanics: string[];
  nonBasicCount: number;
}

export interface Violation {
  ruleId: string;
  type: "error" | "warning";
  message: string;
  cell?: string;
  expected?: number;
  actual?: number;
  missing?: number;
}

export interface CoverageMatrixResult {
  competencyMatrix: Record<string, Record<string, CellCoverage>>;
  thinkingMatrix: Record<string, number>;
  balanceRatio: {
    maxCompetency: string;
    minCompetency: string;
    maxCount: number;
    minCount: number;
    ratio: number;
  };
  totalPublished: number;
  violations: Violation[];
  passed: boolean;
}

/**
 * Validates a single tag or tag list against closed vocabulary (BR-TCM-01).
 */
export function validateTagVocabulary(
  tags: string[],
  axis: "what" | "thinking" | "mechanic" | "theme"
): { valid: boolean; invalidTags: string[] } {
  const allowedSet = CLOSED_TAG_VOCABULARY[axis];
  const invalidTags = tags.filter((t) => !allowedSet.has(t));
  return {
    valid: invalidTags.length === 0,
    invalidTags,
  };
}

const BASIC_TEMPLATE_CODES: ReadonlySet<string> = new Set([
  "GT-001",
  "GT-002",
  "GT-003",
  "GT-004",
  "GT-005",
  "GT-006",
  "GT-007",
  "GT-008",
]);

function checkTagAxis(
  code: string,
  tags: string[] | undefined,
  axis: "what" | "thinking" | "mechanic" | "theme",
  label: string,
  violations: Violation[]
): void {
  if (!tags) {
    return;
  }
  const { valid, invalidTags } = validateTagVocabulary(tags, axis);
  if (!valid) {
    violations.push({
      ruleId: "BR-TCM-01",
      type: "error",
      message: `Item "${code}" chứa ${label} ngoài từ vựng đóng: ${invalidTags.join(", ")}`,
    });
  }
}

function validateItemTagVocabularies(
  items: ContentItem[],
  violations: Violation[]
): void {
  for (const item of items) {
    checkTagAxis(item.code, item.whatTags, "what", "what_tags", violations);
    checkTagAxis(
      item.code,
      item.thinkingTags,
      "thinking",
      "thinking_tags",
      violations
    );
    checkTagAxis(
      item.code,
      item.mechanicCode ? [item.mechanicCode] : undefined,
      "mechanic",
      "mechanic",
      violations
    );
    checkTagAxis(
      item.code,
      item.themeTag ? [item.themeTag] : undefined,
      "theme",
      "theme_tag",
      violations
    );
  }
}

function populateCoverageMatrices(
  publishedLevels: ContentItem[],
  competencyMatrix: Record<string, Record<string, CellCoverage>>,
  thinkingMatrix: Record<string, number>
): void {
  for (const item of publishedLevels) {
    const cell = competencyMatrix[item.competencyCode]?.[item.ageBand];
    if (cell) {
      cell.count++;
      if (item.mechanicCode && !cell.mechanics.includes(item.mechanicCode)) {
        cell.mechanics.push(item.mechanicCode);
      }
      if (item.templateCode && !BASIC_TEMPLATE_CODES.has(item.templateCode)) {
        cell.nonBasicCount++;
      }
    }
    if (item.thinkingTags) {
      for (const t of item.thinkingTags) {
        if (thinkingMatrix[t] !== undefined) {
          thinkingMatrix[t]++;
        }
      }
    }
  }
}

function evaluateCellFloors(
  competencies: string[],
  ageBands: AgeBand[],
  competencyMatrix: Record<string, Record<string, CellCoverage>>,
  config: ThinkingCoverageConfig,
  violations: Violation[]
): void {
  for (const c of competencies) {
    for (const b of ageBands) {
      const cell = competencyMatrix[c]?.[b];
      if (!cell) {
        continue;
      }
      if (cell.count < config.gameLevelPerCellFloor) {
        const missing = config.gameLevelPerCellFloor - cell.count;
        violations.push({
          ruleId: "BR-TCM-04",
          type: config.enforceFloors ? "error" : "warning",
          message: `Ô ${c} ${b} có ${cell.count} game level (thiếu ${missing})`,
          cell: `${c} ${b}`,
          expected: config.gameLevelPerCellFloor,
          actual: cell.count,
          missing,
        });
      }
      if (cell.mechanics.length < config.mechanicPerCellFloor) {
        const missing = config.mechanicPerCellFloor - cell.mechanics.length;
        violations.push({
          ruleId: "BR-TCM-05",
          type: config.enforceFloors ? "error" : "warning",
          message: `Ô ${c} ${b} có ${cell.mechanics.length} mechanic (${cell.mechanics.join(", ") || "none"}), thiếu ${missing} cơ chế đa dạng (sàn ${config.mechanicPerCellFloor})`,
          cell: `${c} ${b}`,
          expected: config.mechanicPerCellFloor,
          actual: cell.mechanics.length,
          missing,
        });
      }
      if (cell.nonBasicCount < 1) {
        violations.push({
          ruleId: "BR-TCL-04",
          type: "error",
          message: `Ô ${c} ${b} không có level nào ngoài rổ cơ bản GT-001..GT-008 (BR-TCL-04)`,
          cell: `${c} ${b}`,
          expected: 1,
          actual: cell.nonBasicCount,
          missing: 1,
        });
      }
    }
  }
}

function evaluateThinkingTagFloors(
  thinkingMatrix: Record<string, number>,
  config: ThinkingCoverageConfig,
  violations: Violation[]
): void {
  for (const [tag, count] of Object.entries(thinkingMatrix)) {
    const floor = config.thinkingTagFloor;
    if (count >= floor) {
      continue;
    }
    const missing = floor - count;
    const isBlocking = config.phase === "P4" && config.enforceFloors;
    violations.push({
      ruleId: "BR-TCM-06",
      type: isBlocking ? "error" : "warning",
      message: `Tiến trình tư duy "${tag}" có ${count} game level (thiếu ${missing}${config.phase === "P3" ? ", cảnh báo P3, chặn từ P4" : ""})`,
      cell: tag,
      expected: floor,
      actual: count,
      missing,
    });
  }
}

function evaluateCompetencyBalance(
  competencies: string[],
  ageBands: AgeBand[],
  competencyMatrix: Record<string, Record<string, CellCoverage>>,
  config: ThinkingCoverageConfig,
  violations: Violation[]
): CoverageMatrixResult["balanceRatio"] {
  const totals = competencies.map((c) => ({
    comp: c,
    total: ageBands.reduce(
      (sum, b) => sum + (competencyMatrix[c]?.[b]?.count || 0),
      0
    ),
  }));
  const sorted = [...totals].sort((a, b) => b.total - a.total);
  const maxEntry = sorted[0] ?? { comp: "C1", total: 0 };
  const minEntry = sorted.at(-1) ?? { comp: "C1", total: 0 };

  let ratio = 1;
  if (minEntry.total > 0) {
    ratio = maxEntry.total / minEntry.total;
  } else if (maxEntry.total > 0) {
    ratio = Number.POSITIVE_INFINITY;
  }

  if (ratio > config.balanceRatioCeiling) {
    const isBlocking = config.phase === "P4" && config.enforceFloors;
    violations.push({
      ruleId: "BR-TCM-07",
      type: isBlocking ? "error" : "warning",
      message: `Tỉ lệ cân bằng competency vượt ${config.balanceRatioCeiling} (cao nhất: ${maxEntry.comp}=${maxEntry.total}, thấp nhất: ${minEntry.comp}=${minEntry.total}, ratio: ${ratio.toFixed(2)}${config.phase === "P3" ? ", cảnh báo P3, chặn từ P4" : ""})`,
      expected: config.balanceRatioCeiling,
      actual: ratio,
    });
  }

  return {
    maxCompetency: maxEntry.comp,
    minCompetency: minEntry.comp,
    maxCount: maxEntry.total,
    minCount: minEntry.total,
    ratio: Number.isFinite(ratio) ? ratio : 0,
  };
}

/**
 * Evaluates full thinking coverage matrix over given content items (BR-TCM-01..11).
 */
export function evaluateThinkingCoverage(
  items: ContentItem[],
  config: ThinkingCoverageConfig = DEFAULT_CONFIG
): CoverageMatrixResult {
  const violations: Violation[] = [];
  const competencies = config.activeCompetencies ?? [
    "C1",
    "C2",
    "C3",
    "C4",
    "C5",
    "C6",
  ];
  const ageBands: AgeBand[] = config.activeAgeBands ?? [...AGE_BANDS];

  const competencyMatrix: Record<string, Record<string, CellCoverage>> = {};
  for (const c of competencies) {
    competencyMatrix[c] = {};
    for (const b of ageBands) {
      competencyMatrix[c][b] = { count: 0, mechanics: [], nonBasicCount: 0 };
    }
  }

  const thinkingMatrix: Record<string, number> = {};
  for (const t of CANONICAL_THINKING_TAGS) {
    thinkingMatrix[t] = 0;
  }

  validateItemTagVocabularies(items, violations);

  const publishedLevels = items.filter(
    (i) => i.status === "published" && i.kind === "game_level"
  );
  populateCoverageMatrices(publishedLevels, competencyMatrix, thinkingMatrix);

  evaluateCellFloors(
    competencies,
    ageBands,
    competencyMatrix,
    config,
    violations
  );
  evaluateThinkingTagFloors(thinkingMatrix, config, violations);
  const balanceRatio = evaluateCompetencyBalance(
    competencies,
    ageBands,
    competencyMatrix,
    config,
    violations
  );

  return {
    competencyMatrix,
    thinkingMatrix,
    balanceRatio,
    totalPublished: publishedLevels.length,
    violations,
    passed: !violations.some((v) => v.type === "error"),
  };
}

/**
 * Formats structured plain-text report according to §7.4 & BR-TCM-09 & BR-TCM-10.
 * Invariant: NEVER output a global percentage string (BR-TCM-09).
 */
export function formatCoverageReport(
  result: CoverageMatrixResult,
  config: ThinkingCoverageConfig = DEFAULT_CONFIG
): string {
  const lines: string[] = [];

  lines.push(
    "================================================================================"
  );
  lines.push("[BÁO CÁO PHỦ TRỤC TƯ DUY]");
  lines.push(
    "Đo độ bao phủ catalog nội dung (BR-TCM-10: không dùng làm bằng chứng sư phạm BR-PED-01)"
  );
  lines.push(
    `Phase: ${config.phase} | Sàn game level: ${config.gameLevelPerCellFloor} | Sàn mechanic: ${config.mechanicPerCellFloor} | Sàn thinking: ${config.thinkingTagFloor}`
  );
  lines.push(
    "================================================================================"
  );
  lines.push("");

  lines.push(`Phủ năng lực (sàn ${config.gameLevelPerCellFloor} game level)`);
  const competencies = Object.keys(result.competencyMatrix);
  for (const c of competencies) {
    const row = result.competencyMatrix[c];
    if (!row) {
      continue;
    }
    const parts = Object.entries(row).map(([band, data]) => {
      const diff = config.gameLevelPerCellFloor - data.count;
      const note = diff > 0 ? ` (thiếu ${diff})` : "";
      return `${band}: ${data.count}${note}`;
    });
    lines.push(`  ${c}  ${parts.join("   ")}`);
  }
  lines.push("");

  lines.push(`Đa dạng cơ chế (sàn ${config.mechanicPerCellFloor} mechanic)`);
  for (const c of competencies) {
    const row = result.competencyMatrix[c];
    if (!row) {
      continue;
    }
    for (const [band, data] of Object.entries(row)) {
      if (data.mechanics.length < config.mechanicPerCellFloor) {
        const diff = config.mechanicPerCellFloor - data.mechanics.length;
        lines.push(
          `  ${c}  ${band}: ${data.mechanics.length} mechanic (${data.mechanics.join(", ") || "chưa có"}) ← thiếu ${diff}`
        );
      }
    }
  }
  lines.push("");

  lines.push(
    `Phủ tiến trình tư duy (sàn ${config.thinkingTagFloor}, ${config.phase === "P3" ? "chặn từ P4" : "đang áp dụng"})`
  );
  const thinkingEntries = Object.entries(result.thinkingMatrix);
  const thinkingSummary = thinkingEntries
    .map(([tag, count]) => {
      const diff = config.thinkingTagFloor - count;
      const note = diff > 0 ? ` (thiếu ${diff})` : "";
      return `${tag}: ${count}${note}`;
    })
    .join("   ");
  lines.push(`  ${thinkingSummary}`);
  lines.push("");

  if (result.violations.length > 0) {
    const errors = result.violations.filter((v) => v.type === "error");
    const warnings = result.violations.filter((v) => v.type === "warning");

    if (errors.length > 0) {
      lines.push("❌ VI PHẠM SÀN / TỪ VỰNG (CHẶN PUBLISH / COMMIT):");
      for (const err of errors) {
        lines.push(`  - [${err.ruleId}] ${err.message}`);
      }
      lines.push("");
    }

    if (warnings.length > 0) {
      lines.push("⚠️ CẢNH BÁO TIẾN ĐỘ / SÀN PHASE KẾ TIẾP:");
      for (const warn of warnings) {
        lines.push(`  - [${warn.ruleId}] ${warn.message}`);
      }
      lines.push("");
    }
  } else {
    lines.push("✅ Tất cả các ô và từ vựng đạt chuẩn quy định.");
    lines.push("");
  }

  return lines.join("\n");
}
