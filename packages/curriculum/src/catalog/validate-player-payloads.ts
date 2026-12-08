import type { CatalogValidationIssue } from "#src/catalog/validation-issue";
import type {
  Activity,
  GridCoord,
  StoryRhymeActivity,
  ThinkPlayActivity,
  ThinkPlayGridConfig,
  ThinkPlayItem,
} from "#src/schema/activity";
import type { AgeStageDefinition } from "#src/schema/registry";

function checkUniqueStringKeys(
  keys: readonly string[],
  pathPrefix: string,
  fieldName: string,
  contextLabel: string,
  issues: CatalogValidationIssue[]
): void {
  const seen = new Set<string>();
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (!key) {
      continue;
    }
    if (seen.has(key)) {
      issues.push({
        code: "DUPLICATE_KEY",
        path: `${pathPrefix}[${i}].${fieldName}`,
        message: `Trùng ${fieldName} "${key}" trong ${contextLabel}`,
      });
    } else {
      seen.add(key);
    }
  }
}

export function validateStoryRhymePayload(
  activity: StoryRhymeActivity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  const { pages, emotion_choices: emotionChoices } = activity.payload;
  checkUniqueStringKeys(
    pages.map((page) => page.page_key),
    `${basePath}.payload.pages`,
    "page_key",
    `story-rhyme "${activity.key}"`,
    issues
  );

  for (let p = 0; p < pages.length; p++) {
    const page = pages[p];
    if (!page?.hotspots) {
      continue;
    }
    checkUniqueStringKeys(
      page.hotspots.map((hotspot) => hotspot.hotspot_key),
      `${basePath}.payload.pages[${p}].hotspots`,
      "hotspot_key",
      `trang "${page.page_key}" của "${activity.key}"`,
      issues
    );
  }

  if (emotionChoices) {
    checkUniqueStringKeys(
      emotionChoices.map((choice) => choice.choice_key),
      `${basePath}.payload.emotion_choices`,
      "choice_key",
      `emotion_choices của "${activity.key}"`,
      issues
    );
  }
}

function validateSymmetricItemPairs(
  items: readonly ThinkPlayItem[],
  basePath: string,
  templateLabel: string,
  issues: CatalogValidationIssue[]
): void {
  if (items.length < 2 || items.length % 2 !== 0) {
    issues.push({
      code: "INVALID_THINK_PLAY_PAIRS",
      path: `${basePath}.payload.items`,
      message: `Mẫu ${templateLabel} cần số lượng item chẵn (>= 2), hiện có ${items.length}`,
    });
  }

  const itemByKey = new Map<string, ThinkPlayItem>(
    items.map((item) => [item.item_key, item])
  );

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item) {
      continue;
    }
    if (!item.match_key || item.match_key === item.item_key) {
      issues.push({
        code: "INVALID_THINK_PLAY_PAIRS",
        path: `${basePath}.payload.items[${i}].match_key`,
        message: `Item "${item.item_key}" trong ${templateLabel} phải trỏ match_key tới một item khác`,
      });
      continue;
    }
    const partner = itemByKey.get(item.match_key);
    if (!partner || partner.match_key !== item.item_key) {
      issues.push({
        code: "INVALID_THINK_PLAY_PAIRS",
        path: `${basePath}.payload.items[${i}].match_key`,
        message: `Cặp match_key của "${item.item_key}" -> "${item.match_key}" không đối xứng`,
      });
    }
  }
}

function validateSortGroupsItems(
  items: readonly ThinkPlayItem[],
  basePath: string,
  stage: AgeStageDefinition | undefined,
  issues: CatalogValidationIssue[]
): void {
  const groups = new Set<string>();
  for (let i = 0; i < items.length; i++) {
    const groupValue = items[i]?.group?.trim();
    if (!groupValue) {
      issues.push({
        code: "INVALID_THINK_PLAY_GROUPS",
        path: `${basePath}.payload.items[${i}].group`,
        message: "Mọi item trong sort-groups phải khai báo group khác rỗng",
      });
      continue;
    }
    groups.add(groupValue);
  }

  if (groups.size < 2) {
    issues.push({
      code: "INVALID_THINK_PLAY_GROUPS",
      path: `${basePath}.payload.items`,
      message: "Mẫu sort-groups phải có ít nhất 2 nhóm phân loại khác nhau",
    });
  }

  // Số giỏ là vật thể trên màn hình; tiêu chí phân loại đo bằng cognitive_load.criteria_count.
  if (stage && groups.size > stage.max_objects) {
    issues.push({
      code: "COGNITIVE_CEILING_EXCEEDED",
      path: `${basePath}.payload.items`,
      message: `Số nhóm phân loại (${groups.size}) vượt trần vật thể ${stage.max_objects} của nấc "${stage.key}"`,
    });
  }
}

function validateSequencePatternItems(
  items: readonly ThinkPlayItem[],
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  const seenIndices = new Set<number>();
  for (let i = 0; i < items.length; i++) {
    const orderIndex = items[i]?.order_index;
    if (
      orderIndex === undefined ||
      orderIndex < 0 ||
      orderIndex >= items.length ||
      seenIndices.has(orderIndex)
    ) {
      issues.push({
        code: "INVALID_THINK_PLAY_SEQUENCE",
        path: `${basePath}.payload.items[${i}].order_index`,
        message: `order_index phải tạo thành hoán vị chuẩn từ 0 đến ${items.length - 1}`,
      });
      continue;
    }
    seenIndices.add(orderIndex);
  }
}

function isWithinGrid(coord: GridCoord, grid: ThinkPlayGridConfig): boolean {
  return (
    coord.row >= 0 &&
    coord.row < grid.rows &&
    coord.col >= 0 &&
    coord.col < grid.cols
  );
}

function isSameCoord(a: GridCoord, b: GridCoord): boolean {
  return a.row === b.row && a.col === b.col;
}

function validateGridCommandConfig(
  grid: ThinkPlayGridConfig | undefined,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  if (!grid) {
    issues.push({
      code: "INVALID_THINK_PLAY_GRID",
      path: `${basePath}.payload.grid`,
      message: "Mẫu grid-command bắt buộc khai báo cấu hình payload.grid",
    });
    return;
  }

  const issueCountBefore = issues.length;
  if (!(isWithinGrid(grid.start, grid) && isWithinGrid(grid.goal, grid))) {
    issues.push({
      code: "INVALID_THINK_PLAY_GRID",
      path: `${basePath}.payload.grid`,
      message: "Tọa độ start và goal phải nằm trong phạm vi lưới rows x cols",
    });
  }

  if (isSameCoord(grid.start, grid.goal)) {
    issues.push({
      code: "INVALID_THINK_PLAY_GRID",
      path: `${basePath}.payload.grid.goal`,
      message: "Tọa độ start và goal trong grid-command không được trùng nhau",
    });
  }

  for (let i = 0; i < grid.obstacles.length; i++) {
    const obstacle = grid.obstacles[i];
    if (!obstacle) {
      continue;
    }
    if (
      !isWithinGrid(obstacle, grid) ||
      isSameCoord(obstacle, grid.start) ||
      isSameCoord(obstacle, grid.goal)
    ) {
      issues.push({
        code: "INVALID_THINK_PLAY_GRID",
        path: `${basePath}.payload.grid.obstacles[${i}]`,
        message:
          "Chướng ngại vật phải nằm trong lưới và không trùng start hoặc goal",
      });
    }
  }

  if (issues.length === issueCountBefore) {
    validateGridSolvable(grid, basePath, issues);
  }
}

const GRID_STEPS: readonly GridCoord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

function shortestGridPath(grid: ThinkPlayGridConfig): number | undefined {
  const blocked = new Set<string>(
    grid.obstacles.map((o) => `${o.row},${o.col}`)
  );
  const visited = new Set<string>([`${grid.start.row},${grid.start.col}`]);
  let frontier: GridCoord[] = [grid.start];
  for (let distance = 0; frontier.length > 0; distance++) {
    const next: GridCoord[] = [];
    for (const cell of frontier) {
      if (isSameCoord(cell, grid.goal)) {
        return distance;
      }
      for (const step of GRID_STEPS) {
        const candidate: GridCoord = {
          row: cell.row + step.row,
          col: cell.col + step.col,
        };
        const id = `${candidate.row},${candidate.col}`;
        if (
          isWithinGrid(candidate, grid) &&
          !blocked.has(id) &&
          !visited.has(id)
        ) {
          visited.add(id);
          next.push(candidate);
        }
      }
    }
    frontier = next;
  }
  return undefined;
}

function validateGridSolvable(
  grid: ThinkPlayGridConfig,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  const shortest = shortestGridPath(grid);
  if (shortest === undefined) {
    issues.push({
      code: "INVALID_THINK_PLAY_GRID",
      path: `${basePath}.payload.grid`,
      message: "Không có đường đi từ start tới goal quanh các chướng ngại vật",
    });
    return;
  }
  if (shortest > grid.max_commands) {
    issues.push({
      code: "INVALID_THINK_PLAY_GRID",
      path: `${basePath}.payload.grid.max_commands`,
      message: `Đường ngắn nhất cần ${shortest} bước, vượt max_commands = ${grid.max_commands}`,
    });
  }
}

export function validateThinkPlayPayload(
  activity: ThinkPlayActivity,
  basePath: string,
  stage: AgeStageDefinition | undefined,
  issues: CatalogValidationIssue[]
): void {
  const { items, template, grid } = activity.payload;

  checkUniqueStringKeys(
    items.map((item) => item.item_key),
    `${basePath}.payload.items`,
    "item_key",
    `think-play "${activity.key}"`,
    issues
  );

  // memory-cards không khai match_key: mỗi item hiển thị thành 2 thẻ.
  const duplicatesCards =
    template === "memory-cards" &&
    !items.some((item) => item.match_key !== undefined);
  const visibleObjects = duplicatesCards ? items.length * 2 : items.length;
  if (stage && visibleObjects > stage.max_objects) {
    issues.push({
      code: "COGNITIVE_CEILING_EXCEEDED",
      path: `${basePath}.payload.items`,
      message: `Số vật thể hiển thị (${visibleObjects}) vượt trần vật thể ${stage.max_objects} của nấc "${stage.key}"`,
    });
  }

  switch (template) {
    case "pick":
      if (!items.some((item) => item.is_target === true)) {
        issues.push({
          code: "INVALID_THINK_PLAY_PICK",
          path: `${basePath}.payload.items`,
          message: "Mẫu pick phải có ít nhất 1 item đặt is_target === true",
        });
      }
      break;
    case "pair-match":
      validateSymmetricItemPairs(items, basePath, "pair-match", issues);
      break;
    case "sort-groups":
      validateSortGroupsItems(items, basePath, stage, issues);
      break;
    case "sequence-pattern":
      validateSequencePatternItems(items, basePath, issues);
      break;
    case "memory-cards":
      if (items.some((item) => item.match_key !== undefined)) {
        validateSymmetricItemPairs(items, basePath, "memory-cards", issues);
      } else if (items.length < 2) {
        issues.push({
          code: "INVALID_THINK_PLAY_MEMORY",
          path: `${basePath}.payload.items`,
          message: "Mẫu memory-cards cần ít nhất 2 item",
        });
      }
      break;
    case "shape-puzzle":
      if (items.length < 2) {
        issues.push({
          code: "INVALID_THINK_PLAY_PUZZLE",
          path: `${basePath}.payload.items`,
          message: "Mẫu shape-puzzle cần ít nhất 2 mảnh ghép",
        });
      }
      checkUniqueStringKeys(
        items.map((item) => item.fallback.svg_shape),
        `${basePath}.payload.items`,
        "fallback.svg_shape",
        `shape-puzzle "${activity.key}" (mỗi mảnh cần hình bóng khác nhau)`,
        issues
      );
      break;
    case "grid-command":
      validateGridCommandConfig(grid, basePath, issues);
      break;
    default:
      break;
  }
}

export function validatePlayerActivityPayloads(
  activity: Activity,
  basePath: string,
  stage: AgeStageDefinition | undefined,
  issues: CatalogValidationIssue[]
): void {
  if (activity.kind === "story-rhyme") {
    validateStoryRhymePayload(activity, basePath, issues);
  } else if (activity.kind === "think-play") {
    validateThinkPlayPayload(activity, basePath, stage, issues);
  }
}
