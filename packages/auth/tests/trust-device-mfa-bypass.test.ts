import { describe, expect, it } from "vitest";
import { InMemoryAuthKeyspace, MfaAttemptGuard } from "#src/index";
import {
  handleTwoFactorVerifyBeforeHook,
  stripTrustDeviceCookieFromHeaders,
} from "#src/user-auth-mfa-hooks";

const TF_COOKIE = "mindkid-user.two_factor";
const SIGNED_IDENTIFIER = "tf-identifier";

type HookCtx = Parameters<typeof handleTwoFactorVerifyBeforeHook>[0]["ctx"];

function makeVerifyCtx(body: Record<string, string | boolean>): HookCtx {
  return {
    body,
    headers: new Headers({ cookie: `${TF_COOKIE}=raw-cookie` }),
    getSignedCookie: () => Promise.resolve(SIGNED_IDENTIFIER),
    context: {
      secret: "test-secret",
      createAuthCookie: () => ({ name: TF_COOKIE, attributes: {} }),
      internalAdapter: {
        findVerificationValue: (id: string) =>
          Promise.resolve(id === SIGNED_IDENTIFIER ? { value: "42" } : null),
      },
    },
  } as never;
}

describe("BR-AUT-34 — vô hiệu hoá trustDevice 2FA bypass", () => {
  it("stripTrustDeviceCookieFromHeaders xoá cookie trust_device (thường và __Secure-) nhưng giữ cookie khác", () => {
    const headers = new Headers({
      cookie:
        "mindkid-user.session_token=abc; mindkid-user.trust_device=forged; __Secure-mindkid-user.trust_device=forged2; active_child_id=child-1",
    });

    stripTrustDeviceCookieFromHeaders(headers, "mindkid-user");

    const remaining = headers.get("cookie") ?? "";
    expect(remaining).toContain("mindkid-user.session_token=abc");
    expect(remaining).toContain("active_child_id=child-1");
    expect(remaining).not.toContain("trust_device");
  });

  it("stripTrustDeviceCookieFromHeaders xoá hẳn header cookie nếu chỉ có trust_device", () => {
    const headers = new Headers({
      cookie: "mindkid-manager.trust_device=only-this",
    });

    stripTrustDeviceCookieFromHeaders(headers, "mindkid-manager");

    expect(headers.get("cookie")).toBeNull();
  });

  it("handleTwoFactorVerifyBeforeHook ép trustDevice=false khi client gửi trustDevice=true", async () => {
    const keyspace = new InMemoryAuthKeyspace();
    const result = await handleTwoFactorVerifyBeforeHook({
      ctx: makeVerifyCtx({ code: "123456", trustDevice: true }),
      path: "/two-factor/verify-totp",
      namespace: "user",
      keyspace,
      mfaGuard: new MfaAttemptGuard(keyspace),
      pendingAuthAccountByCtx: new WeakMap(),
      pendingMfaActivationByCtx: new WeakMap(),
    });

    expect(result?.context.body.trustDevice).toBe(false);
    expect(result?.context.body.code).toBe("123456");
  });
});
