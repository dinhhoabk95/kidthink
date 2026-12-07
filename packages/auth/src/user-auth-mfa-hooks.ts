import type { GenericEndpointContext } from "better-auth";
import { APIError, getOAuthState, getSessionFromCtx } from "better-auth/api";
import { deleteSessionCookie } from "better-auth/cookies";
import { symmetricDecrypt } from "better-auth/crypto";
import { runBetterAuthCallback } from "./better-auth-error.js";
import type { AuthInstanceNamespace } from "./hmac-secret.js";
import {
  type AuthKeyspaceClient,
  generateTokenHex,
} from "./keyspace-secondary-storage.js";
import type { MfaAttemptGuard } from "./mfa-lockout.js";
import { sanitizeRedirectTarget } from "./redirect-target.js";
import { verifyBetterAuthTotp } from "./totp-verify.js";
import {
  enforceSessionReauthWindow,
  type ReauthVerifyFn,
} from "./user-auth-helpers.js";
import {
  PENDING_AUTH_STATE_TTL_SECONDS,
  readCookieFromHeader,
  readPending2faAccountByCookie,
  setPending2faAccountByCookie,
  setPending2faRemember,
} from "./user-auth-pending-state.js";

const SIX_DIGIT_TOTP_PATTERN = /^\d{6}$/;

interface TotpBodyPayload {
  totp?: string;
  code?: string;
}

interface TwoFactorTableRecord {
  id: string | number;
  userId: string | number;
  secret: string;
  verified?: boolean | null;
}

function stripBase32Prefix(secret: string): string {
  return secret.startsWith("base32:") ? secret.slice(7) : secret;
}

async function decryptTwoFactorSecret(
  ctx: GenericEndpointContext,
  storedSecret: string
): Promise<string> {
  try {
    const decrypted = await symmetricDecrypt({
      key: ctx.context.secretConfig,
      data: storedSecret,
    });
    return stripBase32Prefix(decrypted);
  } catch {
    return stripBase32Prefix(storedSecret);
  }
}

export async function enforceTotpStepUpForSensitiveMfaAction(input: {
  readonly ctx: GenericEndpointContext;
  readonly resolvedSession: Awaited<ReturnType<typeof getSessionFromCtx>>;
  readonly namespace: AuthInstanceNamespace;
  readonly rootSecret: string;
  readonly freshAgeSeconds: number;
  readonly mfaGuard: MfaAttemptGuard;
  readonly verifySessionReauth?: ReauthVerifyFn;
}): Promise<void> {
  const {
    ctx,
    resolvedSession,
    namespace,
    rootSecret,
    freshAgeSeconds,
    mfaGuard,
    verifySessionReauth,
  } = input;

  await enforceSessionReauthWindow({
    resolvedSession,
    freshAgeSeconds,
    customVerify: verifySessionReauth,
  });

  if (!resolvedSession?.user?.id) {
    throw new APIError("UNAUTHORIZED", {
      code: "UNAUTHORIZED",
      message: "Bạn cần đăng nhập để tiếp tục.",
    });
  }

  const accountId = Number(resolvedSession.user.id);
  await runBetterAuthCallback(() =>
    mfaGuard.assertNotLocked(namespace, accountId)
  );

  const twoFactorRecord =
    await ctx.context.adapter.findOne<TwoFactorTableRecord>({
      model: "twoFactor",
      where: [{ field: "userId", value: resolvedSession.user.id }],
    });
  if (
    !twoFactorRecord ||
    twoFactorRecord.verified === false ||
    !twoFactorRecord.secret
  ) {
    throw new APIError("BAD_REQUEST", {
      code: "TWO_FACTOR_NOT_ENABLED",
      message: "Xác thực hai yếu tố chưa được kích hoạt.",
    });
  }

  const headerCode = ctx.headers?.get("x-mindkid-totp")?.trim() ?? "";
  const bodyObj = (ctx.body ?? null) as TotpBodyPayload | null;
  const bodyCode = (bodyObj?.totp ?? bodyObj?.code ?? "").trim();
  const totpCode = headerCode || bodyCode;

  const candidateSecret = await decryptTwoFactorSecret(
    ctx,
    twoFactorRecord.secret
  );
  const isValid =
    SIX_DIGIT_TOTP_PATTERN.test(totpCode) &&
    (await verifyBetterAuthTotp({
      storedSecret: candidateSecret,
      rootSecret,
      namespace,
      code: totpCode,
    }));

  if (!isValid) {
    await runBetterAuthCallback(() =>
      mfaGuard.recordFailure(namespace, accountId)
    );
    throw new APIError("UNAUTHORIZED", {
      code: "MFA_INVALID_CODE",
      message: "Mã xác thực hai yếu tố không chính xác.",
    });
  }

  await runBetterAuthCallback(() => mfaGuard.reset(namespace, accountId));
}

export async function issueTwoFactorChallengeAndRevokeSession(input: {
  readonly ctx: GenericEndpointContext;
  readonly namespace: AuthInstanceNamespace;
  readonly keyspace: AuthKeyspaceClient;
  readonly rememberMe?: boolean;
}): Promise<void> {
  const { ctx, namespace, keyspace, rememberMe = false } = input;
  const newSession = ctx.context.newSession;
  if (!(newSession?.session && newSession.user?.id)) {
    return;
  }
  const userId = String(newSession.user.id);
  const sessionToken = newSession.session.token;

  await ctx.context.internalAdapter.deleteSession(sessionToken);
  deleteSessionCookie(ctx, true);
  ctx.context.setNewSession(null);

  const maxAgeSeconds = PENDING_AUTH_STATE_TTL_SECONDS;
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000);
  const identifier = `two-factor-${generateTokenHex(16)}`;

  await ctx.context.internalAdapter.createVerificationValue({
    identifier,
    value: userId,
    expiresAt,
  });
  await ctx.context.internalAdapter.createVerificationValue({
    identifier: `2fa-attempts-${identifier}`,
    value: "0",
    expiresAt,
  });

  const tfCookie = ctx.context.createAuthCookie("two_factor", {
    maxAge: maxAgeSeconds,
  });
  await ctx.setSignedCookie(
    tfCookie.name,
    identifier,
    ctx.context.secret,
    tfCookie.attributes
  );

  await setPending2faRemember(keyspace, namespace, userId, rememberMe);
}

export async function enforcePendingTwoFactorGuard(input: {
  readonly namespace: AuthInstanceNamespace;
  readonly rawCookieVal: string | null;
  readonly signedTf: string | false | null | undefined;
  readonly findVerificationValue: (
    identifier: string
  ) => Promise<{ value: string } | null>;
  readonly keyspace: AuthKeyspaceClient;
  readonly mfaGuard: MfaAttemptGuard;
}): Promise<number | undefined> {
  if (typeof input.signedTf !== "string" || input.signedTf.length === 0) {
    return undefined;
  }
  const ver = await input.findVerificationValue(input.signedTf);
  const targetAccountId = ver ? Number(ver.value) : Number.NaN;
  if (!Number.isInteger(targetAccountId) || targetAccountId <= 0) {
    if (input.rawCookieVal) {
      const cachedAccountId = await readPending2faAccountByCookie(
        input.keyspace,
        input.namespace,
        input.rawCookieVal
      );
      if (cachedAccountId !== undefined) {
        await runBetterAuthCallback(() =>
          input.mfaGuard.assertNotLocked(input.namespace, cachedAccountId)
        );
        return cachedAccountId;
      }
    }
    return undefined;
  }
  if (input.rawCookieVal) {
    await setPending2faAccountByCookie(
      input.keyspace,
      input.namespace,
      input.rawCookieVal,
      targetAccountId
    );
  }
  await runBetterAuthCallback(() =>
    input.mfaGuard.assertNotLocked(input.namespace, targetAccountId)
  );
  return targetAccountId;
}

export function stripTrustDeviceCookieFromHeaders(
  headers: Headers | undefined,
  cookiePrefix: string
): void {
  if (!headers) {
    return;
  }
  const rawCookie = headers.get("cookie");
  if (!rawCookie) {
    return;
  }
  const exactName = `${cookiePrefix}.trust_device`;
  const secureName = `__Secure-${exactName}`;
  const kept = rawCookie
    .split(";")
    .map((part) => part.trim())
    .filter((part) => {
      if (!part) {
        return false;
      }
      const eqIdx = part.indexOf("=");
      const name = (eqIdx === -1 ? part : part.slice(0, eqIdx)).trim();
      return name !== exactName && name !== secureName;
    });
  if (kept.length === 0) {
    headers.delete("cookie");
  } else {
    headers.set("cookie", kept.join("; "));
  }
}

export async function handleTwoFactorVerifyBeforeHook(input: {
  readonly ctx: GenericEndpointContext;
  readonly path: string;
  readonly namespace: AuthInstanceNamespace;
  readonly keyspace: AuthKeyspaceClient;
  readonly mfaGuard: MfaAttemptGuard;
  readonly pendingAuthAccountByCtx: WeakMap<object, number>;
  readonly pendingMfaActivationByCtx: WeakMap<object, number>;
  /**
   * Trục account của `auth:mfa` (BR-RTL-01): trục IP đã do middleware đếm, nhưng
   * một IP đổi liên tục vẫn dò được mã TOTP của một tài khoản.
   */
  readonly enforceAccountRateLimit?: (accountId: number) => Promise<void>;
}): Promise<
  | {
      readonly context: {
        readonly body: Record<
          string,
          string | number | boolean | null | undefined
        >;
      };
    }
  | undefined
> {
  const {
    ctx,
    path,
    namespace,
    keyspace,
    mfaGuard,
    pendingAuthAccountByCtx,
    pendingMfaActivationByCtx,
    enforceAccountRateLimit,
  } = input;
  const tfCookie = ctx.context.createAuthCookie("two_factor");
  const signedTf = await ctx.getSignedCookie(tfCookie.name, ctx.context.secret);
  if (typeof signedTf === "string" && signedTf.length > 0) {
    const pendingAccountId = await enforcePendingTwoFactorGuard({
      namespace,
      rawCookieVal: readCookieFromHeader(ctx.headers, tfCookie.name),
      signedTf,
      findVerificationValue: (id) =>
        ctx.context.internalAdapter.findVerificationValue(id),
      keyspace,
      mfaGuard,
    });
    if (pendingAccountId !== undefined) {
      await enforceAccountRateLimit?.(pendingAccountId);
    }
    return forceDisableTrustDevice(ctx);
  }

  const activeSession = await getSessionFromCtx(ctx, {
    disableCookieCache: true,
  });
  if (!(activeSession?.session && activeSession.user?.id)) {
    return forceDisableTrustDevice(ctx);
  }
  const accountId = Number(activeSession.user.id);
  pendingAuthAccountByCtx.set(ctx.context, accountId);
  await runBetterAuthCallback(() =>
    mfaGuard.assertNotLocked(namespace, accountId)
  );
  await enforceAccountRateLimit?.(accountId);
  const userFlags = activeSession.user as {
    twoFactorEnabled?: boolean;
    mfaEnabled?: boolean;
  };
  if (
    path === "/two-factor/verify-totp" &&
    !userFlags.twoFactorEnabled &&
    !userFlags.mfaEnabled
  ) {
    pendingMfaActivationByCtx.set(ctx.context, accountId);
  }
  return forceDisableTrustDevice(ctx);
}

function forceDisableTrustDevice(ctx: GenericEndpointContext):
  | {
      readonly context: {
        readonly body: Record<
          string,
          string | number | boolean | null | undefined
        >;
      };
    }
  | undefined {
  if (ctx.body && typeof ctx.body === "object" && !Array.isArray(ctx.body)) {
    const bodyObj = ctx.body as Record<
      string,
      string | number | boolean | null | undefined
    >;
    if ("trustDevice" in bodyObj) {
      return {
        context: {
          body: {
            ...bodyObj,
            trustDevice: false,
          },
        },
      };
    }
  }
  return undefined;
}

export async function resolvePendingTwoFactorAccountId(input: {
  readonly ctx: GenericEndpointContext;
  readonly namespace: AuthInstanceNamespace;
  readonly keyspace: AuthKeyspaceClient;
  readonly rawTf: string | null;
  readonly tfCookieName: string;
  readonly pendingAuthAccountByCtx: WeakMap<object, number>;
}): Promise<number | undefined> {
  const {
    ctx,
    namespace,
    keyspace,
    rawTf,
    tfCookieName,
    pendingAuthAccountByCtx,
  } = input;
  if (rawTf) {
    const cached = await readPending2faAccountByCookie(
      keyspace,
      namespace,
      rawTf
    );
    if (cached !== undefined) {
      return cached;
    }
    const signedTf = await ctx.getSignedCookie(
      tfCookieName,
      ctx.context.secret
    );
    if (typeof signedTf === "string" && signedTf.length > 0) {
      const ver =
        await ctx.context.internalAdapter.findVerificationValue(signedTf);
      const parsed = ver ? Number(ver.value) : Number.NaN;
      if (Number.isInteger(parsed) && parsed > 0) {
        return parsed;
      }
    }
  }
  return pendingAuthAccountByCtx.get(ctx.context);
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

export async function handleOAuthSignInMfaAfter(input: {
  readonly ctx: GenericEndpointContext;
  readonly keyspace: AuthKeyspaceClient;
  readonly siteUrl: string;
}) {
  const { ctx, keyspace, siteUrl } = input;
  const userWith2fa = ctx.context.newSession?.user as
    | { twoFactorEnabled?: boolean }
    | undefined;
  if (userWith2fa?.twoFactorEnabled !== true) {
    return undefined;
  }
  const oauthState = await getOAuthState().catch(() => null);
  if (oauthState?.link) {
    return undefined;
  }

  await issueTwoFactorChallengeAndRevokeSession({
    ctx,
    namespace: "user",
    keyspace,
    rememberMe: false,
  });

  if (ctx.path?.startsWith("/callback/")) {
    const rawCallback =
      typeof oauthState?.callbackURL === "string"
        ? oauthState.callbackURL
        : (getContextResponseHeaders(ctx)?.get("location") ?? null);
    const safeRelative = sanitizeRedirectTarget(rawCallback, "");
    const redirectUrl = new URL("/login", siteUrl);
    redirectUrl.searchParams.set("mfa", "1");
    if (safeRelative) {
      redirectUrl.searchParams.set("callbackURL", safeRelative);
    }
    throw ctx.redirect(redirectUrl.toString());
  }

  return ctx.json({
    twoFactorRedirect: true,
    twoFactorMethods: ["totp"],
  });
}
