import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import {
  buildMilestoneSkillKey,
  CURRICULUM_CATALOG,
  type MilestoneCheckActivity,
} from "@mindkid/curriculum";
import {
  CHILD_STATUS,
  childProfiles,
  getOwnerDb,
  milestoneObservations,
  users,
} from "@mindkid/db";
import { NoActiveChildError, TierLockedError } from "@mindkid/errors";
import { UnauthenticatedError } from "@mindkid/errors/auth";
import { NotFoundError, ValidationError } from "@mindkid/errors/common";
import { eq } from "drizzle-orm";
import { createEvent, type H3Event } from "h3";
import { beforeEach, describe, expect, it } from "vitest";
import listHandler from "#server/api/users/children/[uuid]/milestone-observations.get";
import recordHandler from "#server/api/users/children/[uuid]/milestone-observations.post";
import { invalidateUserEntitlementsCache } from "#server/utils/entitlements-runtime";
import type {
  ListMilestoneObservationsResponse,
  RecordMilestoneObservationResponse,
} from "#shared/types/curriculum-v2";

type BodyValue = string | number | boolean | null;

function createApiEvent(options: {
  readonly method: "GET" | "POST";
  readonly path: string;
  readonly userId?: number;
  readonly params?: Record<string, string>;
  readonly body?: Record<string, BodyValue>;
  readonly activeChildUuid?: string;
}): H3Event {
  const socket = new Socket();
  const req = new IncomingMessage(socket);
  req.method = options.method;
  req.url = options.path;
  const csrfToken = "a".repeat(64);
  const cookies: Record<string, string> = { tm_u_csrf: csrfToken };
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
    (event.context as { body?: Record<string, BodyValue> }).body = options.body;
  }
  return event;
}

function findMilestone(
  ageStage: MilestoneCheckActivity["age_stage"]
): MilestoneCheckActivity {
  const found = CURRICULUM_CATALOG.activities.find(
    (a): a is MilestoneCheckActivity =>
      a.kind === "milestone-check" && a.age_stage === ageStage
  );
  if (!found) {
    throw new Error(`Thiếu mẫu milestone-check cho ${ageStage}`);
  }
  return found;
}

describe("Child milestone observations API (Ticket 07 — Seam 2)", () => {
  let userAId: number;
  let userBId: number;
  let childA1Uuid: string;
  let childA2Uuid: string;
  let childBUuid: string;

  beforeEach(async () => {
    const db = getOwnerDb();
    const ts = `${Date.now()}_${Math.floor(Math.random() * 1_000_000)}`;
    const [userA] = await db
      .insert(users)
      .values({
        email: `ms_a_${ts}@tinimath.test`,
        passwordHash: "hash123",
        displayName: "Parent A",
      })
      .returning();
    userAId = userA.id;
    const [userB] = await db
      .insert(users)
      .values({
        email: `ms_b_${ts}@tinimath.test`,
        passwordHash: "hash123",
        displayName: "Parent B",
      })
      .returning();
    userBId = userB.id;
    const currentYear = new Date().getFullYear();
    const insertChild = async (
      userId: number,
      displayName: string,
      age: number
    ): Promise<string> => {
      const [row] = await db
        .insert(childProfiles)
        .values({
          uuid: crypto.randomUUID(),
          userId,
          displayName,
          birthYear: currentYear - age,
          avatarId: "bear",
          status: CHILD_STATUS.ACTIVE,
        })
        .returning();
      return row.uuid;
    };
    childA1Uuid = await insertChild(userAId, "Bé A1", 4);
    childA2Uuid = await insertChild(userAId, "Bé A2", 5);
    childBUuid = await insertChild(userBId, "Bé B", 4);
    await invalidateUserEntitlementsCache(userAId);
    await invalidateUserEntitlementsCache(userBId);
  });

  const post = (
    childUuid: string,
    body: Record<string, BodyValue>,
    userId: number | undefined = userAId,
    activeChildUuid: string = childUuid
  ) =>
    recordHandler(
      createApiEvent({
        method: "POST",
        path: `/api/users/children/${childUuid}/milestone-observations`,
        userId,
        params: { uuid: childUuid },
        body,
        activeChildUuid,
      })
    ) as Promise<RecordMilestoneObservationResponse>;

  const list = (childUuid: string, userId: number | undefined = userAId) =>
    listHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childUuid}/milestone-observations`,
        userId,
        params: { uuid: childUuid },
        activeChildUuid: childUuid,
      })
    ) as Promise<ListMilestoneObservationsResponse>;

  it("401 khi chưa đăng nhập (POST và GET)", async () => {
    const activity = findMilestone("choi-4-5");
    const observation = activity.payload.observations[0];
    await expect(
      recordHandler(
        createApiEvent({
          method: "POST",
          path: "/x",
          params: { uuid: childA1Uuid },
          body: {
            activity_key: activity.key,
            observation_key: observation?.observation_key ?? "",
            level: "confident",
          },
        })
      )
    ).rejects.toBeInstanceOf(UnauthenticatedError);
    await expect(
      listHandler(
        createApiEvent({
          method: "GET",
          path: "/x",
          params: { uuid: childA1Uuid },
        })
      )
    ).rejects.toBeInstanceOf(UnauthenticatedError);
  });

  it("lưu đúng skill key v2, status DB và age profile", async () => {
    const activity = findMilestone("choi-4-5");
    const observation = activity.payload.observations[0];
    expect(observation).toBeDefined();
    const observationKey = observation?.observation_key ?? "";

    const result = await post(childA1Uuid, {
      activity_key: activity.key,
      observation_key: observationKey,
      level: "with_prompt",
      note: "Hôm nay bé cần nhắc",
    });
    const skillKey = buildMilestoneSkillKey(activity, observationKey);
    expect(result.observation).toMatchObject({
      skill_key: skillKey,
      activity_key: activity.key,
      observation_key: observationKey,
      level: "with_prompt",
      note: "Hôm nay bé cần nhắc",
    });

    const db = getOwnerDb();
    const [child] = await db
      .select()
      .from(childProfiles)
      .where(eq(childProfiles.uuid, childA1Uuid));
    const rows = await db
      .select()
      .from(milestoneObservations)
      .where(eq(milestoneObservations.childProfileId, child.id));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      skillKey,
      status: "developing",
      referenceAgeProfile: "middle-preschool",
    });
  });

  it("ánh xạ not_yet/confident và lưu lần 2 ghi đè cùng skill key", async () => {
    const activity = findMilestone("pre-k-5-6");
    const observationKey =
      activity.payload.observations[0]?.observation_key ?? "";
    await post(childA2Uuid, {
      activity_key: activity.key,
      observation_key: observationKey,
      level: "not_yet",
    });
    const second = await post(childA2Uuid, {
      activity_key: activity.key,
      observation_key: observationKey,
      level: "confident",
    });
    expect(second.observation.level).toBe("confident");
    const listed = await list(childA2Uuid);
    expect(listed.observations).toHaveLength(1);
    expect(listed.observations[0]?.level).toBe("confident");

    const db = getOwnerDb();
    const [child] = await db
      .select()
      .from(childProfiles)
      .where(eq(childProfiles.uuid, childA2Uuid));
    const rows = await db
      .select()
      .from(milestoneObservations)
      .where(eq(milestoneObservations.childProfileId, child.id));
    expect(rows[0]).toMatchObject({
      status: "consistent",
      referenceAgeProfile: "pre-k",
    });
  });

  it("IDOR: user B nhận NotFoundError cả POST lẫn GET trên bé của user A", async () => {
    const activity = findMilestone("choi-4-5");
    const observationKey =
      activity.payload.observations[0]?.observation_key ?? "";
    await expect(
      post(
        childA1Uuid,
        {
          activity_key: activity.key,
          observation_key: observationKey,
          level: "confident",
        },
        userBId
      )
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(list(childA1Uuid, userBId)).rejects.toBeInstanceOf(
      NotFoundError
    );
  });

  it("activity không phải milestone-check hoặc observation_key lạ -> ValidationError", async () => {
    const other = CURRICULUM_CATALOG.activities.find(
      (a) => a.kind !== "milestone-check"
    );
    expect(other).toBeDefined();
    await expect(
      post(childA1Uuid, {
        activity_key: other?.key ?? "",
        observation_key: "something",
        level: "confident",
      })
    ).rejects.toBeInstanceOf(ValidationError);

    const activity = findMilestone("choi-4-5");
    await expect(
      post(childA1Uuid, {
        activity_key: activity.key,
        observation_key: "unknown-observation",
        level: "confident",
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("body thừa trường hoặc level sai -> ValidationError", async () => {
    const activity = findMilestone("choi-4-5");
    const observationKey =
      activity.payload.observations[0]?.observation_key ?? "";
    await expect(
      post(childA1Uuid, {
        activity_key: activity.key,
        observation_key: observationKey,
        level: "confident",
        score: 10,
      })
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      post(childA1Uuid, {
        activity_key: activity.key,
        observation_key: observationKey,
        level: "excellent",
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("GET chỉ trả quan sát của đúng bé, có behavior_vi, mới nhất trước", async () => {
    const choi = findMilestone("choi-4-5");
    const prek = findMilestone("pre-k-5-6");
    const choiObs = choi.payload.observations[0];
    const prekObs = prek.payload.observations[0];
    await post(childA1Uuid, {
      activity_key: choi.key,
      observation_key: choiObs?.observation_key ?? "",
      level: "confident",
    });
    await post(childA1Uuid, {
      activity_key: prek.key,
      observation_key: prekObs?.observation_key ?? "",
      level: "not_yet",
    });
    await post(
      childBUuid,
      {
        activity_key: choi.key,
        observation_key: choiObs?.observation_key ?? "",
        level: "with_prompt",
      },
      userBId
    );

    const listed = await list(childA1Uuid);
    expect(listed.child_uuid).toBe(childA1Uuid);
    expect(listed.observations).toHaveLength(2);
    expect(listed.observations[0]?.activity_key).toBe(prek.key);
    expect(listed.observations[1]?.behavior_vi).toBe(choiObs?.behavior_vi);
    expect(listed.observations[1]?.level).toBe("confident");
    expect(JSON.stringify(listed)).not.toContain('"score"');
  });

  it("cookie active_child_id trỏ sang bé khác của cùng user -> NoActiveChildError", async () => {
    const activity = findMilestone("choi-4-5");
    await expect(
      post(
        childA1Uuid,
        {
          activity_key: activity.key,
          observation_key:
            activity.payload.observations[0]?.observation_key ?? "",
          level: "confident",
        },
        userAId,
        childA2Uuid
      )
    ).rejects.toBeInstanceOf(NoActiveChildError);
  });

  it("user gói login ghi quan sát của hoạt động gói standard -> TierLockedError, không lưu", async () => {
    const locked = CURRICULUM_CATALOG.activities.find(
      (a): a is MilestoneCheckActivity =>
        a.kind === "milestone-check" && a.access_tier === "standard"
    );
    expect(locked).toBeDefined();
    await expect(
      post(childA1Uuid, {
        activity_key: locked?.key ?? "",
        observation_key: locked?.payload.observations[0]?.observation_key ?? "",
        level: "confident",
      })
    ).rejects.toBeInstanceOf(TierLockedError);
    const listed = await list(childA1Uuid);
    expect(listed.observations).toHaveLength(0);
  });

  it("note chỉ có khoảng trắng được lưu thành null", async () => {
    const activity = findMilestone("choi-4-5");
    const result = await post(childA1Uuid, {
      activity_key: activity.key,
      observation_key: activity.payload.observations[0]?.observation_key ?? "",
      level: "with_prompt",
      note: "   ",
    });
    expect(result.observation.note).toBeNull();
  });
});
