import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  childActivityProgress,
  childProfiles,
  childProgramPlans,
  createRepositories,
  getOwnerDb,
  hardPurgeChildProfile,
  hardPurgeUser,
  USER_STATUS,
  userPrograms,
  users,
} from "#src/index";

async function seedParentAndTwoChildren() {
  const db = getOwnerDb();
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const [parent] = await db
    .insert(users)
    .values({
      email: `cv2-parent-${suffix}@example.com`,
      displayName: "Phụ Huynh V2",
      emailVerified: true,
      status: USER_STATUS.ACTIVE,
      emailVerifiedAt: new Date("2026-09-01T00:00:00Z"),
    })
    .returning();
  if (!parent) {
    throw new Error("Failed to insert test user");
  }

  const [childA] = await db
    .insert(childProfiles)
    .values({
      userId: parent.id,
      displayName: "Bé An",
      birthYear: 2022,
      avatarId: "preset_cat_01",
    })
    .returning();
  if (!childA) {
    throw new Error("Failed to insert childA");
  }

  const [childB] = await db
    .insert(childProfiles)
    .values({
      userId: parent.id,
      displayName: "Bé Bình",
      birthYear: 2021,
      avatarId: "preset_dog_01",
    })
    .returning();
  if (!childB) {
    throw new Error("Failed to insert childB");
  }

  return { db, parent, childA, childB };
}

describe("Curriculum V2 Plan & Activity Progress Integration Tests", () => {
  it("assigning and switching static plans keeps strictly 1 active row per child", async () => {
    const { db, childA } = await seedParentAndTwoChildren();
    const { curriculumV2 } = createRepositories(db);

    const t1 = new Date("2026-10-01T08:00:00Z");
    const firstPlan = await curriculumV2.upsertStaticPlanForChild({
      childId: childA.id,
      programKey: "prog-2-3-foundations",
      now: t1,
    });

    expect(firstPlan.childId).toBe(childA.id);
    expect(firstPlan.sourceType).toBe("static");
    expect(firstPlan.programKey).toBe("prog-2-3-foundations");
    expect(firstPlan.userProgramId).toBeNull();
    expect(firstPlan.isActive).toBe(true);

    const t2 = new Date("2026-10-02T09:30:00Z");
    const secondPlan = await curriculumV2.upsertStaticPlanForChild({
      childId: childA.id,
      programKey: "prog-3-4-numbers",
      now: t2,
    });

    expect(secondPlan.id).not.toBe(firstPlan.id);
    expect(secondPlan.programKey).toBe("prog-3-4-numbers");
    expect(secondPlan.isActive).toBe(true);

    const active = await curriculumV2.findActivePlanForChild(childA.id);
    expect(active?.id).toBe(secondPlan.id);
    expect(active?.programKey).toBe("prog-3-4-numbers");

    const allRows = await db
      .select()
      .from(childProgramPlans)
      .where(eq(childProgramPlans.childId, childA.id));
    expect(allRows).toHaveLength(2);
    const activeRows = allRows.filter((row) => row.isActive);
    expect(activeRows).toHaveLength(1);
    expect(activeRows[0]?.id).toBe(secondPlan.id);
  });

  it("recording activity progress isolates Child A vs Child B on identical (unit_key, activity_key)", async () => {
    const { db, childA, childB } = await seedParentAndTwoChildren();
    const { curriculumV2 } = createRepositories(db);

    const playedAtA = new Date("2026-10-03T10:00:00Z");
    const playedAtB = new Date("2026-10-03T11:00:00Z");

    const progressA = await curriculumV2.recordActivityProgress({
      childId: childA.id,
      unitKey: "u1-counting-1-5",
      activityKey: "act-count-apples",
      status: "completed",
      playedAt: playedAtA,
    });

    const progressB = await curriculumV2.recordActivityProgress({
      childId: childB.id,
      unitKey: "u1-counting-1-5",
      activityKey: "act-count-apples",
      status: "in_progress",
      playedAt: playedAtB,
    });

    expect(progressA.childId).toBe(childA.id);
    expect(progressA.status).toBe("completed");
    expect(progressA.completedCount).toBe(1);

    expect(progressB.childId).toBe(childB.id);
    expect(progressB.status).toBe("in_progress");
    expect(progressB.completedCount).toBe(0);

    const listA = await curriculumV2.listProgressForChildUnit(
      childA.id,
      "u1-counting-1-5"
    );
    const listB = await curriculumV2.listProgressForChild(childB.id);

    expect(listA).toHaveLength(1);
    expect(listA[0]?.id).toBe(progressA.id);
    expect(listB).toHaveLength(1);
    expect(listB[0]?.id).toBe(progressB.id);
  });

  it("completing an activity twice increments completedCount (1 -> 2) and subsequent in_progress does not regress completed status", async () => {
    const { db, childA } = await seedParentAndTwoChildren();
    const { curriculumV2 } = createRepositories(db);

    const t1 = new Date("2026-10-04T08:00:00Z");
    const first = await curriculumV2.recordActivityProgress({
      childId: childA.id,
      unitKey: "u2-shapes",
      activityKey: "act-circle-match",
      status: "completed",
      playedAt: t1,
    });
    expect(first.status).toBe("completed");
    expect(first.completedCount).toBe(1);
    expect(first.lastPlayedAt?.getTime()).toBe(t1.getTime());

    const t2 = new Date("2026-10-04T09:00:00Z");
    const second = await curriculumV2.recordActivityProgress({
      childId: childA.id,
      unitKey: "u2-shapes",
      activityKey: "act-circle-match",
      status: "completed",
      playedAt: t2,
    });
    expect(second.id).toBe(first.id);
    expect(second.status).toBe("completed");
    expect(second.completedCount).toBe(2);
    expect(second.lastPlayedAt?.getTime()).toBe(t2.getTime());

    const t3 = new Date("2026-10-04T10:00:00Z");
    const third = await curriculumV2.recordActivityProgress({
      childId: childA.id,
      unitKey: "u2-shapes",
      activityKey: "act-circle-match",
      status: "in_progress",
      playedAt: t3,
    });
    expect(third.id).toBe(first.id);
    expect(third.status).toBe("completed");
    expect(third.completedCount).toBe(2);
    expect(third.lastPlayedAt?.getTime()).toBe(t3.getTime());
  });

  it("hardPurgeChildProfile deletes child_program_plans and child_activity_progress for deleted child without touching sibling child rows", async () => {
    const { db, childA, childB } = await seedParentAndTwoChildren();
    const { curriculumV2 } = createRepositories(db);

    await curriculumV2.upsertStaticPlanForChild({
      childId: childA.id,
      programKey: "prog-2-3-foundations",
    });
    await curriculumV2.upsertStaticPlanForChild({
      childId: childB.id,
      programKey: "prog-3-4-numbers",
    });

    await curriculumV2.recordActivityProgress({
      childId: childA.id,
      unitKey: "u1-counting-1-5",
      activityKey: "act-1",
      status: "completed",
    });
    await curriculumV2.recordActivityProgress({
      childId: childB.id,
      unitKey: "u1-counting-1-5",
      activityKey: "act-1",
      status: "completed",
    });

    await hardPurgeChildProfile(db, childA.id, childA.uuid);

    const plansA = await db
      .select()
      .from(childProgramPlans)
      .where(eq(childProgramPlans.childId, childA.id));
    const progressA = await db
      .select()
      .from(childActivityProgress)
      .where(eq(childActivityProgress.childId, childA.id));

    expect(plansA).toHaveLength(0);
    expect(progressA).toHaveLength(0);

    const plansB = await db
      .select()
      .from(childProgramPlans)
      .where(eq(childProgramPlans.childId, childB.id));
    const progressB = await db
      .select()
      .from(childActivityProgress)
      .where(eq(childActivityProgress.childId, childB.id));

    expect(plansB).toHaveLength(1);
    expect(progressB).toHaveLength(1);
  });

  it("supports UserProgram CRUD, ownership scoping, multi-child sharing, and cascade/purge cleanup", async () => {
    const { db, parent, childA, childB } = await seedParentAndTwoChildren();
    const { curriculumV2 } = createRepositories(db);

    const [otherParent] = await db
      .insert(users)
      .values({
        email: `cv2-other-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
        displayName: "Phụ Huynh Khác",
        emailVerified: true,
        status: USER_STATUS.ACTIVE,
        emailVerifiedAt: new Date("2026-09-01T00:00:00Z"),
      })
      .returning();
    if (!otherParent) {
      throw new Error("Failed to insert otherParent");
    }

    const created = await curriculumV2.createUserProgram({
      userId: parent.id,
      title: "Lộ trình chữ cái buổi tối",
      baseProgramKey: "pre-k-readiness-5-6",
      patchJson: JSON.stringify({ weekly_target: 5 }),
      now: new Date("2026-10-05T08:00:00Z"),
    });
    expect(created.uuid).toBeTruthy();
    expect(created.title).toBe("Lộ trình chữ cái buổi tối");

    expect(await curriculumV2.countUserProgramsByUser(parent.id)).toBe(1);
    expect(await curriculumV2.countUserProgramsByUser(otherParent.id)).toBe(0);
    expect(
      await curriculumV2.findUserProgramByUuidForUser(
        created.uuid,
        otherParent.id
      )
    ).toBeNull();
    expect(
      (await curriculumV2.findUserProgramByUuidForUser(created.uuid, parent.id))
        ?.id
    ).toBe(created.id);
    expect((await curriculumV2.findUserProgramById(created.id))?.id).toBe(
      created.id
    );

    const updated = await curriculumV2.updateUserProgram({
      id: created.id,
      userId: parent.id,
      title: "Lộ trình chữ cái mới",
      patchJson: JSON.stringify({
        weekly_target: 6,
        hidden_unit_keys: ["prek-traffic-logic-premium"],
      }),
      now: new Date("2026-10-05T09:00:00Z"),
    });
    expect(updated?.title).toBe("Lộ trình chữ cái mới");

    expect(
      await curriculumV2.updateUserProgram({
        id: created.id,
        userId: otherParent.id,
        title: "Không được sửa",
      })
    ).toBeNull();

    expect(await curriculumV2.listUserProgramsByUser(parent.id)).toHaveLength(
      1
    );

    await curriculumV2.upsertUserProgramPlanForChild({
      childId: childA.id,
      userProgramId: created.id,
    });
    await curriculumV2.upsertUserProgramPlanForChild({
      childId: childB.id,
      userProgramId: created.id,
    });

    const activePlans = await curriculumV2.listActivePlansForUserPrograms([
      created.id,
    ]);
    expect(activePlans).toHaveLength(2);
    expect(await curriculumV2.listActivePlansForUserPrograms([])).toEqual([]);

    await curriculumV2.recordActivityProgress({
      childId: childA.id,
      unitKey: "prek-vietnamese-letters-garden",
      activityKey: "prek-garden-explore-card",
      status: "completed",
    });
    expect(await curriculumV2.listProgressForChild(childA.id)).toHaveLength(1);
    expect(await curriculumV2.listProgressForChild(childB.id)).toHaveLength(0);

    expect(
      await curriculumV2.deleteUserProgram(created.id, otherParent.id)
    ).toBe(false);
    expect(await curriculumV2.deleteUserProgram(created.id, parent.id)).toBe(
      true
    );

    expect(await curriculumV2.findActivePlanForChild(childA.id)).toBeNull();
    expect(await curriculumV2.findActivePlanForChild(childB.id)).toBeNull();
    expect(await curriculumV2.listProgressForChild(childA.id)).toHaveLength(1);

    const secondProgram = await curriculumV2.createUserProgram({
      userId: parent.id,
      title: "Lộ trình sẽ purge",
      baseProgramKey: "mam-discovery-3-4",
      patchJson: "{}",
    });
    expect(secondProgram.id).toBeGreaterThan(0);

    await hardPurgeUser(
      db,
      parent.id,
      new Date("2026-11-10T00:00:00Z"),
      new Date("2026-11-01T00:00:00Z")
    );

    const remainingPrograms = await db
      .select()
      .from(userPrograms)
      .where(eq(userPrograms.userId, parent.id));
    expect(remainingPrograms).toHaveLength(0);
  });
});
