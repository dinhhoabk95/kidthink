import { APIError, isAPIError } from "better-auth/api";
import { runBetterAuthCallback } from "./better-auth-error.js";
import type { AuthKeyspaceClient } from "./keyspace-secondary-storage.js";
import type { MfaAttemptGuard } from "./mfa-lockout.js";
import { getDummyPasswordHash, verifyPassword } from "./password.js";
import { proveSignInPassword } from "./user-auth-helpers.js";
import {
  consumePending2faRemember,
  hasDontRememberCookie,
  setPending2faRemember,
} from "./user-auth-pending-state.js";

export interface ManagerStatusSnapshot {
  readonly id: number;
  readonly uuid?: string;
  readonly isActive: boolean;
  readonly role: string | number;
  readonly sessionVersion?: number;
  readonly mfaEnabled?: boolean;
  /** Hash credential, chỉ để chứng minh mật khẩu trước khi lộ trạng thái ngừng hoạt động (BR-LGN-03). */
  readonly passwordHash?: string | null;
}

export type ManagerAuditAction =
  | "manager_login"
  | "manager_login_failed"
  | "manager_mfa_failed";

export interface ManagerAuthCallbacks {
  readonly getManagerStatusByEmail?: (
    email: string
  ) => Promise<ManagerStatusSnapshot | null>;
  readonly getManagerStatusById?: (
    managerId: number
  ) => Promise<ManagerStatusSnapshot | null>;
  readonly mirrorCredentialPassword?: (
    managerId: number,
    passwordHash: string
  ) => Promise<void>;
  readonly recordManagerAudit?: (input: {
    readonly action: ManagerAuditAction;
    readonly managerId: number | null;
    readonly ipAddress: string;
    readonly userAgent: string;
    readonly metadata?: { readonly email?: string };
  }) => Promise<void>;
  readonly enforceRateLimit?: (input: {
    readonly routeClass: string;
    readonly ipAddress: string;
    readonly identifier?: string;
    /** IP đã được middleware đếm trong cùng request — chỉ đếm trục account. */
    readonly skipIpCheck?: boolean;
  }) => Promise<void>;
  readonly verifySessionReauth?: (input: {
    readonly managerId: number;
    readonly sessionId: string;
    readonly createdAt: Date;
    readonly dbReauthAt: Date | null;
  }) => Promise<void>;
  readonly revokeOtherSessions?: (
    managerId: number,
    keepSessionToken: string
  ) => Promise<void>;
}

export interface ManagerSignInBody {
  email?: string;
  password?: string;
  rememberMe?: boolean;
  callbackURL?: string;
}

export async function resolveManagerIsRemembered(
  pathStr: string,
  userId: string,
  body: { rememberMe?: boolean } | null,
  headers: Headers | undefined,
  keyspace: AuthKeyspaceClient
): Promise<boolean> {
  if (pathStr === "/sign-in/email") {
    return body?.rememberMe === true;
  }
  if (!pathStr.startsWith("/two-factor/")) {
    return false;
  }
  const stored = await consumePending2faRemember(keyspace, "manager", userId);
  if (stored !== undefined) {
    return stored;
  }
  if (typeof body?.rememberMe === "boolean") {
    return body.rememberMe;
  }
  return !hasDontRememberCookie(headers, "mindkid-manager");
}

export async function handleManagerSignInBefore(
  body: ManagerSignInBody,
  ipAddress: string,
  userAgent: string,
  callbacks: ManagerAuthCallbacks | undefined,
  keyspace: AuthKeyspaceClient
) {
  const email = (body.email ?? "").trim().toLowerCase();
  await runBetterAuthCallback(async () => {
    await callbacks?.enforceRateLimit?.({
      routeClass: "auth:login",
      ipAddress,
      identifier: email ? `manager:${email}` : undefined,
    });
  });
  const normalizedRemember = body.rememberMe === true;

  if (email && callbacks?.getManagerStatusByEmail) {
    const getByEmail = callbacks.getManagerStatusByEmail;
    const snapshot = await runBetterAuthCallback(() => getByEmail(email));
    if (!snapshot) {
      await verifyPassword(body.password ?? "", getDummyPasswordHash());
      await runBetterAuthCallback(async () => {
        await callbacks.recordManagerAudit?.({
          action: "manager_login_failed",
          managerId: null,
          ipAddress,
          userAgent,
          metadata: { email },
        });
      });
      throw new APIError("UNAUTHORIZED", {
        code: "INVALID_CREDENTIALS",
        message: "Email hoặc mật khẩu không chính xác.",
      });
    }
    if (!snapshot.isActive) {
      const proven = await proveSignInPassword(
        body.password ?? "",
        snapshot.passwordHash
      );
      if (!proven) {
        throw new APIError("UNAUTHORIZED", {
          code: "INVALID_CREDENTIALS",
          message: "Email hoặc mật khẩu không chính xác.",
        });
      }
      throw new APIError("FORBIDDEN", {
        code: "ACCOUNT_SUSPENDED",
        message: "Tài khoản quản trị đang ngừng hoạt động.",
      });
    }
    await setPending2faRemember(
      keyspace,
      "manager",
      String(snapshot.id),
      normalizedRemember
    );
  }

  return {
    context: {
      body: {
        ...body,
        rememberMe: normalizedRemember,
      },
    },
  };
}

export async function shouldInvalidateManagerGetSession(
  returned: {
    user?: {
      id?: string | number;
      isActive?: boolean;
      uuid?: string;
      sessionVersion?: number | string;
    };
  } | null,
  callbacks: ManagerAuthCallbacks | undefined
): Promise<boolean> {
  if (!returned || isAPIError(returned) || !returned.user) {
    return false;
  }
  let activeFlag = returned.user.isActive !== false;
  if (callbacks?.getManagerStatusById && returned.user.id !== undefined) {
    const getById = callbacks.getManagerStatusById;
    const mgrIdNum = Number(returned.user.id);
    const live = await runBetterAuthCallback(() => getById(mgrIdNum));
    if (live === null) {
      return true;
    }
    if (returned.user.uuid && live.uuid && returned.user.uuid !== live.uuid) {
      return true;
    }
    if (
      returned.user.sessionVersion !== undefined &&
      live.sessionVersion !== undefined &&
      Number(returned.user.sessionVersion) !== Number(live.sessionVersion)
    ) {
      return true;
    }
    activeFlag = live.isActive;
  }
  return !activeFlag;
}

export async function handleManagerTwoFactorAfter(
  pendingMgrId: number | undefined,
  newSessionUserId: string | number | undefined,
  returnedIsError: boolean,
  ipAddress: string,
  userAgent: string,
  mfaGuard: MfaAttemptGuard,
  callbacks: ManagerAuthCallbacks | undefined
): Promise<void> {
  if (newSessionUserId !== undefined) {
    const mgrId = Number(newSessionUserId);
    await runBetterAuthCallback(() => mfaGuard.reset("manager", mgrId));
    await runBetterAuthCallback(async () => {
      await callbacks?.recordManagerAudit?.({
        action: "manager_login",
        managerId: mgrId,
        ipAddress,
        userAgent,
      });
    });
    return;
  }
  if (!returnedIsError) {
    return;
  }
  if (pendingMgrId !== undefined) {
    await runBetterAuthCallback(() =>
      mfaGuard.recordFailure("manager", pendingMgrId)
    );
  }
  await runBetterAuthCallback(async () => {
    await callbacks?.recordManagerAudit?.({
      action: "manager_mfa_failed",
      managerId: pendingMgrId ?? null,
      ipAddress,
      userAgent,
    });
  });
}
