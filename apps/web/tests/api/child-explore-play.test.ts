import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import { ACCESS_TIER_RANK, CURRICULUM_CATALOG } from "@mindkid/curriculum";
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
import { createEvent, type H3Event } from "h3";
import { beforeEach, describe, expect, it } from "vitest";
import explorePlayHandler from "#server/api/users/children/[uuid]/play/explore.get";
import recordProgressHandler from "#server/api/users/children/[uuid]/progress.post";
import { invalidateUserEntitlementsCache } from "#server/utils/entitlements-runtime";

interface CreatedUserEvent {
  readonly event: H3Event;
  readonly res: ServerResponse;
}

function createApiEvent(options: {
  readonly method: "GET" | "POST";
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

describe("Child Free Explore Play API (Ticket 03 — Seam 2)", () => {
  let userAId: number;
  let userBId: number;
  let toddlerChildAUuid: string;
  let preKChildAUuid: string;
  let archivedChildAUuid: string;
  let childBUuid: string;

  beforeEach(async () => {
    const db = getOwnerDb();
    const ts = `${Date.now()}_${Math.floor(Math.random() * 1_000_000)}`;

    const [userA] = await db
      .insert(users)
      .values({
        email: `cv2_exp_a_${ts}@tinimath.test`,
        passwordHash: "hash123",
        displayName: "Parent A",
      })
      .returning();
    userAId = userA.id;

    const [userB] = await db
      .insert(users)
      .values({
        email: `cv2_exp_b_${ts}@tinimath.test`,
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
    toddlerChildAUuid = childA1.uuid;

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
    preKChildAUuid = childA2.uuid;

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

  it("enforces auth, anti-IDOR (404), archived child (428), and active_child_id cookie match (428)", async () => {
    const unauth = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore`,
      params: { uuid: toddlerChildAUuid },
    });
    await expect(explorePlayHandler(unauth.event)).rejects.toBeInstanceOf(
      UnauthenticatedError
    );

    const idor = createApiEvent({
      method: "GET",
      path: `/api/users/children/${childBUuid}/play/explore`,
      userId: userAId,
      params: { uuid: childBUuid },
      activeChildUuid: childBUuid,
    });
    await expect(explorePlayHandler(idor.event)).rejects.toBeInstanceOf(
      NotFoundError
    );

    const archived = createApiEvent({
      method: "GET",
      path: `/api/users/children/${archivedChildAUuid}/play/explore`,
      userId: userAId,
      params: { uuid: archivedChildAUuid },
      activeChildUuid: archivedChildAUuid,
    });
    await expect(explorePlayHandler(archived.event)).rejects.toBeInstanceOf(
      NoActiveChildError
    );

    const missingCookie = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore`,
      userId: userAId,
      params: { uuid: toddlerChildAUuid },
    });
    await expect(
      explorePlayHandler(missingCookie.event)
    ).rejects.toBeInstanceOf(NoActiveChildError);

    const mismatchedCookie = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore`,
      userId: userAId,
      params: { uuid: toddlerChildAUuid },
      activeChildUuid: preKChildAUuid,
    });
    await expect(
      explorePlayHandler(mismatchedCookie.event)
    ).rejects.toBeInstanceOf(NoActiveChildError);
  });

  it("validates uuid param and strict query filters with 400 ValidationError", async () => {
    const badUuid = createApiEvent({
      method: "GET",
      path: "/api/users/children/not-a-uuid/play/explore",
      userId: userAId,
      params: { uuid: "not-a-uuid" },
      activeChildUuid: toddlerChildAUuid,
    });
    await expect(explorePlayHandler(badUuid.event)).rejects.toBeInstanceOf(
      ValidationError
    );

    const badTheme = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore?theme=unknown-theme`,
      userId: userAId,
      params: { uuid: toddlerChildAUuid },
      activeChildUuid: toddlerChildAUuid,
    });
    await expect(explorePlayHandler(badTheme.event)).rejects.toBeInstanceOf(
      ValidationError
    );

    const badDomain = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore?domain=quantum-physics`,
      userId: userAId,
      params: { uuid: toddlerChildAUuid },
      activeChildUuid: toddlerChildAUuid,
    });
    await expect(explorePlayHandler(badDomain.event)).rejects.toBeInstanceOf(
      ValidationError
    );

    const badKind = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore?activity_kind=invalid-kind`,
      userId: userAId,
      params: { uuid: toddlerChildAUuid },
      activeChildUuid: toddlerChildAUuid,
    });
    await expect(explorePlayHandler(badKind.event)).rejects.toBeInstanceOf(
      ValidationError
    );

    const badAge = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore?age_stage=teen-15-18`,
      userId: userAId,
      params: { uuid: toddlerChildAUuid },
      activeChildUuid: toddlerChildAUuid,
    });
    await expect(explorePlayHandler(badAge.event)).rejects.toBeInstanceOf(
      ValidationError
    );

    const unknownQueryKey = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore?extra_param=1`,
      userId: userAId,
      params: { uuid: toddlerChildAUuid },
      activeChildUuid: toddlerChildAUuid,
    });
    await expect(
      explorePlayHandler(unknownQueryKey.event)
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("sets Cache-Control: no-store and supports filtering without age-lock restrictions", async () => {
    const allUnitsCall = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore`,
      userId: userAId,
      params: { uuid: toddlerChildAUuid },
      activeChildUuid: toddlerChildAUuid,
    });
    const allResult = await explorePlayHandler(allUnitsCall.event);
    expect(allUnitsCall.res.getHeader("cache-control")).toBe("no-store");
    expect(allResult.total_units_count).toBe(CURRICULUM_CATALOG.units.length);
    expect(allResult.applied_filter).toEqual({
      theme: null,
      domain: null,
      activity_kind: null,
      age_stage: null,
    });
    expect(allResult.filter_options.themes.length).toBeGreaterThan(0);
    expect(allResult.filter_options.domains.length).toBeGreaterThan(0);
    expect(allResult.filter_options.activity_kinds.length).toBeGreaterThan(0);
    expect(allResult.filter_options.age_stages.length).toBe(4);

    const catalogUnits = CURRICULUM_CATALOG.units;
    const activityKindByKey = new Map(
      CURRICULUM_CATALOG.activities.map((activity) => [
        activity.key,
        activity.kind,
      ])
    );
    const unitKeysWhere = (
      predicate: (unit: (typeof catalogUnits)[number]) => boolean
    ): string[] => catalogUnits.filter(predicate).map((unit) => unit.key);
    const hasKind = (
      unit: (typeof catalogUnits)[number],
      kind: string
    ): boolean =>
      unit.activity_keys.some(
        (activityKey) => activityKindByKey.get(activityKey) === kind
      );

    // 2-year-old child can freely browse pre-k-5-6 units (no age lock)
    const preKFilterCall = createApiEvent({
      method: "GET",
      path: `/api/users/children/${toddlerChildAUuid}/play/explore?age_stage=pre-k-5-6`,
      userId: userAId,
      params: { uuid: toddlerChildAUuid },
      activeChildUuid: toddlerChildAUuid,
    });
    const preKResult = await explorePlayHandler(preKFilterCall.event);
    expect(preKResult.applied_filter.age_stage).toBe("pre-k-5-6");
    const expected_preKResult = unitKeysWhere(
      (unit) => unit.age_stage === "pre-k-5-6"
    );
    expect(expected_preKResult.length).toBeGreaterThan(0);
    expect(preKResult.units.map((u) => u.unit.key)).toEqual(
      expected_preKResult
    );

    // Filter by theme
    const themeResult = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore?theme=animals-around`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    const expected_themeResult = unitKeysWhere(
      (unit) => unit.theme_key === "animals-around"
    );
    expect(expected_themeResult.length).toBeGreaterThan(0);
    expect(themeResult.units.map((u) => u.unit.key)).toEqual(
      expected_themeResult
    );

    // Filter by domain
    const domainResult = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore?domain=music-rhythm`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    const expected_domainResult = unitKeysWhere((unit) =>
      unit.domain_keys.includes("music-rhythm")
    );
    expect(expected_domainResult.length).toBeGreaterThan(0);
    expect(domainResult.units.map((u) => u.unit.key)).toEqual(
      expected_domainResult
    );

    // Filter by activity_kind
    const kindResult = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore?activity_kind=story-rhyme`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    const expected_kindResult = unitKeysWhere((unit) =>
      hasKind(unit, "story-rhyme")
    );
    expect(expected_kindResult.length).toBeGreaterThan(0);
    expect(kindResult.units.map((u) => u.unit.key)).toEqual(
      expected_kindResult
    );

    // Filter by activity_kind: hai kind phản tư mới (oracle là catalog, thứ tự theo sample-units)
    const inquiryResult = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore?activity_kind=inquiry-dialogue`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    const expected_inquiryResult = unitKeysWhere((unit) =>
      hasKind(unit, "inquiry-dialogue")
    );
    expect(expected_inquiryResult.length).toBeGreaterThan(0);
    expect(inquiryResult.units.map((u) => u.unit.key)).toEqual(
      expected_inquiryResult
    );

    const milestoneResult = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore?activity_kind=milestone-check`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    const expected_milestoneResult = unitKeysWhere((unit) =>
      hasKind(unit, "milestone-check")
    );
    expect(expected_milestoneResult.length).toBeGreaterThan(0);
    expect(milestoneResult.units.map((u) => u.unit.key)).toEqual(
      expected_milestoneResult
    );

    // Combined filter: domain + age_stage
    const combinedResult = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore?domain=science-steam&age_stage=choi-4-5`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    expect(combinedResult.applied_filter).toEqual({
      theme: null,
      domain: "science-steam",
      activity_kind: null,
      age_stage: "choi-4-5",
    });
    const expected_combinedResult = unitKeysWhere(
      (unit) =>
        unit.domain_keys.includes("science-steam") &&
        unit.age_stage === "choi-4-5"
    );
    expect(expected_combinedResult.length).toBeGreaterThan(0);
    expect(combinedResult.units.map((u) => u.unit.key)).toEqual(
      expected_combinedResult
    );
  });

  it("strips locked unit payloads across login, standard, and premium tiers", async () => {
    const db = getOwnerDb();

    // 1. Login tier (no paid entitlements): 4 free + 1 login = 5 unlocked, 3 locked
    const loginRes = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    expect(loginRes.user_access_tier).toBe("login");
    const totalUnits = CURRICULUM_CATALOG.units.length;
    const tierLockedCount = (maxRank: number): number =>
      CURRICULUM_CATALOG.units.filter(
        (unit) => ACCESS_TIER_RANK[unit.access_tier] > maxRank
      ).length;
    const loginLockedCount = tierLockedCount(ACCESS_TIER_RANK.login);
    expect(loginRes.total_units_count).toBe(totalUnits);
    expect(loginRes.unlocked_units_count).toBe(totalUnits - loginLockedCount);
    expect(loginRes.locked_units_count).toBe(loginLockedCount);

    const loginLocked = loginRes.units.filter((u) => u.locked);
    const expectedLoginLockedKeys = CURRICULUM_CATALOG.units
      .filter(
        (unit) => ACCESS_TIER_RANK[unit.access_tier] > ACCESS_TIER_RANK.login
      )
      .map((unit) => unit.key);
    expect(expectedLoginLockedKeys.length).toBeGreaterThan(0);
    expect(loginLocked.map((u) => u.unit.key)).toEqual(expectedLoginLockedKeys);
    for (const lockedUnit of loginLocked) {
      assertNoStrippedPayloadLeaks(JSON.stringify(lockedUnit));
      expect(lockedUnit.required_tier).toBe(lockedUnit.unit.access_tier);
      for (const act of lockedUnit.activity_items) {
        // Khoá theo hạng của chính activity (unit khoá có thể chứa activity hạng thấp hơn).
        const actLocked =
          ACCESS_TIER_RANK[act.access_tier] > ACCESS_TIER_RANK.login;
        expect(act.locked).toBe(actLocked);
        expect(act.required_tier).toBe(actLocked ? act.access_tier : null);
      }
    }

    // 2. Standard tier: 4 free + 1 login + 2 standard = 7 unlocked, 1 locked (premium)
    await db
      .insert(entitlementKeys)
      .values({
        key: "play_standard_games",
        group: ENTITLEMENT_GROUP.CONTENT,
        label: "Chơi game tiêu chuẩn",
      })
      .onConflictDoNothing();
    await db.insert(entitlements).values({
      userId: userAId,
      entitlementKey: "play_standard_games",
      source: ENTITLEMENT_SOURCE.MANUAL_GRANT,
      status: ENTITLEMENT_STATUS.ACTIVE,
      grantedAt: new Date(),
      expiresAt: new Date(Date.now() + 86_400_000),
    });
    await invalidateUserEntitlementsCache(userAId);

    const standardRes = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    expect(standardRes.user_access_tier).toBe("standard");
    const standardLockedCount = tierLockedCount(ACCESS_TIER_RANK.standard);
    expect(standardRes.unlocked_units_count).toBe(
      totalUnits - standardLockedCount
    );
    expect(standardRes.locked_units_count).toBe(standardLockedCount);
    const standardLocked = standardRes.units.filter((u) => u.locked);
    expect(standardLocked[0]?.unit.key).toBe("prek-traffic-logic-premium");
    expect(standardLocked[0]?.required_tier).toBe("premium");
    assertNoStrippedPayloadLeaks(JSON.stringify(standardLocked));

    // 3. Premium tier: all 8 unlocked, 0 locked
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

    const premiumRes = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    expect(premiumRes.user_access_tier).toBe("premium");
    expect(premiumRes.unlocked_units_count).toBe(totalUnits);
    expect(premiumRes.locked_units_count).toBe(0);
    for (const unitEntry of premiumRes.units) {
      expect(unitEntry.locked).toBe(false);
      expect(unitEntry.required_tier).toBeNull();
    }
  });

  it("saves standalone progress from Free Explore without an assigned program plan and isolates per child", async () => {
    const saved = await recordProgressHandler(
      createApiEvent({
        method: "POST",
        path: `/api/users/children/${toddlerChildAUuid}/progress`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
        body: {
          unit_key: "toddler-family-sounds",
          activity_key: "toddler-family-explore-card",
          status: "completed",
        },
      }).event
    );
    expect(saved.status).toBe("completed");
    expect(saved.completed_count).toBe(1);

    const exploreChildA1 = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${toddlerChildAUuid}/play/explore?theme=family-home`,
        userId: userAId,
        params: { uuid: toddlerChildAUuid },
        activeChildUuid: toddlerChildAUuid,
      }).event
    );
    const familyUnitA1 = exploreChildA1.units.find(
      (u) => u.unit.key === "toddler-family-sounds"
    );
    expect(familyUnitA1).toBeDefined();
    expect(familyUnitA1?.status).toBe("in_progress");
    expect(familyUnitA1?.completed_activity_count).toBe(1);
    expect(familyUnitA1?.total_activity_count).toBe(2);
    const cardItem = familyUnitA1?.activity_items.find(
      (a) => a.activity_key === "toddler-family-explore-card"
    );
    expect(cardItem?.status).toBe("completed");
    expect(cardItem?.completed_count).toBe(1);
    expect(cardItem?.last_played_at).not.toBeNull();

    // Sibling child remains not_started
    const exploreChildA2 = await explorePlayHandler(
      createApiEvent({
        method: "GET",
        path: `/api/users/children/${preKChildAUuid}/play/explore?theme=family-home`,
        userId: userAId,
        params: { uuid: preKChildAUuid },
        activeChildUuid: preKChildAUuid,
      }).event
    );
    const familyUnitA2 = exploreChildA2.units.find(
      (u) => u.unit.key === "toddler-family-sounds"
    );
    expect(familyUnitA2?.status).toBe("not_started");
    expect(familyUnitA2?.completed_activity_count).toBe(0);
    expect(familyUnitA2?.activity_items[0]?.completed_count).toBe(0);
  });

  it("rejects POST /progress on a locked unit/activity with TierLockedError (403)", async () => {
    await expect(
      recordProgressHandler(
        createApiEvent({
          method: "POST",
          path: `/api/users/children/${toddlerChildAUuid}/progress`,
          userId: userAId,
          params: { uuid: toddlerChildAUuid },
          activeChildUuid: toddlerChildAUuid,
          body: {
            unit_key: "choi-shokuiku-veggie-standard",
            activity_key: "choi-shokuiku-explore-card",
            status: "completed",
          },
        }).event
      )
    ).rejects.toBeInstanceOf(TierLockedError);
  });
});
