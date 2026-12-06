import {
  hashPassword,
  InMemoryAuthKeyspace,
  setAuthKeyspaceClient,
} from "@mindkid/auth";
import {
  auditLogs,
  getOwnerDb,
  MANAGER_ROLE,
  managerSessions,
  managers,
  managerTwoFactors,
} from "@mindkid/db";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import resetMfaHandler from "#server/api/managers/managers/[uuid]/reset-mfa.post";

interface Actor {
  id: number;
  uuid: string;
}

let admin: Actor = { id: 0, uuid: "" };
let reviewer: Actor = { id: 0, uuid: "" };
let target: Actor = { id: 0, uuid: "" };
let plain: Actor = { id: 0, uuid: "" };

async function createManager(tag: string, mfaEnabled: boolean): Promise<Actor> {
  const db = getOwnerDb();
  const [row] = await db
    .insert(managers)
    .values({
      email: `mfa-reset-${tag}-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}@mindkid.vn`,
      passwordHash: await hashPassword("AdminPassword123!"),
      displayName: tag,
      role: MANAGER_ROLE.SUPER_ADMIN,
      isActive: true,
      mfaEnabled,
    })
    .returning({ id: managers.id, uuid: managers.uuid });
  if (!row) {
    throw new Error("Failed to insert manager");
  }
  return row;
}

beforeAll(async () => {
  setAuthKeyspaceClient(new InMemoryAuthKeyspace());
  admin = await createManager("admin", true);
  reviewer = await createManager("reviewer", true);
  target = await createManager("target", true);
  plain = await createManager("plain", false);

  const db = getOwnerDb();
  await db.insert(managerTwoFactors).values({
    userId: target.id,
    secret: "encrypted-totp-secret",
    backupCodes: "encrypted-backup-codes",
    verified: true,
  });
  await db.insert(managerSessions).values({
    userId: target.id,
    token: `mgr-sess-tok-${Date.now()}`,
    expiresAt: new Date(Date.now() + 3_600_000),
    authMethod: "password",
  });
});

afterAll(async () => {
  const db = getOwnerDb();
  for (const m of [admin, reviewer, target, plain]) {
    await db
      .delete(managers)
      .where(eq(managers.id, m.id))
      .catch(() => undefined);
  }
});

function eventFor(
  actor: Actor,
  role: "super_admin" | "content_reviewer",
  targetUuid: string,
  reauthAt: Date | null
) {
  return {
    method: "POST",
    node: {
      req: {
        method: "POST",
        url: "/api/managers/managers/x/reset-mfa",
        headers: {
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "sec-fetch-site": "same-origin",
          "user-agent": "VitestRunner/1.0",
        },
      },
      res: { statusCode: 200, setHeader: () => undefined },
    },
    context: {
      manager: {
        mfa_enabled: true,
        manager_id: actor.id,
        display_name: "x",
        role,
        session_id: `sess_${actor.id}`,
        reauth_at: reauthAt ?? undefined,
      },
      params: { uuid: targetUuid },
    },
  } as never;
}

async function statusOf(code: () => Promise<object>): Promise<number> {
  try {
    await code();
  } catch (err) {
    const e = err as { statusCode?: number; status?: number };
    return e.statusCode ?? e.status ?? 0;
  }
  return 200;
}

describe("UC-010 Super Admin đặt lại MFA của Manager (Better Auth)", () => {
  it("A1/BR-002: vai trò khác Super Admin bị từ chối, MFA không đổi", async () => {
    const status = await statusOf(() =>
      resetMfaHandler(
        eventFor(reviewer, "content_reviewer", target.uuid, new Date())
      )
    );
    expect(status).toBe(403);
    const [row] = await getOwnerDb()
      .select()
      .from(managers)
      .where(eq(managers.id, target.id));
    expect(row?.mfaEnabled).toBe(true);
  });

  it("A2/BR-003: quá 5 phút xác minh lại thì 428 và MFA không đổi", async () => {
    const stale = new Date(Date.now() - 10 * 60 * 1000);
    expect(
      await statusOf(() =>
        resetMfaHandler(eventFor(admin, "super_admin", target.uuid, stale))
      )
    ).toBe(428);
    expect(
      await statusOf(() =>
        resetMfaHandler(eventFor(admin, "super_admin", target.uuid, null))
      )
    ).toBe(428);
  });

  it("không tự đặt lại chính mình và không đặt lại Manager chưa bật MFA", async () => {
    expect(
      await statusOf(() =>
        resetMfaHandler(eventFor(admin, "super_admin", admin.uuid, new Date()))
      )
    ).toBeGreaterThanOrEqual(400);
    expect(
      await statusOf(() =>
        resetMfaHandler(eventFor(admin, "super_admin", plain.uuid, new Date()))
      )
    ).toBeGreaterThanOrEqual(400);
  });

  it("BR-001: đặt lại xoá manager_two_factors, tắt mfaEnabled, thu hồi manager_sessions và ghi audit", async () => {
    const db = getOwnerDb();

    const res = (await resetMfaHandler(
      eventFor(admin, "super_admin", target.uuid, new Date())
    )) as { success: boolean };
    expect(res.success).toBe(true);

    const [row] = await db
      .select()
      .from(managers)
      .where(eq(managers.id, target.id));
    expect(row?.mfaEnabled).toBe(false);

    const tfRows = await db
      .select()
      .from(managerTwoFactors)
      .where(eq(managerTwoFactors.userId, target.id));
    expect(tfRows).toHaveLength(0);

    const sessRows = await db
      .select()
      .from(managerSessions)
      .where(eq(managerSessions.userId, target.id));
    expect(sessRows).toHaveLength(0);

    const logs = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, "manager_mfa_reset"));
    expect(
      logs.some(
        (l) => l.actorId === admin.id && l.entityId === target.id.toString()
      )
    ).toBe(true);
  });
});
