import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import { getProgram, type ProgramPatchInput } from "@mindkid/curriculum";
import {
  CHILD_STATUS,
  childActivityProgress,
  childProfiles,
  ENTITLEMENT_GROUP,
  ENTITLEMENT_SOURCE,
  ENTITLEMENT_STATUS,
  entitlementKeys,
  entitlements,
  getOwnerDb,
  users,
} from "@mindkid/db";
import { QuotaExceededError, TierLockedError } from "@mindkid/errors";
import { UnauthenticatedError } from "@mindkid/errors/auth";
import { NotFoundError, ValidationError } from "@mindkid/errors/common";
import { eq } from "drizzle-orm";
import { createEvent, type H3Event } from "h3";
import { beforeEach, describe, expect, it } from "vitest";
import todayPlayHandler from "#server/api/users/children/[uuid]/play/today.get";
import getProgramPlanHandler from "#server/api/users/children/[uuid]/program-plan.get";
import putProgramPlanHandler from "#server/api/users/children/[uuid]/program-plan.put";
import recordProgressHandler from "#server/api/users/children/[uuid]/progress.post";
import deleteUserProgramHandler from "#server/api/users/curriculum/programs/[uuid].delete";
import patchUserProgramHandler from "#server/api/users/curriculum/programs/[uuid].patch";
import listUserProgramsHandler from "#server/api/users/curriculum/programs/index.get";
import createUserProgramHandler from "#server/api/users/curriculum/programs/index.post";
import { invalidateUserEntitlementsCache } from "#server/utils/entitlements-runtime";

interface CreatedUserEvent {
  readonly event: H3Event;
  readonly res: ServerResponse;
}

interface TestRequestBody {
  readonly base_program_key?: string;
  readonly title?: string;
  readonly patch?: ProgramPatchInput;
  readonly source_type?: string;
  readonly program_key?: string;
  readonly user_program_uuid?: string;
  readonly unit_key?: string;
  readonly activity_key?: string;
  readonly status?: string;
}

function createApiEvent(options: {
  readonly method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  readonly path: string;
  readonly userId?: number;
  readonly params?: Record<string, string>;
  readonly body?: TestRequestBody;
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
        body?: TestRequestBody;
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

async function grantEntitlement(userId: number, key: string): Promise<void> {
  const db = getOwnerDb();
  await db
    .insert(entitlementKeys)
    .values({
      key,
      group: ENTITLEMENT_GROUP.CONTENT,
      label: `Test entitlement ${key}`,
    })
    .onConflictDoNothing();
  await db.insert(entitlements).values({
    userId,
    entitlementKey: key,
    status: ENTITLEMENT_STATUS.ACTIVE,
    source: ENTITLEMENT_SOURCE.MANUAL_GRANT,
    grantedAt: new Date(),
    expiresAt: new Date(Date.now() + 86_400_000),
  });
  await invalidateUserEntitlementsCache(userId);
}

describe("UserProgram Fork & Tweak + Multi-Child Sharing API (Ticket 04 — Seam 2)", () => {
  let userAId: number;
  let userBId: number;
  let childA1Uuid: string;
  let childA2Uuid: string;

  beforeEach(async () => {
    const db = getOwnerDb();
    const ts = `${Date.now()}_${Math.floor(Math.random() * 1_000_000)}`;

    const [userA] = await db
      .insert(users)
      .values({
        email: `up_a_${ts}@tinimath.test`,
        passwordHash: "hash123",
        displayName: "Parent A",
      })
      .returning();
    userAId = userA.id;

    const [userB] = await db
      .insert(users)
      .values({
        email: `up_b_${ts}@tinimath.test`,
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
        displayName: "Bé An",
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
        displayName: "Bé Bình",
        birthYear: currentYear - 3,
        avatarId: "rabbit",
        status: CHILD_STATUS.ACTIVE,
      })
      .returning();
    childA2Uuid = childA2.uuid;

    await invalidateUserEntitlementsCache(userAId);
    await invalidateUserEntitlementsCache(userBId);
  });

  it("rejects unauthenticated requests with 401 UNAUTHENTICATED on all program endpoints", async () => {
    const sampleUuid = crypto.randomUUID();
    const listEv = createApiEvent({
      method: "GET",
      path: "/api/users/curriculum/programs",
    });
    const createEv = createApiEvent({
      method: "POST",
      path: "/api/users/curriculum/programs",
      body: { base_program_key: "toddler-rhythm-2-3" },
    });
    const patchEv = createApiEvent({
      method: "PATCH",
      path: `/api/users/curriculum/programs/${sampleUuid}`,
      params: { uuid: sampleUuid },
      body: { title: "New Title" },
    });
    const deleteEv = createApiEvent({
      method: "DELETE",
      path: `/api/users/curriculum/programs/${sampleUuid}`,
      params: { uuid: sampleUuid },
    });

    await expect(listUserProgramsHandler(listEv.event)).rejects.toBeInstanceOf(
      UnauthenticatedError
    );
    await expect(
      createUserProgramHandler(createEv.event)
    ).rejects.toBeInstanceOf(UnauthenticatedError);
    await expect(patchUserProgramHandler(patchEv.event)).rejects.toBeInstanceOf(
      UnauthenticatedError
    );
    await expect(
      deleteUserProgramHandler(deleteEv.event)
    ).rejects.toBeInstanceOf(UnauthenticatedError);
  });

  it("GET returns 8 static programs, quota, children, and stripped catalog metadata without leaked payloads", async () => {
    const { event } = createApiEvent({
      method: "GET",
      path: "/api/users/curriculum/programs",
      userId: userAId,
    });

    const response = await listUserProgramsHandler(event);
    expect(response.user_access_tier).toBe("login");
    expect(response.quota).toEqual({
      used: 0,
      limit: 1,
      remaining: 1,
      is_unlimited: false,
      can_create: true,
    });
    expect(response.base_programs).toHaveLength(8);
    expect(response.children).toHaveLength(2);
    expect(response.catalog_units.length).toBeGreaterThan(0);
    expect(response.catalog_activities.length).toBeGreaterThan(0);

    const lockedUnit = response.catalog_units.find(
      (unit) => unit.key === "choi-shokuiku-veggie-standard"
    );
    expect(lockedUnit?.locked).toBe(true);

    const freeUnit = response.catalog_units.find(
      (unit) => unit.key === "toddler-family-sounds"
    );
    expect(freeUnit?.locked).toBe(false);

    assertNoStrippedPayloadLeaks(JSON.stringify(response.catalog_units));
    assertNoStrippedPayloadLeaks(JSON.stringify(response.catalog_activities));
  });

  it("enforces tier quota on POST (login: 1, standard: 5, premium: 20)", async () => {
    const first = createApiEvent({
      method: "POST",
      path: "/api/users/curriculum/programs",
      userId: userAId,
      body: {
        base_program_key: "toddler-rhythm-2-3",
        title: "Bản 1",
      },
    });
    const created1 = await createUserProgramHandler(first.event);
    expect(created1.quota.used).toBe(1);
    expect(created1.quota.limit).toBe(1);
    expect(created1.quota.can_create).toBe(false);

    const second = createApiEvent({
      method: "POST",
      path: "/api/users/curriculum/programs",
      userId: userAId,
      body: {
        base_program_key: "mam-discovery-3-4",
        title: "Bản 2",
      },
    });
    await expect(createUserProgramHandler(second.event)).rejects.toBeInstanceOf(
      QuotaExceededError
    );

    await grantEntitlement(userAId, "play_standard_games");
    for (let i = 2; i <= 5; i += 1) {
      const ev = createApiEvent({
        method: "POST",
        path: "/api/users/curriculum/programs",
        userId: userAId,
        body: {
          base_program_key: "toddler-rhythm-2-3",
          title: `Bản ${i}`,
        },
      });
      const res = await createUserProgramHandler(ev.event);
      expect(res.quota.limit).toBe(5);
      expect(res.quota.used).toBe(i);
    }

    const sixth = createApiEvent({
      method: "POST",
      path: "/api/users/curriculum/programs",
      userId: userAId,
      body: { base_program_key: "toddler-rhythm-2-3" },
    });
    await expect(createUserProgramHandler(sixth.event)).rejects.toBeInstanceOf(
      QuotaExceededError
    );

    await grantEntitlement(userAId, "play_premium_games");
    const listPrem = createApiEvent({
      method: "GET",
      path: "/api/users/curriculum/programs",
      userId: userAId,
    });
    const premRes = await listUserProgramsHandler(listPrem.event);
    expect(premRes.quota.limit).toBe(20);
    expect(premRes.quota.used).toBe(5);
    expect(premRes.quota.remaining).toBe(15);
    expect(premRes.quota.can_create).toBe(true);
  });

  it("PATCH supports hide, reorder, swap, add unit, adult_note, title, and non-blocking balance warnings", async () => {
    const createEv = createApiEvent({
      method: "POST",
      path: "/api/users/curriculum/programs",
      userId: userAId,
      body: {
        base_program_key: "toddler-rhythm-2-3",
        title: "Lộ trình gốc",
      },
    });
    const created = await createUserProgramHandler(createEv.event);
    const programUuid = created.program.uuid;

    const patchEv = createApiEvent({
      method: "PATCH",
      path: `/api/users/curriculum/programs/${programUuid}`,
      userId: userAId,
      params: { uuid: programUuid },
      body: {
        title: "Lộ trình nhà mình",
        patch: {
          hidden_unit_keys: ["mam-body-senses-login"],
          added_unit_keys: ["mam-animals-voices"],
          reordered_unit_keys: ["mam-animals-voices", "toddler-family-sounds"],
          swapped_activities: {
            "toddler-family-sounds": {
              "toddler-family-hug-real-world": "mam-animals-move-real-world",
            },
          },
          adult_notes: {
            "toddler-family-sounds": "Chơi chậm 5 phút trước giờ ngủ",
          },
        },
      },
    });

    const updated = await patchUserProgramHandler(patchEv.event);
    expect(updated.program.title).toBe("Lộ trình nhà mình");
    expect(updated.program.patch.hidden_unit_keys).toEqual([
      "mam-body-senses-login",
    ]);
    expect(updated.program.patch.added_unit_keys).toEqual([
      "mam-animals-voices",
    ]);
    expect(updated.program.patch.adult_notes).toEqual({
      "toddler-family-sounds": "Chơi chậm 5 phút trước giờ ngủ",
    });

    const emptyAllPatch = createApiEvent({
      method: "PATCH",
      path: `/api/users/curriculum/programs/${programUuid}`,
      userId: userAId,
      params: { uuid: programUuid },
      body: {
        patch: {
          hidden_unit_keys: [
            ...(getProgram("toddler-rhythm-2-3")?.unit_keys ?? []),
          ],
        },
      },
    });
    const emptyRes = await patchUserProgramHandler(emptyAllPatch.event);
    expect(
      emptyRes.program.balance.warnings.some((w) => w.code === "EMPTY_PLAN")
    ).toBe(true);
  });

  it("blocks paywall bypass (403 TierLockedError) and unknown keys (400 ValidationError) in PATCH", async () => {
    const createEv = createApiEvent({
      method: "POST",
      path: "/api/users/curriculum/programs",
      userId: userAId,
      body: { base_program_key: "toddler-rhythm-2-3" },
    });
    const created = await createUserProgramHandler(createEv.event);
    const programUuid = created.program.uuid;

    const addLockedUnit = createApiEvent({
      method: "PATCH",
      path: `/api/users/curriculum/programs/${programUuid}`,
      userId: userAId,
      params: { uuid: programUuid },
      body: {
        patch: {
          added_unit_keys: ["choi-shokuiku-veggie-standard"],
        },
      },
    });
    await expect(
      patchUserProgramHandler(addLockedUnit.event)
    ).rejects.toBeInstanceOf(TierLockedError);

    const swapLockedActivity = createApiEvent({
      method: "PATCH",
      path: `/api/users/curriculum/programs/${programUuid}`,
      userId: userAId,
      params: { uuid: programUuid },
      body: {
        patch: {
          swapped_activities: {
            "toddler-family-sounds": {
              "toddler-family-explore-card": "prek-traffic-explore-card",
            },
          },
        },
      },
    });
    await expect(
      patchUserProgramHandler(swapLockedActivity.event)
    ).rejects.toBeInstanceOf(TierLockedError);

    const unknownUnit = createApiEvent({
      method: "PATCH",
      path: `/api/users/curriculum/programs/${programUuid}`,
      userId: userAId,
      params: { uuid: programUuid },
      body: {
        patch: {
          added_unit_keys: ["non-existent-unit-key"],
        },
      },
    });
    await expect(
      patchUserProgramHandler(unknownUnit.event)
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("enforces anti-IDOR (404 NotFoundError) across PATCH, DELETE, and PUT program-plan", async () => {
    const createEv = createApiEvent({
      method: "POST",
      path: "/api/users/curriculum/programs",
      userId: userAId,
      body: { base_program_key: "toddler-rhythm-2-3" },
    });
    const created = await createUserProgramHandler(createEv.event);
    const programUuid = created.program.uuid;

    const db = getOwnerDb();
    const [childB] = await db
      .insert(childProfiles)
      .values({
        uuid: crypto.randomUUID(),
        userId: userBId,
        displayName: "Bé Nhà B",
        birthYear: new Date().getFullYear() - 3,
        avatarId: "cat",
        status: CHILD_STATUS.ACTIVE,
      })
      .returning();

    const patchByB = createApiEvent({
      method: "PATCH",
      path: `/api/users/curriculum/programs/${programUuid}`,
      userId: userBId,
      params: { uuid: programUuid },
      body: { title: "Hack" },
    });
    await expect(
      patchUserProgramHandler(patchByB.event)
    ).rejects.toBeInstanceOf(NotFoundError);

    const deleteByB = createApiEvent({
      method: "DELETE",
      path: `/api/users/curriculum/programs/${programUuid}`,
      userId: userBId,
      params: { uuid: programUuid },
    });
    await expect(
      deleteUserProgramHandler(deleteByB.event)
    ).rejects.toBeInstanceOf(NotFoundError);

    const assignByB = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${childB.uuid}/program-plan`,
      userId: userBId,
      params: { uuid: childB.uuid },
      body: {
        source_type: "user_program",
        user_program_uuid: programUuid,
      },
    });
    await expect(putProgramPlanHandler(assignByB.event)).rejects.toBeInstanceOf(
      NotFoundError
    );
  });

  it("supports multi-child sharing with independent progress, swapped activity, and DELETE cleanup", async () => {
    const createEv = createApiEvent({
      method: "POST",
      path: "/api/users/curriculum/programs",
      userId: userAId,
      body: {
        base_program_key: "toddler-rhythm-2-3",
        title: "Lộ trình chung hai bé",
        patch: {
          hidden_unit_keys: ["mam-body-senses-login"],
          added_unit_keys: ["mam-animals-voices"],
          reordered_unit_keys: ["mam-animals-voices", "toddler-family-sounds"],
          swapped_activities: {
            "toddler-family-sounds": {
              "toddler-family-hug-real-world": "mam-animals-move-real-world",
            },
          },
          adult_notes: {
            "toddler-family-sounds": "Ghi chú riêng cho bố mẹ",
          },
        },
      },
    });
    const created = await createUserProgramHandler(createEv.event);
    const programUuid = created.program.uuid;

    const assign1 = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${childA1Uuid}/program-plan`,
      userId: userAId,
      params: { uuid: childA1Uuid },
      body: {
        source_type: "user_program",
        user_program_uuid: programUuid,
      },
    });
    const assign2 = createApiEvent({
      method: "PUT",
      path: `/api/users/children/${childA2Uuid}/program-plan`,
      userId: userAId,
      params: { uuid: childA2Uuid },
      body: {
        source_type: "user_program",
        user_program_uuid: programUuid,
      },
    });
    const assignRes1 = await putProgramPlanHandler(assign1.event);
    const assignRes2 = await putProgramPlanHandler(assign2.event);
    expect(assignRes1.assigned_plan.source_type).toBe("user_program");
    expect(assignRes1.assigned_plan.user_program_uuid).toBe(programUuid);
    expect(assignRes1.assigned_plan.program_name_vi).toBe(
      "Lộ trình chung hai bé"
    );
    expect(assignRes2.assigned_plan.user_program_uuid).toBe(programUuid);

    const overview1 = await getProgramPlanHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA1Uuid}/program-plan`,
        userId: userAId,
        params: { uuid: childA1Uuid },
      }).event
    );
    expect(overview1.assigned_plan?.user_program_uuid).toBe(programUuid);
    expect(overview1.units.map((u) => u.unit_key)).toEqual([
      "mam-animals-voices",
      "toddler-family-sounds",
      ...(getProgram("toddler-rhythm-2-3")?.unit_keys ?? []).filter(
        (key) =>
          key !== "mam-body-senses-login" && key !== "toddler-family-sounds"
      ),
    ]);
    expect(overview1.units[1]?.adult_note).toBe("Ghi chú riêng cho bố mẹ");

    const today1 = await todayPlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA1Uuid}/play/today`,
        userId: userAId,
        params: { uuid: childA1Uuid },
        activeChildUuid: childA1Uuid,
      }).event
    );
    // Mặc định today_limit = 3; lộ trình giờ có > 3 unit nên đầy giới hạn.
    expect(today1.today_units).toHaveLength(3);
    const familyUnit1 = today1.today_units[1];
    expect(familyUnit1?.locked).toBe(false);
    expect(familyUnit1?.adult_note).toBe("Ghi chú riêng cho bố mẹ");
    if (familyUnit1 && !familyUnit1.locked) {
      expect(familyUnit1.unit.activities.map((a) => a.key)).toEqual([
        "toddler-family-explore-card",
        "mam-animals-move-real-world",
      ]);
    }

    const progressRes = await recordProgressHandler(
      createApiEvent({
        method: "POST",
        path: `/api/users/children/${childA1Uuid}/progress`,
        userId: userAId,
        params: { uuid: childA1Uuid },
        activeChildUuid: childA1Uuid,
        body: {
          unit_key: "toddler-family-sounds",
          activity_key: "mam-animals-move-real-world",
          status: "completed",
        },
      }).event
    );
    expect(progressRes.unit_progress.completed_activity_count).toBe(1);
    expect(progressRes.unit_progress.total_activity_count).toBe(2);

    const today2 = await todayPlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA2Uuid}/play/today`,
        userId: userAId,
        params: { uuid: childA2Uuid },
        activeChildUuid: childA2Uuid,
      }).event
    );
    expect(today2.progress_summary.completed_activities_count).toBe(0);

    const deleteRes = await deleteUserProgramHandler(
      createApiEvent({
        method: "DELETE",
        path: `/api/users/curriculum/programs/${programUuid}`,
        userId: userAId,
        params: { uuid: programUuid },
      }).event
    );
    expect(deleteRes.deleted_uuid).toBe(programUuid);
    expect(deleteRes.quota.used).toBe(0);
    expect(deleteRes.quota.can_create).toBe(true);

    const today1AfterDelete = await todayPlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${childA1Uuid}/play/today`,
        userId: userAId,
        params: { uuid: childA1Uuid },
        activeChildUuid: childA1Uuid,
      }).event
    );
    expect(today1AfterDelete.has_assigned_plan).toBe(false);

    const db = getOwnerDb();
    const [child1Row] = await db
      .select()
      .from(childProfiles)
      .where(eq(childProfiles.uuid, childA1Uuid))
      .limit(1);
    const progressRows = await db
      .select()
      .from(childActivityProgress)
      .where(eq(childActivityProgress.childId, child1Row.id));
    expect(progressRows).toHaveLength(1);
  });
});
