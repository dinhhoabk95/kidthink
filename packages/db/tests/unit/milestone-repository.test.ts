import { describe, expect, it } from "vitest";
import { createRepositories, getOwnerDb, USER_STATUS } from "#src/index";
import { childProfiles } from "#src/schema/child";
import { users } from "#src/schema/identity";

async function seedParentAndTwoChildren() {
  const db = getOwnerDb();
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const [user] = await db
    .insert(users)
    .values({
      email: `milestone-unit-${suffix}@example.com`,
      displayName: "Parent Milestone Unit",
      emailVerified: true,
      status: USER_STATUS.ACTIVE,
    })
    .returning();
  if (!user) {
    throw new Error("Failed to insert user");
  }

  const [childA] = await db
    .insert(childProfiles)
    .values({
      userId: user.id,
      displayName: "Bé An",
      birthYear: 2022,
      avatarId: "preset_cat_01",
    })
    .returning();
  const [childB] = await db
    .insert(childProfiles)
    .values({
      userId: user.id,
      displayName: "Bé Bình",
      birthYear: 2021,
      avatarId: "preset_dog_01",
    })
    .returning();
  if (!(childA && childB)) {
    throw new Error("Failed to insert children");
  }
  return { db, user, childA, childB };
}

describe("MilestoneRepository", () => {
  it("upsert tạo mới và cập nhật theo cặp (childProfileId, skillKey)", async () => {
    const { db, childA } = await seedParentAndTwoChildren();
    const { milestones } = createRepositories(db);

    const first = await milestones.upsert({
      childProfileId: childA.id,
      skillKey: "physical.gross-motor.balance",
      referenceAgeProfile: "young-preschool",
      status: "not_yet",
      observedAt: "2026-12-01T00:00:00Z",
      note: "Cần nắm tay khi đi trên vạch",
    });

    expect(first.childProfileId).toBe(childA.id);
    expect(first.skillKey).toBe("physical.gross-motor.balance");
    expect(first.status).toBe("not_yet");
    expect(first.note).toBe("Cần nắm tay khi đi trên vạch");

    const updated = await milestones.upsert({
      childProfileId: childA.id,
      skillKey: "physical.gross-motor.balance",
      referenceAgeProfile: "young-preschool",
      status: "emerging",
      observedAt: "2026-12-04T00:00:00Z",
      note: "Tự giữ thăng bằng được 2 giây",
    });

    expect(updated.id).toBe(first.id);
    expect(updated.status).toBe("emerging");
    expect(updated.note).toBe("Tự giữ thăng bằng được 2 giây");

    const found = await milestones.getByChildSkill(
      childA.id,
      "physical.gross-motor.balance"
    );
    expect(found?.status).toBe("emerging");
  });

  it("listByChild chỉ trả mốc của bé đó theo thứ tự skillKey", async () => {
    const { db, childA, childB } = await seedParentAndTwoChildren();
    const { milestones } = createRepositories(db);

    await milestones.upsert({
      childProfileId: childA.id,
      skillKey: "mathematics.counting.one-to-one",
      referenceAgeProfile: "young-preschool",
      status: "consistent",
      observedAt: new Date("2026-12-02T00:00:00Z"),
    });
    await milestones.upsert({
      childProfileId: childA.id,
      skillKey: "arts.music.rhythm",
      referenceAgeProfile: "young-preschool",
      status: "emerging",
      observedAt: new Date("2026-12-02T00:00:00Z"),
    });
    await milestones.upsert({
      childProfileId: childB.id,
      skillKey: "language.listening.follow-steps",
      referenceAgeProfile: "middle-preschool",
      status: "consistent",
      observedAt: new Date("2026-12-02T00:00:00Z"),
    });

    const listA = await milestones.listByChild(childA.id);
    expect(listA.map((r) => r.skillKey)).toEqual([
      "arts.music.rhythm",
      "mathematics.counting.one-to-one",
    ]);

    const listB = await milestones.listByChild(childB.id);
    expect(listB.map((r) => r.skillKey)).toEqual([
      "language.listening.follow-steps",
    ]);
  });

  it("deleteByChild và asAsyncObservationStore xoá sạch mốc của bé mục tiêu và giữ nguyên bé khác", async () => {
    const { db, childA, childB } = await seedParentAndTwoChildren();
    const { milestones } = createRepositories(db);

    await milestones.upsert({
      childProfileId: childA.id,
      skillKey: "physical.gross-motor.balance",
      referenceAgeProfile: "toddler",
      status: "emerging",
      observedAt: new Date("2026-12-02T00:00:00Z"),
    });
    await milestones.upsert({
      childProfileId: childB.id,
      skillKey: "physical.gross-motor.balance",
      referenceAgeProfile: "young-preschool",
      status: "consistent",
      observedAt: new Date("2026-12-02T00:00:00Z"),
    });

    const store = milestones.asAsyncObservationStore();
    const removed = await store.deleteByChild(childA.uuid);
    expect(removed).toBe(1);

    expect(await milestones.listByChild(childA.id)).toHaveLength(0);
    expect(await milestones.listByChild(childB.id)).toHaveLength(1);
  });
});
