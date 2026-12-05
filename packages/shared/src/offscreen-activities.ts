import type { AgeProfile } from "./age-bands.js";

/**
 * Thẻ hoạt động ngoài màn hình (`commerce-entitlements` 3.1, `BR-HPL-04`).
 * Danh mục thuộc mã nguồn (`code-owned`), gắn hồ sơ tuổi và gợi ý đối thoại
 * để bé và ba mẹ tiếp tục tương tác sau khi hết giờ chơi trên màn hình.
 */
export interface OffscreenActivityCard {
  readonly id: string;
  readonly ageProfiles: readonly AgeProfile[];
  readonly title_vi: string;
  readonly summary_vi: string;
  readonly emoji: string;
  readonly dialogic_prompts_vi: readonly string[];
}

export const OFFSCREEN_ACTIVITY_CARDS: readonly OffscreenActivityCard[] = [
  {
    id: "creative-drawing",
    ageProfiles: ["young-preschool", "middle-preschool", "pre-k"],
    title_vi: "Vẽ tranh sáng tạo",
    summary_vi: "Lấy giấy và sáp màu vẽ tặng ba mẹ một bức tranh nhé!",
    emoji: "🎨",
    dialogic_prompts_vi: [
      "Con đang vẽ gì thế, kể cho ba mẹ nghe câu chuyện trong tranh nhé?",
      "Trong bức tranh này có mấy màu sắc khác nhau nhỉ?",
    ],
  },
  {
    id: "building-blocks",
    ageProfiles: ["toddler", "young-preschool", "middle-preschool"],
    title_vi: "Xếp đồ chơi yêu thích",
    summary_vi: "Thử tài kiến trúc sư với những khối xếp hình xem nào!",
    emoji: "🧱",
    dialogic_prompts_vi: [
      "Mình thử đếm xem tháp của con cao bao nhiêu khối nhé!",
      "Khối nào to hơn, khối nào nhỏ hơn khi xếp chồng lên nhau?",
    ],
  },
  {
    id: "peekaboo-animal-walk",
    ageProfiles: ["toddler", "young-preschool"],
    title_vi: "Bắt chước dáng đi bạn thú",
    summary_vi: "Cùng ba mẹ nhảy lò cò như thỏ hoặc bước chậm như chú voi nhé!",
    emoji: "🐰",
    dialogic_prompts_vi: [
      "Bạn thỏ nhảy mấy bước tới chỗ ba/mẹ nào?",
      "Bạn voi kêu thế nào và bước chân to hay nhỏ nhỉ?",
    ],
  },
  {
    id: "count-household-treasures",
    ageProfiles: ["toddler", "middle-preschool", "pre-k"],
    title_vi: "Tìm kho báu trong nhà",
    summary_vi:
      "Cùng tìm 3 món đồ màu xanh hoặc 4 chiếc thìa xinh quanh phòng nhé!",
    emoji: "🧺",
    dialogic_prompts_vi: [
      "Con tìm được bao nhiêu món rồi, mình xếp thành hàng để đếm nhé!",
      "Món nào nhẹ hơn, món nào nặng hơn khi con cầm trên tay?",
    ],
  },
  {
    id: "story-pattern-clapping",
    ageProfiles: ["middle-preschool", "pre-k"],
    title_vi: "Vỗ tay theo nhịp điệu",
    summary_vi: "Cùng ba mẹ tạo nhịp vỗ tay – dậm chân luân phiên thật vui!",
    emoji: "👏",
    dialogic_prompts_vi: [
      "Nếu ba/mẹ vỗ 2 cái rồi dậm 1 cái, lượt tiếp theo là gì nhỉ?",
      "Con tự nghĩ ra một nhịp điệu mới để ba/mẹ làm theo nhé!",
    ],
  },
  {
    id: "cooking-helper-sorting",
    ageProfiles: ["young-preschool", "middle-preschool", "pre-k"],
    title_vi: "Phân loại giúp ba mẹ",
    summary_vi:
      "Chia tất theo cặp màu sắc hoặc xếp bát đũa gọn gàng theo kích cỡ!",
    emoji: "🧦",
    dialogic_prompts_vi: [
      "Hai chiếc tất này có giống nhau hoàn toàn không con?",
      "Mình có tất cả bao nhiêu đôi tất sau khi ghép cặp xong?",
    ],
  },
];

/**
 * Chọn tất định `count` thẻ hoạt động ngoài màn hình phù hợp với `ageProfile`.
 * Nếu hồ sơ tuổi có ít thẻ hơn `count`, bổ sung phần còn lại theo thứ tự cố định.
 */
export function pickOffscreenActivities(
  ageProfile?: AgeProfile,
  count = 2
): readonly OffscreenActivityCard[] {
  if (count <= 0) {
    return [];
  }
  if (!ageProfile) {
    return OFFSCREEN_ACTIVITY_CARDS.slice(0, count);
  }
  const matched = OFFSCREEN_ACTIVITY_CARDS.filter((card) =>
    card.ageProfiles.includes(ageProfile)
  );
  if (matched.length >= count) {
    return matched.slice(0, count);
  }
  const matchedIds = new Set(matched.map((card) => card.id));
  const fallback = OFFSCREEN_ACTIVITY_CARDS.filter(
    (card) => !matchedIds.has(card.id)
  );
  return [...matched, ...fallback].slice(0, count);
}
