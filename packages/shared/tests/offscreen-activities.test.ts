import { describe, expect, it } from "vitest";
import { AGE_PROFILES } from "../src/age-bands.js";
import {
  OFFSCREEN_ACTIVITY_CARDS,
  pickOffscreenActivities,
} from "../src/offscreen-activities.js";

describe("offscreen-activities (commerce-entitlements 3.1)", () => {
  it("mọi thẻ đều có đủ trường tiếng Việt, emoji, hồ sơ tuổi và gợi ý đối thoại", () => {
    expect(OFFSCREEN_ACTIVITY_CARDS.length).toBeGreaterThanOrEqual(4);
    const ids = new Set<string>();
    for (const card of OFFSCREEN_ACTIVITY_CARDS) {
      expect(card.id.length).toBeGreaterThan(0);
      expect(ids.has(card.id)).toBe(false);
      ids.add(card.id);
      expect(card.title_vi.trim().length).toBeGreaterThan(0);
      expect(card.summary_vi.trim().length).toBeGreaterThan(0);
      expect(card.emoji.trim().length).toBeGreaterThan(0);
      expect(card.ageProfiles.length).toBeGreaterThan(0);
      expect(card.dialogic_prompts_vi.length).toBeGreaterThan(0);
    }
  });

  it("mỗi hồ sơ tuổi đều có ít nhất 2 thẻ phù hợp và chọn tất định", () => {
    for (const profile of AGE_PROFILES) {
      const firstPick = pickOffscreenActivities(profile, 2);
      const secondPick = pickOffscreenActivities(profile, 2);
      expect(firstPick).toHaveLength(2);
      expect(firstPick).toEqual(secondPick);
      for (const card of firstPick) {
        expect(card.ageProfiles).toContain(profile);
      }
    }
  });

  it("không truyền ageProfile trả về 2 thẻ đầu mặc định; count <= 0 trả mảng rỗng", () => {
    const defaults = pickOffscreenActivities(undefined, 2);
    expect(defaults).toHaveLength(2);
    expect(defaults[0]?.title_vi).toBe("Vẽ tranh sáng tạo");
    expect(defaults[1]?.title_vi).toBe("Xếp đồ chơi yêu thích");
    expect(pickOffscreenActivities("toddler", 0)).toEqual([]);
  });
});
