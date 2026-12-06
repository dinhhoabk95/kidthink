export {
  type AuthContext,
  type AuthEvent,
  type GuestAuthContext,
  type ManagerAuthContext,
  type ManagerRole,
  type ManagerTokenPayload,
  requireManagerAuth,
  requireRole,
  requireUserAuth,
  type UserAuthContext,
  type UserTokenPayload,
} from "./contracts.js";
export {
  DB_AUTH_METHOD,
  DB_MANAGER_ROLE,
  DB_USER_STATUS,
  decodeManagerRoleValue,
  decodeUserStatusValue,
  encodeUserStatusValue,
} from "./enum-values.js";
export {
  type AuthInstanceNamespace,
  deriveInstanceSecret,
} from "./hmac-secret.js";
export {
  type AuthCoordinatorRpcPort,
  createDurableObjectKeyspaceClient,
  getAuthKeyspaceClient,
  registerAuthCoordinatorPort,
  setAuthKeyspaceClient,
} from "./keyspace-client.js";
export {
  type AuthKeyspaceClient,
  buildAuthSentinelKey,
  consumeSocialSignupConsentTicket,
  createKeyspaceSecondaryStorage,
  createSocialSignupConsentTicket,
  generateTokenHex,
  InMemoryAuthKeyspace,
  SOCIAL_SIGNUP_CONSENT_COOKIE,
  SOCIAL_SIGNUP_CONSENT_TTL_SECONDS,
  type SocialSignupConsentPayload,
  sha256Hex,
} from "./keyspace-secondary-storage.js";
export {
  type CreateMindKidManagerAuthDeps,
  createMindKidManagerAuth,
  type ManagerAuditAction,
  type ManagerAuthCallbacks,
  type ManagerAuthSchemaTables,
  type ManagerStatusSnapshot,
  type MindKidManagerAuth,
} from "./manager-better-auth.js";
export {
  MFA_LOCK_SECONDS,
  MFA_MAX_FAILURES,
  MfaAttemptGuard,
  type MfaFailureResult,
} from "./mfa-lockout.js";
export {
  createParentGateToken,
  generateParentGateChallenge,
  isValidParentGateToken,
  type ParentGateChallenge,
  type ParentGateTokenPayload,
  verifyParentGateChallenge,
} from "./parent-gate.js";
export {
  generateSecureToken,
  getDummyPasswordHash,
  hashPassword,
  hashPasswordPbkdf2,
  hashSecureToken,
  PBKDF2_ITERATIONS,
  validatePasswordStrength,
  verifyPassword,
} from "./password.js";
export type { AuthMethod, ReauthMethod } from "./ports.js";
export { REAUTH_MAX_AGE_SECONDS, verifyReauthWindow } from "./reauth.js";
export { AppError, appError } from "./server.js";
export { generateTotpCode, verifyBetterAuthTotp } from "./totp-verify.js";
export type {
  EmailSignupConsentInput,
  OAuthClientCredentials,
  UserAuthCallbacks,
  UserAuthSchemaTables,
  UserEmailCallbackInput,
  UserStatusSnapshot,
} from "./user-auth-types.js";
export {
  type CreateMindKidUserAuthDeps,
  createMindKidUserAuth,
  getEnabledOAuthProviders,
  type MindKidUserAuth,
  REAUTH_FRESH_AGE_SECONDS,
  REMEMBER_MAX_TTL_SECONDS,
  SESSION_DEFAULT_TTL_SECONDS,
} from "./user-better-auth.js";
