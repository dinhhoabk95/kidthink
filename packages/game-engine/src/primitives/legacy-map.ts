import type { PrimitiveId } from "./types.js";

/**
 * Bảng strangler: mỗi template legacy thuộc primitive/biến thể nào.
 *
 * `firm`: đã đọc `session.ts` và thấy cùng cơ chế (SelectionMechanic/PlacementMechanic
 * hoặc luật tương đương), không có luật chấm điểm ngoài biến thể. `tentative`: suy từ
 * tên + verb khai báo, HOẶC session có luật thêm mà biến thể chưa có (GT-009 loại trừ
 * manh mối, GT-018 sắp thứ tự `OrderingMechanic`, GT-019 xoay/lật mảnh, GT-021 đặt bằng
 * `PlacementMechanic` nhưng xếp vào `grid-rule/symmetry`, nay đã có mã) — cần người duyệt.
 * `hasEquivalentTest`: test tương đương trên primitive đã xanh (điều kiện CẦN để gỡ,
 * chưa đủ: render/gợi ý/telemetry của template chưa được primitive phủ — xem tasks 6.1).
 *
 * GT-007 -> `place/valued` có test tương đương ở `legacy-parity-bond.test.ts` cho cả hai chế
 * độ: `rule: "bond"` (nối số tổng bằng `canOptionSatisfyBond`, nhiều phần đích `isTarget`,
 * `fill_part`/`tap_option`, `allowRetry`) và `rule: "candy-split"` (chia kẹo `discrete-object`,
 * `move_candy`, khay khoá / chia tự do, `leavesEmptyTray`). Khám phá `previewOption`, `toAction`,
 * gợi ý, render, telemetry KHÔNG được phủ như mọi template khác.
 *
 * Ánh xạ tách theo chế độ (`byResponseMode`): GT-018 `response_mode = select` -> `select/single`,
 * `sequence` -> `sequence/order` (cả hai đã có test tương đương).
 *
 * 6.2 lát 3 (`dial`, `stroke`, `intro`): GT-014 -> `dial/scale`, GT-016 -> `dial/clock-hand`,
 * GT-032 -> `dial/pour`, GT-024 -> `stroke/trace`, GT-013 -> `stroke/maze-stroke` đều có test
 * tương đương. Lát 4 tách GT-013 theo `input_mode` (`byInputMode`, như `byResponseMode` của GT-018):
 * `draw` -> `stroke/maze-stroke`, `arrows` -> `sequence/maze`; hai biến thể dùng chung `MazeRules`
 * và test tương đương phủ cả hai chế độ.
 *
 * 6.2 lát 4: GT-028 -> `sequence/count`, GT-034 -> `sequence/rhythm`, GT-035 -> `sequence/command`
 * đều có test tương đương cho phần LUẬT (action -> phán quyết/trạng thái/thời gian). Âm thanh
 * (phát mẫu nhịp, tiếng gõ, tiếng robot), `toAction`, gợi ý, render, telemetry KHÔNG được phủ.
 * `dial/rotate` không template nào trỏ vào (không có legacy để so). Chỉ phủ tầng luật (action -> phán quyết/trạng thái/thắng): `toAction`
 * (hình học cử chỉ), gợi ý, giọng, render, telemetry KHÔNG được phủ như mọi template khác.
 * GT-000 -> `intro/concept`: tầng luật được so từng bước ở HAI test. `legacy-parity-intro.test.ts` phủ
 * luật bước khi không có giọng; `legacy-parity-intro-voice.test.ts` phủ phần còn lại với Audio
 * GIẢ có kịch bản (inject, không đồng hồ/ngẫu nhiên thật, không DOM) qua cổng `IntroVoice` của primitive:
 * khoá input trong lúc câu hỏi còn đọc (`stepPromptPending`, trần 12 giây, token lượt cũ), thẻ đã
 * nghe (`cardHeard`) và action chạm thẻ, đọc lại đích rồi hỏi lại sau chọn/nối sai, nút Loa,
 * lời dẫn (khung chuyện một lần, lời dẫn cảnh một lần mỗi phân đoạn, lời mốc), phân đoạn và tiếp
 * tục bài dở (`resumeSegment`, cùng thứ tự ưu tiên của legacy), sự kiện `intro_segment_*`, các chế
 * độ giọng (treo/đồng bộ/không có giọng). KHÔNG phủ (việc của adapter): chuỗi mp3 -> TTS -> tín
 * hiệu thị giác, nội dung lời mặc định theo nhãn chất liệu (so độ dài, không so chữ), `speak_along`
 * tắt, `toAction` cho chạm chọn vật/nối cặp (hình học, chọn-rồi-nối), telemetry `intro_step_*`/
 * `intro_echo_*`/`tts_unavailable`, render. Lệch có chủ ý: `resumeSegment` NaN bị zod từ chối.
 *
 * GT-037 (tìm hết ký hiệu theo `slotIndex` trên bảng sinh theo hạt giống, kết thúc `auto`/`declare`)
 * KHÔNG phải luật lưới: nó là "chọn hết đích trong một cảnh nhiều vật" nên thuộc `select/scene`
 * (tham số `hunt`, cạnh `spot` của GT-025), không phải `grid-rule/fill` (điền lưới sudoku). Test
 * tương đương `legacy-parity-hunt.test.ts` phủ tầng luật: `tap_symbol`/`commit_declare`, hai chế
 * độ kết thúc, `allow_retry` true/false, ô hỏng, trạng thái nội bộ (đã tìm, thứ tự chạm, lần chạm
 * nhầm, lần nộp, đóng màn) và telemetry `item_selected`/`selection_submitted`. KHÔNG phủ: sinh bảng
 * từ hạt giống (adapter dựng bảng rồi đưa vào `hunt`), `toAction` (hình học chạm), gợi ý, render.
 */
export type LegacyMapConfidence = "firm" | "tentative";

/** Ánh xạ của một chế độ phản hồi (`response_mode`) khi template có hai chế độ khác primitive. */
export interface LegacyModeMapping {
  readonly primitive: PrimitiveId;
  readonly variant: string;
  readonly hasEquivalentTest: boolean;
}

export interface LegacyTemplateMapping {
  readonly primitive: PrimitiveId;
  readonly variant: string;
  readonly confidence: LegacyMapConfidence;
  /**
   * `true` khi test tương đương trên primitive đã xanh (điều kiện cần để gỡ). Template tách chế
   * độ (`byResponseMode`) chỉ `true` khi MỌI chế độ đều có test.
   */
  readonly hasEquivalentTest: boolean;
  /** Template có nhiều chế độ phản hồi thuộc primitive khác nhau (GT-018). */
  readonly byResponseMode?: Readonly<Record<string, LegacyModeMapping>>;
  /**
   * Template có nhiều chế độ nhập (`input_mode`) thuộc biến thể khác nhau (GT-013: `arrows` ->
   * `sequence/maze`, `draw` -> `stroke/maze-stroke`). Cùng mẫu với `byResponseMode`.
   */
  readonly byInputMode?: Readonly<Record<string, LegacyModeMapping>>;
}

function m(
  primitive: PrimitiveId,
  variant: string,
  confidence: LegacyMapConfidence,
  hasEquivalentTest = false
): LegacyTemplateMapping {
  return { primitive, variant, confidence, hasEquivalentTest };
}

export const LEGACY_TEMPLATE_MAP: Readonly<
  Record<string, LegacyTemplateMapping>
> = {
  "GT-000": m("intro", "concept", "tentative", true),
  "GT-001": m("select", "single", "firm", true),
  "GT-002": m("select", "multi-confirm", "firm", true),
  "GT-003": m("place", "single-target", "firm", true),
  "GT-004": m("place", "groups", "firm", true),
  "GT-005": m("pair", "match", "firm", true),
  "GT-006": m("sequence", "order", "firm", true),
  "GT-007": m("place", "valued", "tentative", true),
  "GT-008": m("place", "slot", "firm", true),
  "GT-009": m("select", "single", "tentative", true),
  "GT-010": m("select", "single", "tentative", true),
  "GT-011": m("select", "single", "firm", true),
  "GT-012": m("timing", "flash-recall", "tentative", true),
  "GT-013": {
    ...m("stroke", "maze-stroke", "tentative", true),
    byInputMode: {
      draw: {
        primitive: "stroke",
        variant: "maze-stroke",
        hasEquivalentTest: true,
      },
      arrows: {
        primitive: "sequence",
        variant: "maze",
        hasEquivalentTest: true,
      },
    },
  },
  "GT-014": m("dial", "scale", "tentative", true),
  "GT-015": m("grid-rule", "fill", "tentative", true),
  "GT-016": m("dial", "clock-hand", "tentative", true),
  "GT-017": m("grid-rule", "build", "tentative", true),
  "GT-018": {
    ...m("select", "single", "tentative", true),
    byResponseMode: {
      select: {
        primitive: "select",
        variant: "single",
        hasEquivalentTest: true,
      },
      sequence: {
        primitive: "sequence",
        variant: "order",
        hasEquivalentTest: true,
      },
    },
  },
  "GT-019": m("place", "slot", "tentative", true),
  "GT-020": m("pair", "flip-cards", "firm", true),
  "GT-021": m("grid-rule", "symmetry", "tentative", true),
  "GT-022": m("select", "scene", "firm", true),
  "GT-023": m("place", "slot", "firm", true),
  "GT-024": m("stroke", "trace", "tentative", true),
  "GT-025": m("select", "scene", "tentative", true),
  "GT-026": m("timing", "go-no-go", "tentative", true),
  "GT-027": m("timing", "rule-switch", "tentative", true),
  "GT-028": m("sequence", "count", "tentative", true),
  "GT-029": m("place", "remove", "tentative", true),
  "GT-030": m("place", "valued", "tentative", true),
  "GT-031": m("place", "valued", "tentative", true),
  "GT-032": m("dial", "pour", "tentative", true),
  "GT-033": m("grid-rule", "pattern", "tentative", true),
  "GT-034": m("sequence", "rhythm", "tentative", true),
  "GT-035": m("sequence", "command", "tentative", true),
  "GT-036": m("grid-rule", "pattern", "tentative", true),
  "GT-037": m("select", "scene", "tentative", true),
};

/**
 * Template legacy có ánh xạ chính thuộc `primitive` (lát cắt 6.1). Template tách chế độ chỉ
 * tính ở primitive của ánh xạ chính, để một template không bị đếm hai lần; chế độ phụ xem
 * `legacyModesOf`.
 */
export function legacyTemplatesOf(primitive: PrimitiveId): readonly string[] {
  return Object.entries(LEGACY_TEMPLATE_MAP)
    .filter(([, mapping]) => mapping.primitive === primitive)
    .map(([code]) => code);
}

/** Chế độ của template tách chế độ thuộc `primitive` (vd. GT-018 `sequence` -> `sequence/order`). */
export function legacyModesOf(
  primitive: PrimitiveId
): readonly { readonly code: string; readonly mode: string }[] {
  return Object.entries(LEGACY_TEMPLATE_MAP).flatMap(([code, mapping]) =>
    Object.entries(mapping.byResponseMode ?? {})
      .filter(([, modeMapping]) => modeMapping.primitive === primitive)
      .map(([mode]) => ({ code, mode }))
  );
}

/**
 * Chế độ nhập (`input_mode`) của template tách theo cách nhập thuộc `primitive` (vd. GT-013
 * `arrows` -> `sequence/maze`). Cùng quy ước với `legacyModesOf`; template chỉ tính ở primitive
 * của ánh xạ chính trong `legacyTemplatesOf`.
 */
export function legacyInputModesOf(
  primitive: PrimitiveId
): readonly { readonly code: string; readonly mode: string }[] {
  return Object.entries(LEGACY_TEMPLATE_MAP).flatMap(([code, mapping]) =>
    Object.entries(mapping.byInputMode ?? {})
      .filter(([, modeMapping]) => modeMapping.primitive === primitive)
      .map(([mode]) => ({ code, mode }))
  );
}
