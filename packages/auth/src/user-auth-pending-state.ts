import { isAppError } from "@mindkid/errors/base";
import { ServiceUnavailableError } from "@mindkid/errors/common";
import { isAPIError } from "better-auth/api";
import { appErrorToBetterAuthError } from "./better-auth-error.js";
import type { AuthInstanceNamespace } from "./hmac-secret.js";
import {
  type AuthKeyspaceClient,
  sha256Hex,
} from "./keyspace-secondary-storage.js";

export const PENDING_AUTH_STATE_TTL_SECONDS = 600;

export interface PendingConsentMeta {
  readonly ipAddress: string;
  readonly userAgent: string;
}

export async function withFailClosedKeyspace<T>(
  fn: () => Promise<T>
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isAPIError(err)) {
      throw err;
    }
    if (isAppError(err)) {
      throw appErrorToBetterAuthError(err);
    }
    throw appErrorToBetterAuthError(new ServiceUnavailableError());
  }
}

function pendingRememberKey(
  namespace: AuthInstanceNamespace,
  userId: string
): string {
  return `ba:v1:${namespace}:pending_2fa_remember:${userId}`;
}

function pendingConsentMetaKey(email: string): string {
  return `ba:v1:user:pending_consent_meta:${sha256Hex(email.trim().toLowerCase())}`;
}

function pending2faCookieKey(
  namespace: AuthInstanceNamespace,
  rawCookieVal: string
): string {
  return `ba:v1:${namespace}:pending_2fa_cookie:${sha256Hex(rawCookieVal)}`;
}

async function getAndDeleteKeyspaceKey(
  keyspace: AuthKeyspaceClient,
  key: string
): Promise<string | null> {
  return await withFailClosedKeyspace(async () => {
    if (typeof keyspace.getdel === "function") {
      return await keyspace.getdel(key);
    }
    const existing = await keyspace.get(key);
    if (existing !== null) {
      await keyspace.del(key);
    }
    return existing;
  });
}

export async function setPending2faRemember(
  keyspace: AuthKeyspaceClient,
  namespace: AuthInstanceNamespace,
  userId: string,
  rememberMe: boolean
): Promise<void> {
  await withFailClosedKeyspace(() =>
    keyspace.set(
      pendingRememberKey(namespace, userId),
      rememberMe ? "1" : "0",
      "EX",
      PENDING_AUTH_STATE_TTL_SECONDS
    )
  );
}

export async function consumePending2faRemember(
  keyspace: AuthKeyspaceClient,
  namespace: AuthInstanceNamespace,
  userId: string
): Promise<boolean | undefined> {
  const raw = await getAndDeleteKeyspaceKey(
    keyspace,
    pendingRememberKey(namespace, userId)
  );
  if (raw === null) {
    return undefined;
  }
  return raw === "1";
}

export async function setPendingConsentMeta(
  keyspace: AuthKeyspaceClient,
  email: string,
  meta: PendingConsentMeta
): Promise<void> {
  await withFailClosedKeyspace(() =>
    keyspace.set(
      pendingConsentMetaKey(email),
      JSON.stringify(meta),
      "EX",
      PENDING_AUTH_STATE_TTL_SECONDS
    )
  );
}

export async function consumePendingConsentMeta(
  keyspace: AuthKeyspaceClient,
  email: string
): Promise<PendingConsentMeta | null> {
  const raw = await getAndDeleteKeyspaceKey(
    keyspace,
    pendingConsentMetaKey(email)
  );
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<PendingConsentMeta>;
    if (
      typeof parsed.ipAddress === "string" &&
      typeof parsed.userAgent === "string"
    ) {
      return {
        ipAddress: parsed.ipAddress,
        userAgent: parsed.userAgent,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setPending2faAccountByCookie(
  keyspace: AuthKeyspaceClient,
  namespace: AuthInstanceNamespace,
  rawCookieVal: string,
  accountId: number
): Promise<void> {
  await withFailClosedKeyspace(() =>
    keyspace.set(
      pending2faCookieKey(namespace, rawCookieVal),
      String(accountId),
      "EX",
      PENDING_AUTH_STATE_TTL_SECONDS
    )
  );
}

export async function readPending2faAccountByCookie(
  keyspace: AuthKeyspaceClient,
  namespace: AuthInstanceNamespace,
  rawCookieVal: string
): Promise<number | undefined> {
  const raw = await withFailClosedKeyspace(() =>
    keyspace.get(pending2faCookieKey(namespace, rawCookieVal))
  );
  if (raw === null) {
    return undefined;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export async function clearPending2faAccountByCookie(
  keyspace: AuthKeyspaceClient,
  namespace: AuthInstanceNamespace,
  rawCookieVal: string
): Promise<void> {
  await withFailClosedKeyspace(() =>
    keyspace.del(pending2faCookieKey(namespace, rawCookieVal))
  );
}

export function readCookieFromHeader(
  headers: Headers | undefined,
  cookieName: string
): string | null {
  const cookieHeader = headers?.get("cookie");
  if (!cookieHeader) {
    return null;
  }
  for (const pair of cookieHeader.split(";")) {
    const eqIdx = pair.indexOf("=");
    if (eqIdx > 0 && pair.slice(0, eqIdx).trim() === cookieName) {
      return decodeURIComponent(pair.slice(eqIdx + 1).trim());
    }
  }
  return null;
}

export function hasDontRememberCookie(
  headers: Headers | undefined,
  cookiePrefix: string
): boolean {
  return Boolean(
    readCookieFromHeader(headers, `${cookiePrefix}.dont_remember`) ||
      readCookieFromHeader(headers, `__Secure-${cookiePrefix}.dont_remember`)
  );
}
