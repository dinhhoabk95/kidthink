import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import { CURRICULUM_CATALOG, getProgram } from "@mindkid/curriculum";
import {
  CHILD_STATUS,
  childProfiles,
  ENTITLEMENT_GROUP,
  ENTITLEMENT_SOURCE,
  ENTITLEMENT_STATUS,
  entitlementKeys,
  entitlements,
  getOwnerDb,
  users,
} from "@mindkid/db";
import { NoActiveChildError, TierLockedError } from "@mindkid/errors";
import { UnauthenticatedError } from "@mindkid/errors/auth";
import { NotFoundError, ValidationError } from "@mindkid/errors/common";
import { eq } from "drizzle-orm";
import { createEvent, type H3Event } from "h3";
import { beforeEach, describe, expect, it } from "vitest";
import todayPlayHandler from "#server/api/users/children/[uuid]/play/today.get";
import getProgramPlanHandler from "#server/api/users/children/[uuid]/program-plan.get";
import putProgramPlanHandler from "#server/api/users/children/[uuid]/program-plan.put";
import recordProgressHandler from "#server/api/users/children/[uuid]/progress.post";
import { invalidateUserEntitlementsCache } from "#server/utils/entitlements-runtime";

interface CreatedUserEvent {
  readonly event: H3Event;
  readonly res: ServerResponse;
}

function createApiEvent(options: {
  readonly method: "GET" | "POST" | "PUT";
  readonly path: string;
  readonly userId?: number;
  readonly params?: Record<string, string>;
  readonly body?: Record<string, string | number | boolean | null>;
  readonly activeChildUuid?: string;
}): CreatedUserEvent {
  const socket = new Socket();
  const req = new IncomingMessage(socket);
  req.method = options.method;
  req.url = options.path;
  const csrfToken = "a".repeat(64);
  const cookies: Record<string, string> = {
    tm_u_csrf: csrfToken,
  };
  if (options.activeChildUuid) {
    cookies.active_child_id = options.activeChildUuid;
  }
  req.headers = {
    "x-csrf-token": csrfToken,
    "sec-fetch-site": "same-origin",
    cookie: Object.entries(cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join("; "),
  };

  const res = new ServerResponse(req);
  const event = createEvent(req, res);
  event.context.params = options.params ?? {};
  if (options.userId !== undefined) {
    event.context.user = {
      user_id: String(options.userId),
      display_name: "Test Parent",
      session_id: `sess_${options.userId}`,
    };
  }
  if (options.body !== undefined) {
    (
      event.context as {
        body?: Record<string, string | number | boolean | null>;
      }
    ).body = options.body;
  }
  return { event, res };
}

const FORBIDDEN_STRIPPED_KEYS: readonly string[] = [
  "adult_guidance_vi",
  "payload",
  "cards",
  "steps",
  "materials",
  "taiwa_questions",
  "assets",
  "adult_prompt",
  "spoken_text",
];

function assertNoStrippedPayloadLeaks(serializedJson: string): void {
  for (const forbiddenKey of FORBIDDEN_STRIPPED_KEYS) {
    expect(serializedJson).not.toContain(`"${forbiddenKey}":`);
  }
}

describe("Child Program Plan & Today Play API (Ticket 02 — Seam 2)", () => {
  let userAId: number;
  let userBId: number;
  let childA1Uuid: string;
  let childA2Uuid: string;
  let archivedChildAUuid: string;
  let childBUuid: string;

  beforeEach(async () => {
    const db = getOwnerDb();
    const ts = `${Date.now()}_${Math.floor(Math.random() * 1_000_000)}`;

    const [userA] = await db
      .insert(users)
      .values({
        email: `cv2_a_${ts}@tinimath.test`,
        passwordHash: "hash123",
        displayName: "Parent A",
      })
      .returning();
    userAId = userA.id;

    const [userB] = await db
      .insert(users)
      .values({
        email: `cv2_b_${ts}@tinimath.test`,
        passwordHash: "hash123",
        displayName: "Parent B",
      })
      .returning();
    userBId = userB.id;

    const currentYear = new Date().getFullYear();

    const [childA1] = await db
      .insert(childProfiles)
      .values({
        uuid: crypto.randomUUID(),
        userId: userAId,
        displayName: "Bé 2 tuổi",
        birthYear: currentYear - 2,
        avatarId: "bear",
        status: CHILD_STATUS.ACTIVE,
      })
      .returning();
    childA1Uuid = childA1.uuid;

    const [childA2] = await db
      .insert(childProfiles)
      .values({
        uuid: crypto.randomUUID(),
        userId: userAId,
        displayName: "Bé 5 tuổi",
        birthYear: currentYear - 5,
        avatarId: "rabbit",
        status: CHILD_STATUS.ACTIVE,
      })
      .returning();
    childA2Uuid = childA2.uuid;

    const [archivedA] = await db
      .insert(childProfiles)
      .values({
        uuid: crypto.randomUUID(),
        userId: userAId,
        displayName: "Bé lưu trữ",
        birthYear: currentYear - 4,
        avatarId: "fox",
        status: CHILD_STATUS.ARCHIVED,
      })
      .returning();
    archivedChildAUuid = archivedA.uuid;

    const [childB] = await db
      .insert(childProfiles)
      .values({
        uuid: crypto.randomUUID(),
        userId: userBId,
        displayName: "Bé nhà B",
        birthYear: currentYear - 3,
        avatarId: "cat",
        status: CHILD_STATUS.ACTIVE,
      })
      .returning();
    childBUuid = childB.uuid;

    await invalidateUserEntitlementsCache(userAId);
    await invalidateUserEntitlementsCache(userBId);
  });

  it("rejects unauthenticated requests with 401 UNAUTHENTICATED on all 4 endpoints", async () => {
    const getPlan = createApiEvent({
      method: "GET",
      path: `/api/users/children/${childA1Uuid}/program-plan`,
      params: { uuid: childA1Uuid },
    });
    const putPlan = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${childA1Uuid}/program-plan`,
      params: { uuid: childA1Uuid },
      body: { program_key: "toddler-rhythm-2-3" },
    });
    const todayPlay = createApiEvent({
      method: "GET",
      path: `/api/users/children/${childA1Uuid}/play/today`,
      params: { uuid: childA1Uuid },
    });
    const postProgress = createApiEvent({
      method: "POST",
      path: `/api/users/children/${childA1Uuid}/progress`,
      params: { uuid: childA1Uuid },
      body: {
        unit_key: "toddler-family-sounds",
        activity_key: "toddler-family-voices-card",
        status: "completed",
      },
    });

    await expect(getProgramPlanHandler(getPlan.event)).rejects.toBeInstanceOf(
      UnauthenticatedError
    );
    await expect(putProgramPlanHandler(putPlan.event)).rejects.toBeInstanceOf(
      UnauthenticatedError
    );
    await expect(todayPlayHandler(todayPlay.event)).rejects.toBeInstanceOf(
      UnauthenticatedError
    );
    await expect(
      recordProgressHandler(postProgress.event)
    ).rejects.toBeInstanceOf(UnauthenticatedError);
  });

  it("enforces anti-IDOR (404 NOT_FOUND) across all 4 endpoints even with forged active_child_id cookie", async () => {
    const getPlan = createApiEvent({
      method: "GET",
      path: `/api/users/children/${childA1Uuid}/program-plan`,
      userId: userBId,
      params: { uuid: childA1Uuid },
      activeChildUuid: childA1Uuid,
    });
    const putPlan = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${childA1Uuid}/program-plan`,
      userId: userBId,
      params: { uuid: childA1Uuid },
      body: { program_key: "toddler-rhythm-2-3" },
      activeChildUuid: childA1Uuid,
    });
    const todayPlay = createApiEvent({
      method: "GET",
      path: `/api/users/children/${childA1Uuid}/play/today`,
      userId: userBId,
      params: { uuid: childA1Uuid },
      activeChildUuid: childA1Uuid,
    });
    const postProgress = createApiEvent({
      method: "POST",
      path: `/api/users/children/${childA1Uuid}/progress`,
      userId: userBId,
      params: { uuid: childA1Uuid },
      body: {
        unit_key: "toddler-family-sounds",
        activity_key: "toddler-family-voices-card",
        status: "completed",
      },
      activeChildUuid: childA1Uuid,
    });

    await expect(getProgramPlanHandler(getPlan.event)).rejects.toBeInstanceOf(
      NotFoundError
    );
    await expect(putProgramPlanHandler(putPlan.event)).rejects.toBeInstanceOf(
      NotFoundError
    );
    await expect(todayPlayHandler(todayPlay.event)).rejects.toBeInstanceOf(
      NotFoundError
    );
    await expect(
      recordProgressHandler(postProgress.event)
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("enforces assertActiveChild: 428 on missing/mismatched cookie for play/today & progress, 428 on archived mutations, 200 on archived GET overview", async () => {
    const missingCookieToday = createApiEvent({
      method: "GET",
      path: `/api/users/children/${childA1Uuid}/play/today`,
      userId: userAId,
      params: { uuid: childA1Uuid },
    });
    await expect(
      todayPlayHandler(missingCookieToday.event)
    ).rejects.toBeInstanceOf(NoActiveChildError);

    const mismatchedCookieToday = createApiEvent({
      method: "GET",
      path: `/api/users/children/${childA1Uuid}/play/today`,
      userId: userAId,
      params: { uuid: childA1Uuid },
      activeChildUuid: childA2Uuid,
    });
    await expect(
      todayPlayHandler(mismatchedCookieToday.event)
    ).rejects.toBeInstanceOf(NoActiveChildError);

    const missingCookieProgress = createApiEvent({
      method: "POST",
      path: `/api/users/children/${childA1Uuid}/progress`,
      userId: userAId,
      params: { uuid: childA1Uuid },
      body: {
        unit_key: "toddler-family-sounds",
        activity_key: "toddler-family-voices-card",
        status: "completed",
      },
    });
    await expect(
      recordProgressHandler(missingCookieProgress.event)
    ).rejects.toBeInstanceOf(NoActiveChildError);

    const archivedPut = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${archivedChildAUuid}/program-plan`,
      userId: userAId,
      params: { uuid: archivedChildAUuid },
      body: { program_key: "toddler-rhythm-2-3" },
    });
    await expect(
      putProgramPlanHandler(archivedPut.event)
    ).rejects.toBeInstanceOf(NoActiveChildError);

    const archivedToday = createApiEvent({
      method: "GET",
      path: `/api/users/children/${archivedChildAUuid}/play/today`,
      userId: userAId,
      params: { uuid: archivedChildAUuid },
      activeChildUuid: archivedChildAUuid,
    });
    await expect(todayPlayHandler(archivedToday.event)).rejects.toBeInstanceOf(
      NoActiveChildError
    );

    const archivedProgress = createApiEvent({
      method: "POST",
      path: `/api/users/children/${archivedChildAUuid}/progress`,
      userId: userAId,
      params: { uuid: archivedChildAUuid },
      body: {
        unit_key: "toddler-family-sounds",
        activity_key: "toddler-family-voices-card",
        status: "completed",
      },
      activeChildUuid: archivedChildAUuid,
    });
    await expect(
      recordProgressHandler(archivedProgress.event)
    ).rejects.toBeInstanceOf(NoActiveChildError);

    const archivedOverview = createApiEvent({
      method: "GET",
      path: `/api/users/children/${archivedChildAUuid}/program-plan`,
      userId: userAId,
      params: { uuid: archivedChildAUuid },
    });
    const overview = await getProgramPlanHandler(archivedOverview.event);
    expect(overview.child.uuid).toBe(archivedChildAUuid);
    expect(overview.child.status).toBe("archived");
  });

  it("throws ValidationError (422) on invalid uuid, program_key, query limit, or activity mismatch", async () => {
    const invalidUuid = createApiEvent({
      method: "GET",
      path: "/api/users/children/not-a-uuid/program-plan",
      userId: userAId,
      params: { uuid: "not-a-uuid" },
    });
    await expect(
      getProgramPlanHandler(invalidUuid.event)
    ).rejects.toBeInstanceOf(ValidationError);

    const invalidProgram = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${childA1Uuid}/program-plan`,
      userId: userAId,
      params: { uuid: childA1Uuid },
      body: { program_key: "non-existent-program" },
    });
    await expect(
      putProgramPlanHandler(invalidProgram.event)
    ).rejects.toBeInstanceOf(ValidationError);

    const invalidQueryLimit = createApiEvent({
      method: "GET",
      path: `/api/users/children/${childA1Uuid}/play/today?limit=99`,
      userId: userAId,
      params: { uuid: childA1Uuid },
      activeChildUuid: childA1Uuid,
    });
    await expect(
      todayPlayHandler(invalidQueryLimit.event)
    ).rejects.toBeInstanceOf(ValidationError);

    const mismatchedActivity = createApiEvent({
      method: "POST",
      path: `/api/users/children/${childA1Uuid}/progress`,
      userId: userAId,
      params: { uuid: childA1Uuid },
      body: {
        unit_key: "toddler-family-sounds",
        activity_key: "prek-letters-garden-trace",
        status: "completed",
      },
      activeChildUuid: childA1Uuid,
    });
    await expect(
      recordProgressHandler(mismatchedActivity.event)
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("allows age-unrestricted assignment (2yo -> pre-k-readiness-5-6 and 5yo -> toddler-rhythm-2-3)", async () => {
    const assignPreKTo2yo = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${childA1Uuid}/program-plan`,
      userId: userAId,
      params: { uuid: childA1Uuid },
      body: { program_key: "pre-k-readiness-5-6" },
    });
    const res1 = await putProgramPlanHandler(assignPreKTo2yo.event);
    expect(res1.child_uuid).toBe(childA1Uuid);
    expect(res1.assigned_plan.program_key).toBe("pre-k-readiness-5-6");
    expect(res1.age_note_vi).not.toBeNull();
    expect(res1.today_units_count).toBeGreaterThanOrEqual(1);

    const assignToddlerTo5yo = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${childA2Uuid}/program-plan`,
      userId: userAId,
      params: { uuid: childA2Uuid },
      body: { program_key: "toddler-rhythm-2-3" },
    });
    const res2 = await putProgramPlanHandler(assignToddlerTo5yo.event);
    expect(res2.child_uuid).toBe(childA2Uuid);
    expect(res2.assigned_plan.program_key).toBe("toddler-rhythm-2-3");
    expect(res2.age_note_vi).not.toBeNull();

    // Regression: UI sends { source_type: "static", program_key }
    const assignWithSourceType = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${childA1Uuid}/program-plan`,
      userId: userAId,
      params: { uuid: childA1Uuid },
      body: {
        source_type: "static",
        program_key: "toddler-rhythm-2-3",
      },
    });
    const res3 = await putProgramPlanHandler(assignWithSourceType.event);
    expect(res3.child_uuid).toBe(childA1Uuid);
    expect(res3.assigned_plan.source_type).toBe("static");
    expect(res3.assigned_plan.program_key).toBe("toddler-rhythm-2-3");
  });

  it("GET play/today returns 1-3 units with no-store, strips standard/premium for login user, and unlocks for premium user", async () => {
    await putProgramPlanHandler(
      createApiEvent({
        method: "PUT",
        path: `/api/users/children/${childA2Uuid}/program-plan`,
        userId: userAId,
        params: { uuid: childA2Uuid },
        body: { program_key: "pre-k-readiness-5-6" },
      }).event
    );

    const loginTodayReq = createApiEvent({
      method: "GET",
      path: `/api/users/children/${childA2Uuid}/play/today`,
      userId: userAId,
      params: { uuid: childA2Uuid },
      activeChildUuid: childA2Uuid,
    });
    const loginToday = await todayPlayHandler(loginTodayReq.event);
    expect(loginTodayReq.res.getHeader("cache-control")).toBe("no-store");
    expect(loginToday.has_assigned_plan).toBe(true);
    expect(loginToday.user_access_tier).toBe("login");
    expect(loginToday.today_units.length).toBeGreaterThanOrEqual(1);
    expect(loginToday.today_units.length).toBeLessThanOrEqual(3);

    const freeUnit = loginToday.today_units.find(
      (u) => u.unit.key === "prek-vietnamese-letters-garden"
    );
    expect(freeUnit?.locked).toBe(false);

    // Lộ trình xếp unit free/login trước standard/premium: hoàn thành hết phần
    // free/login để "hôm nay" chạm tới unit standard bị khoá.
    const blueprint = getProgram("pre-k-readiness-5-6");
    expect(blueprint).toBeDefined();
    const unitByKey = new Map(
      CURRICULUM_CATALOG.units.map((unit) => [unit.key, unit])
    );
    const standardUnitKey = (blueprint?.unit_keys ?? []).find(
      (key) => unitByKey.get(key)?.access_tier === "standard"
    );
    expect(standardUnitKey).toBeDefined();
    const standardIndex = (blueprint?.unit_keys ?? []).indexOf(
      standardUnitKey ?? ""
    );
    for (const unitKey of (blueprint?.unit_keys ?? []).slice(
      0,
      standardIndex
    )) {
      for (const activityKey of unitByKey.get(unitKey)?.activity_keys ?? []) {
        await recordProgressHandler(
          createApiEvent({
            method: "POST",
            path: `/api/users/children/${childA2Uuid}/progress`,
            userId: userAId,
            params: { uuid: childA2Uuid },
            body: {
              unit_key: unitKey,
              activity_key: activityKey,
              status: "completed",
            },
            activeChildUuid: childA2Uuid,
          }).event
        );
      }
    }

    const laterToday = await todayPlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA2Uuid}/play/today`,
        userId: userAId,
        params: { uuid: childA2Uuid },
        activeChildUuid: childA2Uuid,
      }).event
    );
    const lockedStandard = laterToday.today_units.find(
      (u) => u.unit.key === standardUnitKey
    );
    expect(lockedStandard?.locked).toBe(true);
    expect(lockedStandard?.required_tier).toBe("standard");
    if (lockedStandard) {
      assertNoStrippedPayloadLeaks(JSON.stringify(lockedStandard.unit));
    }

    // Grant premium entitlement to userA
    const db = getOwnerDb();
    await db
      .insert(entitlementKeys)
      .values({
        key: "play_premium_games",
        group: ENTITLEMENT_GROUP.CONTENT,
        label: "Chơi game cao cấp",
      })
      .onConflictDoNothing();
    await db.insert(entitlements).values({
      userId: userAId,
      entitlementKey: "play_premium_games",
      source: ENTITLEMENT_SOURCE.MANUAL_GRANT,
      status: ENTITLEMENT_STATUS.ACTIVE,
      grantedAt: new Date(),
      expiresAt: new Date(Date.now() + 86_400_000),
    });
    await invalidateUserEntitlementsCache(userAId);

    const premiumToday = await todayPlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA2Uuid}/play/today`,
        userId: userAId,
        params: { uuid: childA2Uuid },
        activeChildUuid: childA2Uuid,
      }).event
    );
    expect(premiumToday.user_access_tier).toBe("premium");
    for (const unitEntry of premiumToday.today_units) {
      expect(unitEntry.locked).toBe(false);
    }
  });

  it("POST progress enforces tier lock (403 TIER_LOCKED), advances unit & today_units, and isolates progress per child", async () => {
    await putProgramPlanHandler(
      createApiEvent({
        method: "PUT",
        path: `/api/users/children/${childA1Uuid}/program-plan`,
        userId: userAId,
        params: { uuid: childA1Uuid },
        body: { program_key: "toddler-rhythm-2-3" },
      }).event
    );
    await putProgramPlanHandler(
      createApiEvent({
        method: "PUT",
        path: `/api/users/children/${childA2Uuid}/program-plan`,
        userId: userAId,
        params: { uuid: childA2Uuid },
        body: { program_key: "toddler-rhythm-2-3" },
      }).event
    );

    // Locked standard/premium activity on login user -> 403 TIER_LOCKED
    const lockedAttempt = createApiEvent({
      method: "POST",
      path: `/api/users/children/${childA1Uuid}/progress`,
      userId: userAId,
      params: { uuid: childA1Uuid },
      body: {
        unit_key: "prek-heritage-story-standard",
        activity_key: "prek-heritage-story-rhyme",
        status: "completed",
      },
      activeChildUuid: childA1Uuid,
    });
    await expect(
      recordProgressHandler(lockedAttempt.event)
    ).rejects.toBeInstanceOf(TierLockedError);

    // Check childA1 unit activities from catalog
    const overviewBefore = await getProgramPlanHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA1Uuid}/program-plan`,
        userId: userAId,
        params: { uuid: childA1Uuid },
      }).event
    );
    const firstUnit = overviewBefore.units[0];
    if (!firstUnit) {
      throw new Error("Expected firstUnit to be defined");
    }
    expect(firstUnit.status).toBe("not_started");
    const firstActivityKey = firstUnit.activities[0]?.activity_key ?? "";
    const secondActivityKey = firstUnit.activities[1]?.activity_key ?? "";

    // Complete first activity -> unit becomes in_progress
    const step1 = await recordProgressHandler(
      createApiEvent({
        method: "POST",
        path: `/api/users/children/${childA1Uuid}/progress`,
        userId: userAId,
        params: { uuid: childA1Uuid },
        body: {
          unit_key: firstUnit.unit_key,
          activity_key: firstActivityKey,
          status: "completed",
        },
        activeChildUuid: childA1Uuid,
      }).event
    );
    expect(step1.status).toBe("completed");
    expect(step1.completed_count).toBe(1);
    expect(step1.unit_progress.status).toBe("in_progress");

    // Complete remaining activities in firstUnit -> unit becomes completed
    for (const act of firstUnit.activities.slice(1)) {
      await recordProgressHandler(
        createApiEvent({
          method: "POST",
          path: `/api/users/children/${childA1Uuid}/progress`,
          userId: userAId,
          params: { uuid: childA1Uuid },
          body: {
            unit_key: firstUnit.unit_key,
            activity_key: act.activity_key,
            status: "completed",
          },
          activeChildUuid: childA1Uuid,
        }).event
      );
    }

    const overviewAfter = await getProgramPlanHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA1Uuid}/program-plan`,
        userId: userAId,
        params: { uuid: childA1Uuid },
      }).event
    );
    expect(overviewAfter.progress_summary.completed_units_count).toBe(1);
    expect(overviewAfter.units[0]?.status).toBe("completed");

    // today_units for childA1 advances to next incomplete unit
    const todayAfter = await todayPlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA1Uuid}/play/today`,
        userId: userAId,
        params: { uuid: childA1Uuid },
        activeChildUuid: childA1Uuid,
      }).event
    );
    expect(todayAfter.today_units[0]?.unit.key).not.toBe(firstUnit.unit_key);

    // childA2 of same user still has 0 completed units (independent progress)
    const child2Overview = await getProgramPlanHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA2Uuid}/program-plan`,
        userId: userAId,
        params: { uuid: childA2Uuid },
      }).event
    );
    expect(child2Overview.progress_summary.completed_units_count).toBe(0);
    expect(child2Overview.units[0]?.status).toBe("not_started");
    expect(secondActivityKey.length).toBeGreaterThan(0);

    // Ensure childB also unused without error
    expect(childBUuid.length).toBeGreaterThan(0);
    const db = getOwnerDb();
    const checkChild1 = await db
      .select()
      .from(childProfiles)
      .where(eq(childProfiles.uuid, childA1Uuid));
    expect(checkChild1).toHaveLength(1);
  });
});
