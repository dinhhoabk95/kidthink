// Test-only setup. Production helpers fail closed when runtime secrets are
// absent; API tests provide deterministic values explicitly here.
function setTestEnv(name: string, value: string): void {
  if (process.env[name] === undefined) {
    process.env[name] = value;
  }
}

setTestEnv(
  "NUXT_SESSION_PASSWORD",
  "mindkid-session-password-mindkid-session-password"
);
setTestEnv(
  "PARENT_GATE_SECRET",
  "test-parent-gate-secret-key-123456789012345678901234567890"
);
setTestEnv("MFA_ENCRYPTION_KEY", "test-mfa-encryption-key-0123456789ab");
setTestEnv("STORAGE_SIGNING_SECRET", "test-storage-signing-key-0123456789ab");
setTestEnv("SITE_URL", "http://localhost:3000");
setTestEnv("STORAGE_BASE_URL", "http://localhost:3000");
setTestEnv("AWS_S3_PRIVATE_BUCKET", "mindkid-test-private");
setTestEnv("NUXT_ALLOWED_ORIGINS", "http://localhost:3001");
// Some suites call seed() to build their fixtures.
setTestEnv("INITIAL_ADMIN_EMAIL", "admin@mindkid.test");
setTestEnv("INITIAL_ADMIN_PASSWORD", "test-only-admin-password-0123456789");
setTestEnv(
  "NUXT_NOTIFICATION_TOKEN_ENCRYPTION_KEY",
  "test-notification-token-encryption-key-0123456789"
);
setTestEnv("VIETQR_BANK_ID", "970407");
setTestEnv("VIETQR_BANK_NAME", "Techcombank");
setTestEnv("VIETQR_ACCOUNT_NO", "1234567890");
setTestEnv("VIETQR_ACCOUNT_NAME", "MINDKID CORP");
setTestEnv(
  "PAYMENT_PAYOS_WEBHOOK_SECRET",
  "test-payos-webhook-secret-0123456789"
);
setTestEnv("PAYMENT_WEBHOOK_SECRET", "test-payos-webhook-secret-0123456789");
setTestEnv("PAYMENT_MODE", "sandbox");
setTestEnv("PAYMENT_MERCHANT_ID", "test_merchant");

// Engine DO thật trên SQLite `:memory:` nối vào port auth/cache/rate limit/queue (BR-TST-11, D15).
import "@mindkid/local-runtime/vitest-setup";
import {
  clearUserSession,
  getUserSession,
  requireManagerSession,
  requireSuperAdminSession,
  requireUserSession,
  setUserSession,
} from "./mock-imports.js";

Object.assign(globalThis, {
  setUserSession,
  getUserSession,
  clearUserSession,
  requireUserSession,
  requireManagerSession,
  requireSuperAdminSession,
});
