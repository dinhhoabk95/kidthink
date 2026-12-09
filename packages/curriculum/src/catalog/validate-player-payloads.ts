import type { CatalogValidationIssue } from "#src/catalog/validation-issue";
import type {
  Activity,
  CreativeLabActivity,
  GridCoord,
  InquiryDialogueActivity,
  LiteracyTraceActivity,
  MilestoneCheckActivity,
  StoryRhymeActivity,
  ThinkPlayActivity,
  ThinkPlayGridConfig,
  ThinkPlayItem,
} from "#src/schema/activity";
import { buildMilestoneSkillKey } from "#src/schema/activity";
import type { AgeStageDefinition } from "#src/schema/registry";

// Sao chép từ `SKILL_KEY_PATTERN` ở packages/shared/src/milestone-observation.ts
// (curriculum không được import @mindkid/shared). Đổi một nơi phải đổi nơi kia.
const MILESTONE_SKILL_SEGMENT = "[a-z]+(?:-[a-z]+)*";
const MILESTONE_SKILL_KEY_PATTERN = new RegExp(
  `^${MILESTONE_SKILL_SEGMENT}(?:\\.${MILESTONE_SKILL_SEGMENT}){2}$`
);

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

const LITERACY_TRACE_AGE_STAGE = "pre-k-5-6";

function checkLiteracyChoices(
  activity: LiteracyTraceActivity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  const { payload } = activity;
  if (payload.mode !== "letter-recognition" && payload.mode !== "tone-mark") {
    return;
  }
  const { choices, target_grapheme: target } = payload;
  const path = `${basePath}.payload.choices`;
  const targets = choices.filter((choice) => choice.is_target);
  if (targets.length !== 1) {
    issues.push({
      code: "INVALID_LITERACY_CHOICES",
      path,
      message: `Mỗi câu hỏi cần đúng 1 lựa chọn is_target, hiện có ${targets.length}`,
    });
  } else if (
    targets[0] &&
    targets[0].grapheme.normalize("NFC") !== target.normalize("NFC")
  ) {
    issues.push({
      code: "INVALID_LITERACY_CHOICES",
      path,
      message: `Lựa chọn đúng "${targets[0].grapheme}" phải trùng target_grapheme "${target}"`,
    });
  }
  checkUniqueStringKeys(
    choices.map((choice) => choice.choice_key),
    path,
    "choice_key",
    `literacy-trace "${activity.key}"`,
    issues
  );
  checkUniqueStringKeys(
    choices.map((choice) => choice.grapheme.normalize("NFC")),
    path,
    "grapheme",
    `literacy-trace "${activity.key}"`,
    issues
  );
}

const TONE_MARKS = /[\u0300\u0301\u0303\u0309\u0323]/g;

function stripTones(text: string): string {
  return text.normalize("NFD").replace(TONE_MARKS, "").normalize("NFC");
}

function checkToneMarkBase(
  activity: LiteracyTraceActivity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  const { payload } = activity;
  if (payload.mode !== "tone-mark") {
    return;
  }
  const base = payload.base_syllable.normalize("NFC");
  payload.choices.forEach((choice, index) => {
    if (stripTones(choice.grapheme) !== base) {
      issues.push({
        code: "INVALID_LITERACY_CHOICES",
        path: `${basePath}.payload.choices[${index}].grapheme`,
        message: `Lựa chọn "${choice.grapheme}" bỏ dấu thanh phải bằng base_syllable "${payload.base_syllable}"`,
      });
    }
  });
}

function checkLiteracyBlend(
  activity: LiteracyTraceActivity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  const { payload } = activity;
  if (payload.mode !== "syllable-blend") {
    return;
  }
  const { blend, distractor_parts: distractors } = payload;
  const path = `${basePath}.payload`;
  if (
    `${blend.onset}${blend.rime}`.normalize("NFC") !==
    blend.result.normalize("NFC")
  ) {
    issues.push({
      code: "INVALID_LITERACY_BLEND",
      path: `${path}.blend`,
      message: `onset + rime ("${blend.onset}${blend.rime}") phải bằng result "${blend.result}"`,
    });
  }
  const normalized = distractors.map((part) => part.text.normalize("NFC"));
  const onset = blend.onset.normalize("NFC");
  const rime = blend.rime.normalize("NFC");
  if (onset === rime) {
    issues.push({
      code: "INVALID_LITERACY_BLEND",
      path: `${path}.blend`,
      message: "onset và rime không được trùng nhau",
    });
  }
  if (
    new Set(normalized).size !== normalized.length ||
    normalized.includes(onset) ||
    normalized.includes(rime)
  ) {
    issues.push({
      code: "INVALID_LITERACY_BLEND",
      path: `${path}.distractor_parts`,
      message: "distractor_parts không được trùng nhau hoặc trùng onset/rime",
    });
  }
}

function checkLiteracyStrokes(
  activity: LiteracyTraceActivity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  const { payload } = activity;
  if (payload.mode !== "stroke-trace") {
    return;
  }
  const { guide, strokes } = payload;
  checkUniqueStringKeys(
    strokes.map((stroke) => stroke.stroke_key),
    `${basePath}.payload.strokes`,
    "stroke_key",
    `literacy-trace "${activity.key}"`,
    issues
  );
  for (let s = 0; s < strokes.length; s++) {
    const points = strokes[s]?.points ?? [];
    const path = `${basePath}.payload.strokes[${s}].points`;
    const outside = points.some(
      (point) =>
        point.x < 0 ||
        point.x > guide.cols ||
        point.y < 0 ||
        point.y > guide.rows
    );
    if (outside) {
      issues.push({
        code: "INVALID_LITERACY_STROKE",
        path,
        message: `Điểm của nét phải nằm trong ô ly ${guide.cols} x ${guide.rows}`,
      });
    }
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const cur = points[i];
      if (prev && cur && prev.x === cur.x && prev.y === cur.y) {
        issues.push({
          code: "INVALID_LITERACY_STROKE",
          path: `${path}[${i}]`,
          message: "Hai điểm liên tiếp của nét không được trùng nhau",
        });
      }
    }
  }
}

function validateLiteracyTracePayload(
  activity: LiteracyTraceActivity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  if (activity.age_stage !== LITERACY_TRACE_AGE_STAGE) {
    issues.push({
      code: "LITERACY_TRACE_AGE_STAGE",
      path: `${basePath}.age_stage`,
      message: `literacy-trace chỉ dành cho nấc "${LITERACY_TRACE_AGE_STAGE}" (Tiền Tiểu Học), hiện là "${activity.age_stage}"`,
    });
  }
  checkLiteracyChoices(activity, basePath, issues);
  checkToneMarkBase(activity, basePath, issues);
  checkLiteracyBlend(activity, basePath, issues);
  checkLiteracyStrokes(activity, basePath, issues);
}

function checkDistinctPalette(
  tokens: readonly string[],
  minimum: number,
  basePath: string,
  studio: string,
  issues: CatalogValidationIssue[]
): void {
  if (tokens.length < minimum || new Set(tokens).size !== tokens.length) {
    issues.push({
      code: "INVALID_CREATIVE_PALETTE",
      path: `${basePath}.payload.palette_tokens`,
      message: `${studio} cần ít nhất ${minimum} màu và không trùng nhau`,
    });
  }
}

// Vật thể hiển thị trên màn hình (cùng cách think-play đếm số thẻ hiển thị):
// free-draw = ô màu + cỡ bút; music-pad = phím nốt + pad nhịp; collage-mix = ô màu + hình dán.
function countCreativeVisibleObjects(
  payload: CreativeLabActivity["payload"]
): number {
  switch (payload.studio) {
    case "free-draw":
      return payload.palette_tokens.length + payload.brush_sizes.length;
    case "music-pad":
      return payload.notes.length + payload.rhythm_pads.length;
    case "collage-mix":
      return payload.palette_tokens.length + payload.stickers.length;
    default:
      return 0;
  }
}

function validateCreativeLabPayload(
  activity: CreativeLabActivity,
  basePath: string,
  stage: AgeStageDefinition | undefined,
  issues: CatalogValidationIssue[]
): void {
  const { payload } = activity;
  const visibleObjects = countCreativeVisibleObjects(payload);
  if (stage && visibleObjects > stage.max_objects) {
    issues.push({
      code: "COGNITIVE_CEILING_EXCEEDED",
      path: `${basePath}.payload`,
      message: `Số vật thể hiển thị (${visibleObjects}) vượt trần vật thể ${stage.max_objects} của nấc "${stage.key}"`,
    });
  }
  const label = `creative-lab "${activity.key}"`;
  if (payload.studio === "free-draw") {
    checkDistinctPalette(
      payload.palette_tokens,
      3,
      basePath,
      "free-draw",
      issues
    );
    if (new Set(payload.brush_sizes).size !== payload.brush_sizes.length) {
      issues.push({
        code: "INVALID_CREATIVE_BRUSH",
        path: `${basePath}.payload.brush_sizes`,
        message: "brush_sizes của free-draw không được trùng nhau",
      });
    }
  } else if (payload.studio === "collage-mix") {
    checkDistinctPalette(
      payload.palette_tokens,
      2,
      basePath,
      "collage-mix",
      issues
    );
    checkUniqueStringKeys(
      payload.stickers.map((sticker) => sticker.sticker_key),
      `${basePath}.payload.stickers`,
      "sticker_key",
      label,
      issues
    );
  } else {
    checkUniqueStringKeys(
      payload.notes.map((note) => note.note_key),
      `${basePath}.payload.notes`,
      "note_key",
      label,
      issues
    );
    checkUniqueStringKeys(
      payload.notes.map((note) => note.palette_token),
      `${basePath}.payload.notes`,
      "palette_token",
      label,
      issues
    );
    checkUniqueStringKeys(
      payload.notes.map((note) => `${note.pitch}${note.octave}`),
      `${basePath}.payload.notes`,
      "pitch/octave",
      label,
      issues
    );
    checkUniqueStringKeys(
      payload.rhythm_pads.map((pad) => pad.pad_key),
      `${basePath}.payload.rhythm_pads`,
      "pad_key",
      label,
      issues
    );
  }
}

function normalizeText(text: string): string {
  return text.trim().normalize("NFC");
}

function validateInquiryDialoguePayload(
  activity: InquiryDialogueActivity,
  basePath: string,
  stage: AgeStageDefinition | undefined,
  issues: CatalogValidationIssue[]
): void {
  const { open_questions, thought_starters, scene_symbols } = activity.payload;
  const seen = new Set<string>();
  for (let i = 0; i < open_questions.length; i++) {
    const question = normalizeText(open_questions[i] ?? "");
    const path = `${basePath}.payload.open_questions[${i}]`;
    if (seen.has(question)) {
      issues.push({
        code: "INVALID_INQUIRY_QUESTIONS",
        path,
        message: `Câu hỏi trùng nhau trong inquiry-dialogue "${activity.key}"`,
      });
    }
    seen.add(question);
    if (!question.endsWith("?")) {
      issues.push({
        code: "INVALID_INQUIRY_QUESTIONS",
        path,
        message: "Mỗi câu hỏi mở phải kết thúc bằng dấu ?",
      });
    }
  }
  const startersSeen = new Set<string>();
  for (let i = 0; i < thought_starters.length; i++) {
    const starter = normalizeText(thought_starters[i] ?? "");
    if (startersSeen.has(starter)) {
      issues.push({
        code: "DUPLICATE_KEY",
        path: `${basePath}.payload.thought_starters[${i}]`,
        message: `Trùng thought_starter "${starter}" trong inquiry-dialogue "${activity.key}"`,
      });
    }
    startersSeen.add(starter);
  }
  if (stage && scene_symbols.length > stage.max_objects) {
    issues.push({
      code: "COGNITIVE_CEILING_EXCEEDED",
      path: `${basePath}.payload.scene_symbols`,
      message: `Số scene_symbols (${scene_symbols.length}) vượt trần vật thể ${stage.max_objects} của nấc "${stage.key}"`,
    });
  }
}

function validateMilestoneCheckPayload(
  activity: MilestoneCheckActivity,
  basePath: string,
  issues: CatalogValidationIssue[]
): void {
  const { observations } = activity.payload;
  checkUniqueStringKeys(
    observations.map((item) => item.observation_key),
    `${basePath}.payload.observations`,
    "observation_key",
    `milestone-check "${activity.key}"`,
    issues
  );
  for (let i = 0; i < observations.length; i++) {
    const levels = observations[i]?.levels;
    if (!levels) {
      continue;
    }
    const texts = [
      levels.not_yet_vi,
      levels.with_prompt_vi,
      levels.confident_vi,
    ].map(normalizeText);
    if (new Set(texts).size !== texts.length) {
      issues.push({
        code: "INVALID_MILESTONE_LEVELS",
        path: `${basePath}.payload.observations[${i}].levels`,
        message: "Ba mô tả mức quan sát trong một hành vi phải khác nhau",
      });
    }
  }
  for (let i = 0; i < observations.length; i++) {
    const observation = observations[i];
    if (!observation) {
      continue;
    }
    const skillKey = buildMilestoneSkillKey(
      activity,
      observation.observation_key
    );
    if (!MILESTONE_SKILL_KEY_PATTERN.test(skillKey)) {
      issues.push({
        code: "INVALID_MILESTONE_SKILL_KEY",
        path: `${basePath}.payload.observations[${i}].observation_key`,
        message: `skill_key suy ra "${skillKey}" của milestone-check "${activity.key}" không khớp mẫu domain.strand.observation (mỗi đoạn chữ thường a-z, nối bằng "-", không chữ số)`,
      });
    }
  }
  if (activity.access_tier === "free") {
    issues.push({
      code: "MILESTONE_CHECK_REQUIRES_LOGIN",
      path: `${basePath}.access_tier`,
      message: `milestone-check "${activity.key}" cần đăng nhập để lưu quan sát, không được đặt access_tier "free"`,
    });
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
  } else if (activity.kind === "literacy-trace") {
    validateLiteracyTracePayload(activity, basePath, issues);
  } else if (activity.kind === "creative-lab") {
    validateCreativeLabPayload(activity, basePath, stage, issues);
  } else if (activity.kind === "inquiry-dialogue") {
    validateInquiryDialoguePayload(activity, basePath, stage, issues);
  } else if (activity.kind === "milestone-check") {
    validateMilestoneCheckPayload(activity, basePath, issues);
  }
}

/**
 * Khoá kỹ năng suy ra phải duy nhất trên toàn catalog: hai hoạt động cùng
 * domain/strand/observation sẽ ghi đè quan sát của nhau.
 */
export function validateMilestoneSkillKeyUniqueness(
  activities: readonly Activity[],
  issues: CatalogValidationIssue[]
): void {
  const ownerBySkillKey = new Map<string, string>();
  activities.forEach((activity, activityIndex) => {
    if (activity.kind !== "milestone-check") {
      return;
    }
    const localKeys = new Set<string>();
    activity.payload.observations.forEach((observation, obsIndex) => {
      const skillKey = buildMilestoneSkillKey(
        activity,
        observation.observation_key
      );
      if (localKeys.has(skillKey)) {
        return; // trùng trong cùng hoạt động đã được checkUniqueStringKeys báo
      }
      localKeys.add(skillKey);
      const owner = ownerBySkillKey.get(skillKey);
      if (owner === undefined) {
        ownerBySkillKey.set(skillKey, activity.key);
      } else {
        issues.push({
          code: "DUPLICATE_KEY",
          path: `activities[${activityIndex}].payload.observations[${obsIndex}].observation_key`,
          message: `skill_key suy ra "${skillKey}" của "${activity.key}" trùng với "${owner}"`,
        });
      }
    });
  });
}

/**
 * Hai literacy-trace cùng (mode, đích) là nội dung lặp: đích là `base_syllable`
 * (tone-mark), `blend.result` (syllable-blend) hoặc `target_grapheme` còn lại.
 */
export function validateLiteracyTargetUniqueness(
  activities: readonly Activity[],
  issues: CatalogValidationIssue[]
): void {
  const ownerByTarget = new Map<string, string>();
  activities.forEach((activity, index) => {
    if (activity.kind !== "literacy-trace") {
      return;
    }
    const payload = activity.payload;
    let target = payload.target_grapheme;
    if (payload.mode === "tone-mark") {
      target = payload.base_syllable;
    } else if (payload.mode === "syllable-blend") {
      target = payload.blend.result;
    }
    const id = `${payload.mode}|${target.normalize("NFC").toLowerCase()}`;
    const owner = ownerByTarget.get(id);
    if (owner === undefined) {
      ownerByTarget.set(id, activity.key);
    } else {
      issues.push({
        code: "DUPLICATE_LITERACY_TARGET",
        path: `activities[${index}].payload`,
        message: `literacy-trace "${activity.key}" trùng chế độ "${payload.mode}" và đích "${target}" với "${owner}"`,
      });
    }
  });
}
