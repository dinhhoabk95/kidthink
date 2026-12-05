import { describe, expect, it } from "vitest";
import {
  InMemoryMilestoneStore,
  isAboveChildProfile,
  MILESTONE_STATUS_LABEL_VI,
  MILESTONE_STATUSES,
  type MilestoneObservation,
  parseMilestoneObservation,
  purgeChildMilestones,
  suggestionSkillKeys,
} from "#src/index";

function obs(
  childUuid: string,
  status: MilestoneObservation["status"],
  skillKey = "physical.gross-motor.balance"
): MilestoneObservation {
  return {
    child_uuid: childUuid,
    milestone_key: "stand-on-one-foot",
    skill_key: skillKey,
    reference_age_profile: "young-preschool",
    status,
    observed_on: "2026-11-30",
  };
}

const FORBIDDEN_LABEL = /vượt chuẩn|chậm/;

describe("milestone-observation", () => {
  it("có đúng ba trạng thái mô tả, mỗi trạng thái có nhãn tiếng Việt", () => {
    expect(MILESTONE_STATUSES).toEqual([
      "emerging",
      "developing",
      "consistent",
    ]);
    for (const s of MILESTONE_STATUSES) {
      expect(MILESTONE_STATUS_LABEL_VI[s].length).toBeGreaterThan(0);
    }
  });

  it("chấp nhận mốc gắn skill + hồ sơ tuổi + ngày quan sát", () => {
    expect(parseMilestoneObservation(obs("c1", "emerging")).ok).toBe(true);
  });

  it("từ chối thang điểm, trạng thái lạ, skill key mã số và hồ sơ tuổi lạ", () => {
    expect(
      parseMilestoneObservation({ ...obs("c1", "emerging"), score: 3 }).ok
    ).toBe(false);
    expect(
      parseMilestoneObservation({ ...obs("c1", "emerging"), status: "passed" })
        .ok
    ).toBe(false);
    expect(
      parseMilestoneObservation({
        ...obs("c1", "emerging"),
        skill_key: "c3.s12",
      }).ok
    ).toBe(false);
    expect(
      parseMilestoneObservation({
        ...obs("c1", "emerging"),
        reference_age_profile: "gifted",
      }).ok
    ).toBe(false);
  });

  it("gợi ý chỉ lấy mốc emerging/developing", () => {
    const keys = suggestionSkillKeys([
      obs("c1", "emerging", "physical.gross-motor.balance"),
      obs("c1", "consistent", "physical.gross-motor.jump"),
      obs("c1", "developing", "physical.fine-motor.pinch"),
    ]);
    expect(keys).toEqual([
      "physical.gross-motor.balance",
      "physical.fine-motor.pinch",
    ]);
  });

  it("mốc vượt hồ sơ tuổi chỉ ghi nhận, không có nhãn vượt chuẩn", () => {
    const above = {
      ...obs("c1", "consistent"),
      reference_age_profile: "middle-preschool" as const,
    };
    expect(isAboveChildProfile(above, "young-preschool")).toBe(true);
    expect(Object.values(MILESTONE_STATUS_LABEL_VI).join(" ")).not.toMatch(
      FORBIDDEN_LABEL
    );
  });

  it("purge hồ sơ bé xóa mọi mốc của bé đó và giữ mốc của bé khác", () => {
    const store = new InMemoryMilestoneStore();
    store.add(obs("child-a", "emerging"));
    store.add(obs("child-a", "developing", "physical.fine-motor.pinch"));
    store.add(obs("child-b", "consistent"));
    expect(purgeChildMilestones(store, "child-a")).toBe(2);
    expect(store.listByChild("child-a")).toEqual([]);
    expect(store.listByChild("child-b")).toHaveLength(1);
  });
});
