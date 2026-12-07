import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { type BetterAuthPlugin, betterAuth } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
  isAPIError,
} from "better-auth/api";
import { deleteSessionCookie } from "better-auth/cookies";
import { twoFactor } from "better-auth/plugins";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import {
  runBetterAuthCallback,
  wrapSecondaryStorageForBetterAuth,
} from "./better-auth-error.js";
import { DB_AUTH_METHOD, DB_MANAGER_ROLE } from "./enum-values.js";
import { deriveInstanceSecret } from "./hmac-secret.js";
import {
  type AuthKeyspaceClient,
  createKeyspaceSecondaryStorage,
} from "./keyspace-secondary-storage.js";
import {
  handleManagerSignInBefore,
  handleManagerTwoFactorAfter,
  type ManagerAuthCallbacks,
  type ManagerSignInBody,
  resolveManagerIsRemembered,
  shouldInvalidateManagerGetSession,
} from "./manager-auth-helpers.js";
import {
  MFA_LOCK_SECONDS,
  MFA_MAX_FAILURES,
  MfaAttemptGuard,
} from "./mfa-lockout.js";
import { hashPassword, verifyPassword } from "./password.js";
import {
  alignNewSessionCookies,
  computeSessionReauthAt,
  enforcePasskeyMutationBeforeHook,
  extractClientIp,
  revokeOtherInstanceSessions,
  sanitizeAccountTokens,
} from "./user-auth-helpers.js";
import {
  enforceTotpStepUpForSensitiveMfaAction,
  handleTwoFactorVerifyBeforeHook,
  issueTwoFactorChallengeAndRevokeSession,
  resolvePendingTwoFactorAccountId,
  stripTrustDeviceCookieFromHeaders,
} from "./user-auth-mfa-hooks.js";
import {
  clearPending2faAccountByCookie,
  readCookieFromHeader,
} from "./user-auth-pending-state.js";
import {
  REAUTH_FRESH_AGE_SECONDS,
  REMEMBER_MAX_TTL_SECONDS,
  SESSION_DEFAULT_TTL_SECONDS,
} from "./user-better-auth.js";

export type {
  ManagerAuditAction,
  ManagerAuthCallbacks,
  ManagerStatusSnapshot,
} from "./manager-auth-helpers.js";

export interface ManagerAuthSchemaTables {
  readonly managers: SQLiteTable;
  readonly managerAccounts: SQLiteTable;
  readonly managerSessions: SQLiteTable;
  readonly managerVerifications: SQLiteTable;
  readonly managerTwoFactors: SQLiteTable;
  readonly managerPasskeys: SQLiteTable;
}

export interface CreateMindKidManagerAuthDeps {
  readonly db: Parameters<typeof drizzleAdapter>[0];
  readonly schema: ManagerAuthSchemaTables;
  readonly keyspace: AuthKeyspaceClient;
  readonly rootSecret: string;
  readonly siteUrl: string;
  readonly trustedOrigins: readonly string[];
  readonly isProduction: boolean;
  readonly rpId?: string;
  readonly callbacks?: ManagerAuthCallbacks;
}

const DISABLED_MANAGER_PATHS: ReadonlySet<string> = new Set([
  "/two-factor/get-totp-uri",
  "/two-factor/disable",
  "/two-factor/send-otp",
  "/two-factor/verify-otp",
]);

function assertManagerAllowedAuthPath(path: string): void {
  if (path === "/sign-up/email") {
    throw new APIError("FORBIDDEN", {
      code: "FORBIDDEN",
      message: "Tài khoản quản trị không cho phép đăng ký công khai.",
    });
  }
  if (DISABLED_MANAGER_PATHS.has(path)) {
    throw new APIError("FORBIDDEN", {
      code: "FORBIDDEN",
      message: "Đường dẫn này đã bị vô hiệu hoá cho tài khoản quản trị.",
    });
  }
}

function extractUa(headers: Headers | undefined): string {
  return headers?.get("user-agent")?.trim() || "MindKid Admin Browser";
}

export function createMindKidManagerAuth(deps: CreateMindKidManagerAuthDeps) {
  const resolvedRpId = deps.rpId ?? new URL(deps.siteUrl).hostname;
  const secondaryStorage = wrapSecondaryStorageForBetterAuth(
    createKeyspaceSecondaryStorage(deps.keyspace, "manager")
  );
  const mfaGuard = new MfaAttemptGuard(deps.keyspace);
  const pendingAuth2faManagerByCtx = new WeakMap<object, number>();
  const pendingMfaActivationByCtx = new WeakMap<object, number>();

  const handleManagerVerify2faAfter = async (
    ctx: Parameters<Parameters<typeof createAuthMiddleware>[0]>[0],
    ipAddress: string,
    userAgent: string
  ) => {
    const tfCookie = ctx.context.createAuthCookie("two_factor");
    const rawTf = readCookieFromHeader(ctx.headers, tfCookie.name);
    const pendingMgrId = await resolvePendingTwoFactorAccountId({
      ctx,
      namespace: "manager",
      keyspace: deps.keyspace,
      rawTf,
      tfCookieName: tfCookie.name,
      pendingAuthAccountByCtx: pendingAuth2faManagerByCtx,
    });
    const returnedIsError = isAPIError(ctx.context.returned);
    const activeSession = ctx.context.newSession ?? ctx.context.session;
    const verifiedMgrId =
      !returnedIsError && activeSession?.user?.id
        ? activeSession.user.id
        : undefined;
    await handleManagerTwoFactorAfter(
      pendingMgrId,
      verifiedMgrId,
      returnedIsError,
      ipAddress,
      userAgent,
      mfaGuard,
      deps.callbacks
    );

    if (returnedIsError || !activeSession?.user?.id) {
      return;
    }
    if (rawTf) {
      await clearPending2faAccountByCookie(deps.keyspace, "manager", rawTf);
    }
    if (pendingMfaActivationByCtx.get(ctx.context) !== undefined) {
      await revokeOtherInstanceSessions({
        accountId: Number(activeSession.user.id),
        keepSessionToken: activeSession.session.token,
        internalAdapter: ctx.context.internalAdapter,
        customRevokeOtherSessions: deps.callbacks?.revokeOtherSessions,
      });
    }
  };

  const handleManagerGetSessionAfter = async (
    ctx: Parameters<Parameters<typeof createAuthMiddleware>[0]>[0]
  ) => {
    const returned = ctx.context.returned as {
      user?: {
        id?: string | number;
        isActive?: boolean;
        uuid?: string;
        sessionVersion?: number | string;
      };
    } | null;
    if (await shouldInvalidateManagerGetSession(returned, deps.callbacks)) {
      deleteSessionCookie(ctx, true);
      return ctx.json(null);
    }
    return undefined;
  };

  const handleManagerPostAuthMfaAfter = async (
    ctx: Parameters<Parameters<typeof createAuthMiddleware>[0]>[0]
  ) => {
    const activeSession = ctx.context.newSession ?? ctx.context.session;
    if (
      ctx.path === "/two-factor/enable" &&
      !isAPIError(ctx.context.returned) &&
      activeSession?.session &&
      activeSession.user?.id
    ) {
      const updatedMgr = (await ctx.context.internalAdapter
        .findUserById(String(activeSession.user.id))
        .catch(() => null)) as {
        mfaEnabled?: boolean;
        twoFactorEnabled?: boolean;
      } | null;
      if (
        updatedMgr?.mfaEnabled === true ||
        updatedMgr?.twoFactorEnabled === true
      ) {
        await revokeOtherInstanceSessions({
          accountId: Number(activeSession.user.id),
          keepSessionToken: activeSession.session.token,
          internalAdapter: ctx.context.internalAdapter,
          customRevokeOtherSessions: deps.callbacks?.revokeOtherSessions,
        });
      }
      return undefined;
    }

    if (ctx.path === "/passkey/verify-authentication") {
      const mgrFlags = ctx.context.newSession?.user as
        | { mfaEnabled?: boolean; twoFactorEnabled?: boolean }
        | undefined;
      if (
        mgrFlags?.mfaEnabled === true ||
        mgrFlags?.twoFactorEnabled === true
      ) {
        await issueTwoFactorChallengeAndRevokeSession({
          ctx,
          namespace: "manager",
          keyspace: deps.keyspace,
          rememberMe: false,
        });
        return ctx.json({
          twoFactorRedirect: true,
          twoFactorMethods: ["totp"],
        });
      }
    }
    return undefined;
  };

  const cookieAndAuditPlugin: BetterAuthPlugin = {
    id: "mindkid-manager-cookie-sync",
    hooks: {
      after: [
        {
          matcher: () => true,
          handler: createAuthMiddleware(async (ctx) => {
            const ipAddress = extractClientIp(ctx.headers);
            const userAgent = extractUa(ctx.headers);

            if (ctx.path === "/get-session") {
              const invalidated = await handleManagerGetSessionAfter(ctx);
              if (invalidated !== undefined) {
                return invalidated;
              }
            }

            if (
              ctx.path === "/sign-in/email" &&
              ctx.context.newSession?.user?.id
            ) {
              const mgrId = Number(ctx.context.newSession.user.id);
              await runBetterAuthCallback(async () => {
                await deps.callbacks?.recordManagerAudit?.({
                  action: "manager_login",
                  managerId: mgrId,
                  ipAddress,
                  userAgent,
                });
              });
            }

            if (
              ctx.path === "/two-factor/verify-totp" ||
              ctx.path === "/two-factor/verify-backup-code"
            ) {
              await handleManagerVerify2faAfter(ctx, ipAddress, userAgent);
            }

            const mfaRes = await handleManagerPostAuthMfaAfter(ctx);
            if (mfaRes !== undefined) {
              return mfaRes;
            }

            alignNewSessionCookies(ctx, "mindkid-manager");
          }),
        },
      ],
    },
  };

  const verifyManagerReauth = deps.callbacks?.verifySessionReauth
    ? async (params: {
        readonly accountId: number;
        readonly sessionId: string;
        readonly createdAt: Date;
        readonly dbReauthAt: Date | null;
      }) => {
        await deps.callbacks?.verifySessionReauth?.({
          managerId: params.accountId,
          sessionId: params.sessionId,
          createdAt: params.createdAt,
          dbReauthAt: params.dbReauthAt,
        });
      }
    : undefined;

  return betterAuth({
    appName: "MindKid Admin",
    baseURL: deps.siteUrl,
    basePath: "/api/auth/managers",
    secret: deriveInstanceSecret(deps.rootSecret, "manager"),
    trustedOrigins: [...deps.trustedOrigins],
    disabledPaths: [
      "/change-password",
      "/verify-password",
      "/update-user",
      "/change-email",
      "/delete-user",
      "/delete-user/callback",
      "/two-factor/get-totp-uri",
      "/two-factor/disable",
      "/two-factor/send-otp",
      "/two-factor/verify-otp",
      "/request-password-reset",
      "/reset-password",
      "/unlink-account",
      "/list-accounts",
      "/get-access-token",
      "/refresh-token",
      "/account-info",
    ],
    database: drizzleAdapter(deps.db, {
      provider: "sqlite",
      schema: {
        managers: deps.schema.managers,
        managerAccounts: deps.schema.managerAccounts,
        managerSessions: deps.schema.managerSessions,
        managerVerifications: deps.schema.managerVerifications,
        managerTwoFactors: deps.schema.managerTwoFactors,
        managerPasskeys: deps.schema.managerPasskeys,
      },
    }),
    secondaryStorage,
    advanced: {
      cookiePrefix: "mindkid-manager",
      ipAddress: { ipAddressHeaders: ["x-real-ip"] },
      database: { generateId: "serial" },
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: deps.isProduction,
        path: "/",
      },
    },
    user: {
      modelName: "managers",
      fields: { name: "displayName" },
      additionalFields: {
        uuid: { type: "string", required: false, input: false },
        passwordHash: {
          type: "string",
          required: false,
          defaultValue: "",
          input: false,
        },
        role: {
          type: "number",
          required: true,
          defaultValue: DB_MANAGER_ROLE.CONTENT_REVIEWER,
          input: false,
        },
        isActive: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: false,
        },
        sessionVersion: {
          type: "number",
          required: false,
          defaultValue: 0,
          input: false,
        },
      },
    },
    session: {
      modelName: "managerSessions",
      expiresIn: REMEMBER_MAX_TTL_SECONDS,
      disableSessionRefresh: true,
      freshAge: 0,
      storeSessionInDatabase: true,
      additionalFields: {
        authMethod: {
          type: "number",
          required: false,
          defaultValue: DB_AUTH_METHOD.PASSWORD,
          input: false,
        },
        reauthAt: { type: "date", required: false, input: false },
      },
    },
    account: { modelName: "managerAccounts" },
    verification: {
      modelName: "managerVerifications",
      storeInDatabase: true,
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification: false,
      password: {
        hash: hashPassword,
        verify: ({ hash, password }) => verifyPassword(password, hash),
      },
    },
    plugins: [
      twoFactor({
        issuer: "MindKid Admin",
        accountLockout: {
          enabled: true,
          maxFailedAttempts: MFA_MAX_FAILURES,
          durationSeconds: MFA_LOCK_SECONDS,
        },
        schema: {
          user: { fields: { twoFactorEnabled: "mfaEnabled" } },
          twoFactor: { modelName: "managerTwoFactors" },
        },
      }),
      passkey({
        rpID: resolvedRpId,
        rpName: "MindKid Admin",
        origin: [...deps.trustedOrigins],
        authenticatorSelection: { userVerification: "required" },
        schema: { passkey: { modelName: "managerPasskeys" } },
      }),
      cookieAndAuditPlugin,
    ],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const ipAddress = extractClientIp(ctx.headers);
        const userAgent = extractUa(ctx.headers);
        const path = ctx.path ?? "";
        assertManagerAllowedAuthPath(path);
        if (path.startsWith("/sign-in/")) {
          stripTrustDeviceCookieFromHeaders(ctx.headers, "mindkid-manager");
        }
        if (path === "/sign-in/email") {
          return handleManagerSignInBefore(
            (ctx.body ?? {}) as ManagerSignInBody,
            ipAddress,
            userAgent,
            deps.callbacks,
            deps.keyspace
          );
        }

        const signedSessionToken = await ctx.getSignedCookie(
          ctx.context.authCookies.sessionToken.name,
          ctx.context.secret
        );
        if (signedSessionToken) {
          await secondaryStorage.get(signedSessionToken);
        }

        if (
          path === "/two-factor/verify-totp" ||
          path === "/two-factor/verify-backup-code"
        ) {
          return await handleTwoFactorVerifyBeforeHook({
            ctx,
            path,
            namespace: "manager",
            keyspace: deps.keyspace,
            mfaGuard,
            pendingAuthAccountByCtx: pendingAuth2faManagerByCtx,
            pendingMfaActivationByCtx,
            enforceAccountRateLimit: (accountId) =>
              runBetterAuthCallback(async () => {
                await deps.callbacks?.enforceRateLimit?.({
                  routeClass: "auth:mfa",
                  ipAddress,
                  identifier: `manager:${accountId}`,
                  skipIpCheck: true,
                });
              }),
          });
        }

        if (path === "/two-factor/generate-backup-codes") {
          const resolvedSession = await getSessionFromCtx(ctx, {
            disableCookieCache: true,
          });
          await enforceTotpStepUpForSensitiveMfaAction({
            ctx,
            resolvedSession,
            namespace: "manager",
            rootSecret: deps.rootSecret,
            freshAgeSeconds: REAUTH_FRESH_AGE_SECONDS,
            mfaGuard,
            verifySessionReauth: verifyManagerReauth,
          });
          return;
        }

        if (
          path === "/passkey/generate-register-options" ||
          path === "/passkey/verify-registration" ||
          path === "/passkey/delete-passkey"
        ) {
          return await enforcePasskeyMutationBeforeHook({
            path,
            ctx,
            freshAgeSeconds: REAUTH_FRESH_AGE_SECONDS,
            customVerify: verifyManagerReauth,
          });
        }
      }),
    },
    databaseHooks: {
      account: {
        create: {
          before: (account) => sanitizeAccountTokens(account),
          after: async (account) => {
            if (
              account.providerId === "credential" &&
              typeof account.password === "string" &&
              deps.callbacks?.mirrorCredentialPassword
            ) {
              const mirrorPwd = deps.callbacks.mirrorCredentialPassword;
              const pwd = account.password;
              await runBetterAuthCallback(() =>
                mirrorPwd(Number(account.userId), pwd)
              );
            }
          },
        },
        update: {
          before: (account) => sanitizeAccountTokens(account),
          after: async (account) => {
            if (
              account.providerId === "credential" &&
              typeof account.password === "string" &&
              deps.callbacks?.mirrorCredentialPassword
            ) {
              const mirrorPwd = deps.callbacks.mirrorCredentialPassword;
              const pwd = account.password;
              await runBetterAuthCallback(() =>
                mirrorPwd(Number(account.userId), pwd)
              );
            }
          },
        },
      },
      session: {
        create: {
          before: async (session, ctx) => {
            let snapshotMfaEnabled = false;
            if (deps.callbacks?.getManagerStatusById) {
              const getById = deps.callbacks.getManagerStatusById;
              const snapshot = await runBetterAuthCallback(() =>
                getById(Number(session.userId))
              );
              if (snapshot === null) {
                throw new APIError("UNAUTHORIZED", {
                  code: "UNAUTHENTICATED",
                  message:
                    "Tài khoản quản trị không tồn tại hoặc đã bị vô hiệu hoá.",
                });
              }
              if (!snapshot.isActive) {
                throw new APIError("FORBIDDEN", {
                  code: "ACCOUNT_SUSPENDED",
                  message: "Tài khoản quản trị đang ngừng hoạt động.",
                });
              }
              snapshotMfaEnabled = snapshot.mfaEnabled === true;
            }

            const now = new Date();
            const pathStr = ctx?.path ?? "";
            const body = (ctx?.body ?? null) as { rememberMe?: boolean } | null;
            const isRemembered = await resolveManagerIsRemembered(
              pathStr,
              String(session.userId),
              body,
              ctx?.headers,
              deps.keyspace
            );
            const ttlSeconds = isRemembered
              ? REMEMBER_MAX_TTL_SECONDS
              : SESSION_DEFAULT_TTL_SECONDS;
            const authMethod = pathStr.includes("passkey")
              ? DB_AUTH_METHOD.PASSKEY
              : DB_AUTH_METHOD.PASSWORD;

            const reauthAt = await computeSessionReauthAt({
              pathStr,
              userId: session.userId,
              snapshot2faEnabled: snapshotMfaEnabled,
              ctx,
              now,
            });

            return {
              data: {
                ...session,
                expiresAt: new Date(now.getTime() + ttlSeconds * 1000),
                authMethod,
                reauthAt,
              },
            };
          },
        },
      },
    },
  });
}

export type MindKidManagerAuth = ReturnType<typeof createMindKidManagerAuth>;
