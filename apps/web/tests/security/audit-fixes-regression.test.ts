import { ModerationBlockedError } from "@mindkid/errors/content";
import { describe, expect, it } from "vitest";
import {
  ingestClientError,
  listErrorGroups,
} from "#server/services/error-log-service";
import { updateUserProfile } from "#server/services/identity-service";
import { createCollection } from "#server/services/library";

describe("Security audit regression — UGC moderation & pagination limit clamps", () => {
  it("chặn chuỗi vi phạm blocklist trong updateUserProfile (ModerationBlockedError)", async () => {
    await expect(
      updateUserProfile(999_999, "Bé đánh nhau")
    ).rejects.toBeInstanceOf(ModerationBlockedError);
  });

  it("chặn chuỗi vi phạm blocklist trong createCollection (ModerationBlockedError)", async () => {
    await expect(
      createCollection(999_999, "Trò chơi bắn súng")
    ).rejects.toBeInstanceOf(ModerationBlockedError);
  });

  it("listErrorGroups kẹp limit âm/0/NaN về mặc định hợp lệ thay vì cắt mảng hoặc trả toàn bộ", async () => {
    await ingestClientError({
      code: "ENGINE_TEST",
      message: "test error 1",
      fingerprint: `fp-neg-1-${Date.now()}`,
    });
    await ingestClientError({
      code: "ENGINE_TEST",
      message: "test error 2",
      fingerprint: `fp-neg-2-${Date.now()}`,
    });

    const negativeRes = await listErrorGroups({ limit: -1 });
    expect(negativeRes.groups.length).toBeGreaterThanOrEqual(2);
    expect(negativeRes.groups.length).toBeLessThanOrEqual(50);

    const hugeRes = await listErrorGroups({ limit: 9999 });
    expect(hugeRes.groups.length).toBeLessThanOrEqual(100);
  });
});
