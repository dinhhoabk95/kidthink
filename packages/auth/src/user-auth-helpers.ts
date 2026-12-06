import type { GenericEndpointContext } from "better-auth";
import { APIError, getSessionFromCtx, isAPIError } from "better-auth/api";
import {
  alignSessionCookieMaxAge,
  runBetterAuthCallback,
} from "./better-auth-error.js";
import { decodeUserStatusValue } from "./enum-values.js";
import type { AuthKeyspaceClient } from "./keyspace-secondary-storage.js";
import {
  getDummyPasswordHash,
  validatePasswordStrength,
  verifyPassword,
} from "./password.js";
import {
  consumePending2faRemember,
  hasDontRememberCookie,
  setPending2faRemember,
  setPendingConsentMeta,
} from "./user-auth-pending-state.js";
import type { UserAuthCallbacks } from "./user-auth-types.js";

export interface SignUpBodyPayload {
  email?: string;
  password?: string;
  name?: string;
  rememberMe?: boolean;
  accept_terms?: boolean;
  accept_privacy?: boolean;
  terms_requirement_at?: string | null;
  privacy_requirement_at?: string | null;
}

export interface SignInBodyPayload {
  email?: string;
  password?: string;
  rememberMe?: boolean;
  callbackURL?: string;
}

export interface PasskeyVerifyRegistrationBody {
  response?: object;
  name?: string;
  createSession?: boolean;
}

export type ReauthVerifyFn = (params: {
  readonly accountId: number;
  readonly sessionId: string;
  readonly createdAt: Date;
  readonly dbReauthAt: Date | null;
}) => Promise<void>;

export function extractClientIp(headers: Headers | undefined): string {
  const realIp = headers?.get("x-real-ip")?.trim();
  return realIp && realIp.length > 0 ? realIp : "127.0.0.1";
}

export function extractUserAgent(headers: Headers | undefined): string {
  return headers?.get("user-agent")?.trim() || "MindKid Browser";
}

export function assertActiveOrPendingUserStatus(
  status: string | number | undefined
): void {
  const normalized =
    status === undefined ? undefined : decodeUserStatusValue(status);
  if (normalized === "suspended") {
    throw new APIError("FORBIDDEN", {
      code: "ACCOUNT_SUSPENDED",
      message:
        "Tài khoản đang tạm khoá. Vui lòng liên hệ bộ phận hỗ trợ MindKid.",
    });
  }
  if (normalized === "deleted") {
    throw new APIError("FORBIDDEN", {
      code: "ACCOUNT_DELETED",
      message:
        "Tài khoản đang trong thời gian chờ xoá 30 ngày. Bạn có thể huỷ yêu cầu xoá để khôi phục.",
    });
  }
}

const INVALID_CREDENTIALS_MESSAGE = "Email hoặc mật khẩu không chính xác.";

function invalidCredentialsError(): APIError {
  return new APIError("UNAUTHORIZED", {
    code: "INVALID_CREDENTIALS",
    message: INVALID_CREDENTIALS_MESSAGE,
  });
}

/** Verify với hash thật, hoặc hash giả (giữ thời gian đều) rồi trả false khi không có hash. */
export async function proveSignInPassword(
  password: string,
  passwordHash: string | null | undefined
): Promise<boolean> {
  if (passwordHash) {
    return await verifyPassword(password, passwordHash);
  }
  await verifyPassword(password, getDummyPasswordHash());
  return false;
}

/**
 * BR-LGN-03: chỉ khi người gọi chứng minh được mật khẩu mới được biết tài khoản đang
 * suspended/deleted. Sai mật khẩu (hoặc không có hash) → lỗi chung như user không tồn tại.
 */
export async function assertStatusAfterPasswordProof(
  status: string | number | undefined,
  passwordHash: string | null | undefined,
  password: string
): Promise<void> {
  const normalized =
    status === undefined ? undefined : decodeUserStatusValue(status);
  if (
    (normalized === "suspended" || normalized === "deleted") &&
    !(await proveSignInPassword(password, passwordHash))
  ) {
    throw invalidCredentialsError();
  }
  assertActiveOrPendingUserStatus(status);
}

export function sanitizeAccountTokens<T extends object>(
  account: T,
  callbacks?: UserAuthCallbacks
): Promise<{ data: T }> {
  const sanitized = {
    ...account,
    accessToken: null as string | undefined | null,
    refreshToken: null as string | undefined | null,
    idToken: null as string | undefined | null,
    accessTokenExpiresAt: null as Date | undefined | null,
    refreshTokenExpiresAt: null as Date | undefined | null,
  };
  callbacks?.assertNoOAuthTokens?.({
    accessToken: sanitized.accessToken,
    refreshToken: sanitized.refreshToken,
    idToken: sanitized.idToken,
  });
  return Promise.resolve({ data: sanitized as T });
}

export async function resolveUserIsRemembered(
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
  const stored = await consumePending2faRemember(keyspace, "user", userId);
  if (stored !== undefined) {
    return stored;
  }
  if (typeof body?.rememberMe === "boolean") {
    return body.rememberMe;
  }
  return !hasDontRememberCookie(headers, "mindkid-user");
}

export async function handleUserSignInBefore(
  body: SignInBodyPayload,
  ipAddress: string,
  callbacks: UserAuthCallbacks | undefined,
  keyspace: AuthKeyspaceClient
) {
  const email = (body.email ?? "").trim().toLowerCase();
  await runBetterAuthCallback(async () => {
    await callbacks?.enforceRateLimit?.({
      routeClass: "auth:login",
      ipAddress,
      identifier: email || undefined,
    });
  });
  const normalizedRemember = body.rememberMe === true;

  if (email && callbacks?.getUserStatusByEmail) {
    const getStatusByEmail = callbacks.getUserStatusByEmail;
    const snapshot = await runBetterAuthCallback(() => getStatusByEmail(email));
    if (!snapshot?.hasPassword) {
      await verifyPassword(body.password ?? "", getDummyPasswordHash());
      throw new APIError("UNAUTHORIZED", {
        code: "INVALID_CREDENTIALS",
        message: "Email hoặc mật khẩu không chính xác.",
      });
    }
    await assertStatusAfterPasswordProof(
      snapshot.status,
      snapshot.passwordHash,
      body.password ?? ""
    );
    await setPending2faRemember(
      keyspace,
      "user",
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

export async function handleUserSignUpBefore(
  body: SignUpBodyPayload,
  ipAddress: string,
  userAgent: string,
  callbacks: UserAuthCallbacks | undefined,
  keyspace: AuthKeyspaceClient
): Promise<void> {
  const email = (body.email ?? "").trim().toLowerCase();
  await runBetterAuthCallback(async () => {
    await callbacks?.enforceRateLimit?.({
      routeClass: "auth:register",
      ipAddress,
      identifier: email || undefined,
    });
  });

  const strength = validatePasswordStrength(body.password ?? "");
  if (!strength.valid) {
    throw new APIError("UNPROCESSABLE_ENTITY", {
      code: "VALIDATION_FAILED",
      message: strength.reason ?? "Mật khẩu chưa đủ mạnh.",
    });
  }

  if (!(body.accept_terms === true && body.accept_privacy === true)) {
    throw new APIError("UNPROCESSABLE_ENTITY", {
      code: "VALIDATION_FAILED",
      message: "Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.",
    });
  }

  await runBetterAuthCallback(async () => {
    await callbacks?.validateConsentMarkers?.({
      termsRequirementAt: body.terms_requirement_at ?? null,
      privacyRequirementAt: body.privacy_requirement_at ?? null,
    });
  });

  if (email) {
    await setPendingConsentMeta(keyspace, email, { ipAddress, userAgent });
  }
}

export async function enforceSessionReauthWindow(input: {
  readonly resolvedSession: Awaited<ReturnType<typeof getSessionFromCtx>>;
  readonly freshAgeSeconds: number;
  readonly customVerify?: ReauthVerifyFn;
}): Promise<void> {
  const { resolvedSession, freshAgeSeconds, customVerify } = input;
  if (!(resolvedSession?.session && resolvedSession.user?.id)) {
    throw new APIError("UNAUTHORIZED", {
      code: "UNAUTHORIZED",
      message: "Bạn cần đăng nhập để tiếp tục.",
    });
  }
  const accountId = Number(resolvedSession.user.id);
  const sessionId = String(resolvedSession.session.id);
  const createdAt = new Date(resolvedSession.session.createdAt);
  const rawReauth = (
    resolvedSession.session as { reauthAt?: Date | string | null }
  ).reauthAt;
  const dbReauthAt = rawReauth ? new Date(rawReauth) : null;

  if (customVerify) {
    await runBetterAuthCallback(() =>
      customVerify({
        accountId,
        sessionId,
        createdAt,
        dbReauthAt,
      })
    );
    return;
  }

  if (!dbReauthAt || Number.isNaN(dbReauthAt.getTime())) {
    throw new APIError("PRECONDITION_REQUIRED", {
      code: "REAUTH_REQUIRED",
      message: "Vui lòng xác thực lại để tiếp tục thao tác nhạy cảm.",
    });
  }
  const ageMs = Date.now() - dbReauthAt.getTime();
  if (ageMs < 0 || ageMs > freshAgeSeconds * 1000) {
    throw new APIError("PRECONDITION_REQUIRED", {
      code: "REAUTH_REQUIRED",
      message: "Vui lòng xác thực lại để tiếp tục thao tác nhạy cảm.",
    });
  }
}

export async function enforceUserLinkOrUnlinkRules(
  path: string,
  resolvedSession: Awaited<ReturnType<typeof getSessionFromCtx>>,
  callbacks: UserAuthCallbacks | undefined,
  freshAgeSeconds: number
): Promise<void> {
  if (!(resolvedSession?.session && resolvedSession.user?.id)) {
    return;
  }
  await enforceSessionReauthWindow({
    resolvedSession,
    freshAgeSeconds,
    customVerify: callbacks?.verifySessionReauth
      ? async (params) => {
          await callbacks.verifySessionReauth?.({
            userId: params.accountId,
            sessionId: params.sessionId,
            createdAt: params.createdAt,
            dbReauthAt: params.dbReauthAt,
          });
        }
      : undefined,
  });

  if (path === "/unlink-account" && callbacks?.countUserLoginMethods) {
    const countMethods = callbacks.countUserLoginMethods;
    const userIdNum = Number(resolvedSession.user.id);
    const methodCount = await runBetterAuthCallback(() =>
      countMethods(userIdNum)
    );
    if (methodCount <= 1) {
      throw new APIError("BAD_REQUEST", {
        code: "LAST_LOGIN_METHOD",
        message: "Không thể gỡ phương thức đăng nhập cuối cùng của tài khoản.",
      });
    }
  }
}

export async function enforcePasskeyMutationBeforeHook(input: {
  readonly path: string;
  readonly ctx: GenericEndpointContext;
  readonly freshAgeSeconds: number;
  readonly customVerify?: ReauthVerifyFn;
  readonly countUserLoginMethods?: (userId: number) => Promise<number>;
}): Promise<{ context: { body: PasskeyVerifyRegistrationBody } } | undefined> {
  const resolvedSession = await getSessionFromCtx(input.ctx, {
    disableCookieCache: true,
  });
  await enforceSessionReauthWindow({
    resolvedSession,
    freshAgeSeconds: input.freshAgeSeconds,
    customVerify: input.customVerify,
  });

  if (
    input.path === "/passkey/delete-passkey" &&
    input.countUserLoginMethods &&
    resolvedSession?.user?.id
  ) {
    const countMethods = input.countUserLoginMethods;
    const uid = Number(resolvedSession.user.id);
    const methodCount = await runBetterAuthCallback(() => countMethods(uid));
    if (methodCount <= 1) {
      throw new APIError("BAD_REQUEST", {
        code: "LAST_LOGIN_METHOD",
        message: "Không thể gỡ phương thức đăng nhập cuối cùng của tài khoản.",
      });
    }
  }

  if (input.path === "/passkey/verify-registration") {
    const currentBody = (input.ctx.body ?? {}) as PasskeyVerifyRegistrationBody;
    return {
      context: {
        body: {
          ...currentBody,
          createSession: false,
        },
      },
    };
  }
  return undefined;
}

export async function revokeOtherInstanceSessions(input: {
  readonly accountId: number;
  readonly keepSessionToken: string;
  readonly internalAdapter: GenericEndpointContext["context"]["internalAdapter"];
  readonly customRevokeOtherSessions?: (
    accountId: number,
    keepSessionToken: string
  ) => Promise<void>;
}): Promise<void> {
  const {
    accountId,
    keepSessionToken,
    internalAdapter,
    customRevokeOtherSessions,
  } = input;
  if (customRevokeOtherSessions) {
    await runBetterAuthCallback(() =>
      customRevokeOtherSessions(accountId, keepSessionToken)
    );
    return;
  }
  const sessions = await internalAdapter.listSessions(String(accountId));
  const others = sessions.filter((sess) => sess.token !== keepSessionToken);
  await Promise.all(
    others.map((sess) => internalAdapter.deleteSession(sess.token))
  );
}

export async function shouldInvalidateGetSessionUser(
  returned: {
    user?: {
      id?: string | number;
      status?: string | number;
      uuid?: string;
      sessionVersion?: number | string;
    };
  } | null,
  callbacks: UserAuthCallbacks | undefined
): Promise<boolean> {
  if (!returned || isAPIError(returned) || !returned.user) {
    return false;
  }
  let effectiveStatus =
    returned.user.status === undefined
      ? undefined
      : decodeUserStatusValue(returned.user.status);
  if (callbacks?.getUserStatusById && returned.user.id !== undefined) {
    const getById = callbacks.getUserStatusById;
    const userIdNum = Number(returned.user.id);
    const live = await runBetterAuthCallback(() => getById(userIdNum));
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
    effectiveStatus = decodeUserStatusValue(live.status);
  }
  return effectiveStatus === "suspended" || effectiveStatus === "deleted";
}

function getContextResponseHeaders(
  ctx: GenericEndpointContext
): Headers | undefined {
  if (
    "responseHeaders" in ctx.context &&
    ctx.context.responseHeaders instanceof Headers
  ) {
    return ctx.context.responseHeaders;
  }
  return undefined;
}

export async function computeSessionReauthAt(input: {
  readonly pathStr: string;
  readonly userId: string | number;
  readonly snapshot2faEnabled: boolean;
  readonly ctx: GenericEndpointContext | null;
  readonly now: Date;
}): Promise<Date | null> {
  const { pathStr, userId, snapshot2faEnabled, ctx, now } = input;
  const isVerify2faPath =
    pathStr === "/two-factor/verify-totp" ||
    pathStr === "/two-factor/verify-backup-code";
  if (isVerify2faPath) {
    return now;
  }
  const isPre2faLoginPath =
    pathStr === "/sign-in/email" ||
    pathStr === "/sign-up/email" ||
    pathStr === "/passkey/verify-authentication" ||
    pathStr === "/sign-in/social" ||
    pathStr.startsWith("/callback/");
  if (!isPre2faLoginPath) {
    return null;
  }
  // BR-AUT-13: passkey (UV=required) là xác thực mạnh — fresh kể cả khi user bật 2FA.
  const isPasskeyPath = pathStr === "/passkey/verify-authentication";
  if (isPasskeyPath) {
    return now;
  }
  if (snapshot2faEnabled) {
    return null;
  }
  if (ctx?.context?.internalAdapter?.findUserById) {
    const dbUser = await ctx.context.internalAdapter
      .findUserById(String(userId))
      .catch(() => null);
    const userFlags = dbUser as {
      twoFactorEnabled?: boolean;
      mfaEnabled?: boolean;
    } | null;
    if (
      userFlags?.twoFactorEnabled === true ||
      userFlags?.mfaEnabled === true
    ) {
      return null;
    }
  }
  return now;
}

export function alignNewSessionCookies(
  ctx: GenericEndpointContext,
  cookiePrefix: string
): void {
  const newSession = ctx.context.newSession;
  if (!newSession?.session?.expiresAt) {
    return;
  }
  const ttlSeconds = Math.max(
    1,
    Math.round(
      (new Date(newSession.session.expiresAt).getTime() - Date.now()) / 1000
    )
  );
  alignSessionCookieMaxAge(
    getContextResponseHeaders(ctx),
    cookiePrefix,
    ttlSeconds
  );
  alignSessionCookieMaxAge(ctx.responseHeaders, cookiePrefix, ttlSeconds);
}
