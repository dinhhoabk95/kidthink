import { describe, expect, it } from "vitest";
import {
  AGE_PROFILE_DEFAULTS,
  AGE_PROFILES,
  breakCycleMinutes,
  computeRemainingPlaySeconds,
  evaluateBreakReminder,
  evaluateDailyLimit,
  PACKAGE_PLAY_CAPS,
  resolveEffectiveDailyCap,
} from "#src/index";

describe("giới hạn do phụ huynh đặt, độc lập gói (BR-HPL-09, BR-ENT-14)", () => {
  it("gói cho 90 phút, phụ huynh đặt 30: hiệu lực 30", () => {
    expect(
      resolveEffectiveDailyCap({
        parentCapMinutes: 30,
        packageCeilingMinutes: PACKAGE_PLAY_CAPS.premium.maxCapMinutes,
      })
    ).toBe(30);
  });

  it("quota gói không bao giờ nâng giới hạn vượt phụ huynh; trần chỉ chặn đặt cao hơn", () => {
    expect(
      resolveEffectiveDailyCap({
        parentCapMinutes: 120,
        packageCeilingMinutes: 90,
      })
    ).toBe(90);
    expect(
      resolveEffectiveDailyCap({
        parentCapMinutes: 45,
        packageCeilingMinutes: 90,
      })
    ).toBe(45);
  });

  it("bé chơi đủ giới hạn phụ huynh thì ngân sách còn lại bằng 0 dù quota gói còn", () => {
    const effective = resolveEffectiveDailyCap({
      parentCapMinutes: 30,
      packageCeilingMinutes: 90,
    });
    expect(
      computeRemainingPlaySeconds({ totalPlayTimeSeconds: 1800 }, effective)
    ).toBe(0);
  });
});

describe("evaluateDailyLimit: nhắc nhẹ, dừng êm (BR-HPL-02, BR-HPL-04, BR-HPL-10)", () => {
  it("còn nhiều: không nhắc", () => {
    expect(evaluateDailyLimit(1800)).toEqual({
      status: "ok",
      finish_current_activity: true,
      hard_cut: false,
      rest_screen: null,
    });
  });

  it("gần chạm: nhắc nhẹ, vẫn cho kết thúc hoạt động, không cắt", () => {
    const state = evaluateDailyLimit(120);
    expect(state.status).toBe("near-limit");
    expect(state.finish_current_activity).toBe(true);
    expect(state.hard_cut).toBe(false);
    expect(state.rest_screen).toBeNull();
  });

  it("hết giới hạn: màn nghỉ gợi ý offscreen, không cắt giữa hoạt động", () => {
    const state = evaluateDailyLimit(0);
    expect(state.status).toBe("reached");
    expect(state.rest_screen).toEqual({ suggest: "offscreen" });
    expect(state.hard_cut).toBe(false);
    expect(state.finish_current_activity).toBe(true);
  });
});

describe("evaluateBreakReminder: nhắc nghỉ theo hồ sơ tuổi, tắt được (BR-HPL-11)", () => {
  it("chu kỳ lấy từ cấu hình hồ sơ tuổi, bé nhỏ nghỉ thường hơn", () => {
    for (const profile of AGE_PROFILES) {
      expect(breakCycleMinutes(profile)).toBe(
        AGE_PROFILE_DEFAULTS[profile].sessionMinutes
      );
    }
    expect(breakCycleMinutes("toddler")).toBeLessThan(
      breakCycleMinutes("pre-k")
    );
  });

  it("chơi liên tục quá chu kỳ: đề xuất vận động ngắn, không chặn phiên", () => {
    const cycle = breakCycleMinutes("young-preschool");
    expect(
      evaluateBreakReminder({
        profile: "young-preschool",
        continuousPlayMinutes: cycle - 1,
        remindersEnabled: true,
      })
    ).toEqual({ due: false, suggestion: null, blocks_session: false });
    expect(
      evaluateBreakReminder({
        profile: "young-preschool",
        continuousPlayMinutes: cycle,
        remindersEnabled: true,
      })
    ).toEqual({
      due: true,
      suggestion: "short-movement",
      blocks_session: false,
    });
  });

  it("phụ huynh tắt thì không nhắc nữa", () => {
    expect(
      evaluateBreakReminder({
        profile: "toddler",
        continuousPlayMinutes: 999,
        remindersEnabled: false,
      })
    ).toEqual({ due: false, suggestion: null, blocks_session: false });
  });
});
