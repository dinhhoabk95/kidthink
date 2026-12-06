import { MfaLockedError } from "@mindkid/errors/auth";
import { isAppError } from "@mindkid/errors/base";
import { ServiceUnavailableError } from "@mindkid/errors/common";
import type { AuthInstanceNamespace } from "./hmac-secret.js";
import type { AuthKeyspaceClient } from "./keyspace-secondary-storage.js";

export const MFA_MAX_FAILURES = 5;
export const MFA_LOCK_SECONDS = 900;

export interface MfaFailureResult {
  readonly locked: boolean;
}

export class MfaAttemptGuard {
  private readonly keyspace: AuthKeyspaceClient;

  constructor(keyspace: AuthKeyspaceClient) {
    this.keyspace = keyspace;
  }

  private failKey(namespace: AuthInstanceNamespace, accountId: number): string {
    return `ba:v1:${namespace}:mfa_fail:${accountId}`;
  }

  private lockKey(namespace: AuthInstanceNamespace, accountId: number): string {
    return `ba:v1:${namespace}:mfa_lock:${accountId}`;
  }

  async assertNotLocked(
    namespace: AuthInstanceNamespace,
    accountId: number,
    now: Date = new Date()
  ): Promise<void> {
    try {
      const raw = await this.keyspace.get(this.lockKey(namespace, accountId));
      const unlockAt = raw === null ? Number.NaN : Number.parseInt(raw, 10);
      if (!Number.isNaN(unlockAt) && unlockAt > now.getTime()) {
        throw new MfaLockedError({
          retry_after_s: Math.ceil((unlockAt - now.getTime()) / 1000),
        });
      }
    } catch (err) {
      if (isAppError(err)) {
        throw err;
      }
      throw new ServiceUnavailableError();
    }
  }

  async recordFailure(
    namespace: AuthInstanceNamespace,
    accountId: number,
    now: Date = new Date()
  ): Promise<MfaFailureResult> {
    try {
      const key = this.failKey(namespace, accountId);
      const count = await this.keyspace.incr(key);
      if (count === 1) {
        if (typeof this.keyspace.expire === "function") {
          await this.keyspace.expire(key, MFA_LOCK_SECONDS);
        } else {
          await this.keyspace.set(key, String(count), "EX", MFA_LOCK_SECONDS);
        }
      }
      if (count < MFA_MAX_FAILURES) {
        return { locked: false };
      }
      await this.keyspace.set(
        this.lockKey(namespace, accountId),
        String(now.getTime() + MFA_LOCK_SECONDS * 1000),
        "EX",
        MFA_LOCK_SECONDS
      );
      await this.keyspace.del(key);
      return { locked: true };
    } catch (err) {
      if (isAppError(err)) {
        throw err;
      }
      throw new ServiceUnavailableError();
    }
  }

  async reset(
    namespace: AuthInstanceNamespace,
    accountId: number
  ): Promise<void> {
    try {
      await this.keyspace.del(this.failKey(namespace, accountId));
    } catch (err) {
      if (isAppError(err)) {
        throw err;
      }
      throw new ServiceUnavailableError();
    }
  }
}
