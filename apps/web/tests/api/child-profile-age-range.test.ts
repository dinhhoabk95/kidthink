import crypto from "node:crypto";
import {
  CONSENT_ACTION,
  CONSENT_TYPE,
  childProfiles,
  consentLogs,
  getOwnerDb,
  USER_STATUS,
  users,
} from "@mindkid/db";
import { ChildAgeOutOfRangeError } from "@mindkid/errors/child";
import { inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import {
  createChildProfileForUser,
  updateChildProfileForUser,
} from "#server/services/child-service";

/**
 * BR-CPC-08 / BR-CPC-10 (spec `age-profiles`, change `pedagogy-taxonomy`):
 * tuổi hợp lệ là 2-6; tuổi 1 và 7 bị từ chối 422 CHILD_AGE_OUT_OF_RANGE.
 */

const NOW = new Date("2026-06-15T00:00:00.000Z");
const YEAR = NOW.getFullYear();
const createdUserIds: number[] = [];

async function createParent(): Promise<number> {
  const db = getOwnerDb();
  const hex = crypto.randomBytes(5).toString("hex");
  const [user] = await db
    .insert(users)
    .values({
      email: `age-${hex}@example.com`,
      displayName: "Phụ huynh tuổi",
      status: USER_STATUS.ACTIVE,
    })
    .returning();
  if (!user) {
    throw new Error("Không tạo được user test");
  }
  createdUserIds.push(user.id);
  await db.insert(consentLogs).values({
    userId: user.id,
    consentType: CONSENT_TYPE.CHILD_DATA,
    action: CONSENT_ACTION.ACCEPTED,
    ipAddress: "127.0.0.1",
    userAgent: "vitest",
  });
  return user.id;
}

afterAll(async () => {
  if (createdUserIds.length === 0) {
    return;
  }
  const db = getOwnerDb();
  await db
    .delete(childProfiles)
    .where(inArray(childProfiles.userId, createdUserIds));
  await db
    .delete(users)
    .where(inArray(users.id, createdUserIds))
    .catch(() => undefined);
});

describe("child-profile: tuổi 2-6 (BR-CPC-10)", () => {
  it("tạo hồ sơ bé tuổi 2 thành công và gán hồ sơ toddler", async () => {
    const userId = await createParent();
    const created = await createChildProfileForUser({
      userId,
      now: NOW,
      rawBody: {
        display_name: "Bé Na",
        birth_year: YEAR - 2,
        avatar_id: "avatar-preset-01",
      },
    });
    expect(created.age_profile).toBe("toddler");
    expect(created.age_band).toBe("3-4");
  });

  it.each([1, 7])("tuổi %i trả 422 CHILD_AGE_OUT_OF_RANGE", async (age) => {
    const userId = await createParent();
    const attempt = createChildProfileForUser({
      userId,
      now: NOW,
      rawBody: {
        display_name: "Bé Su",
        birth_year: YEAR - age,
        avatar_id: "avatar-preset-02",
      },
    });
    await expect(attempt).rejects.toBeInstanceOf(ChildAgeOutOfRangeError);
    await expect(attempt).rejects.toMatchObject({ statusCode: 422 });
  });

  it("PATCH đổi sang năm sinh tuổi 1 bị từ chối, sang tuổi 2 được nhận", async () => {
    const userId = await createParent();
    const created = await createChildProfileForUser({
      userId,
      now: NOW,
      rawBody: {
        display_name: "Bé Mít",
        birth_year: YEAR - 4,
        avatar_id: "avatar-preset-03",
      },
    });
    await expect(
      updateChildProfileForUser({
        userId,
        childUuid: created.uuid,
        now: NOW,
        rawBody: { birth_year: YEAR - 1 },
      })
    ).rejects.toBeInstanceOf(ChildAgeOutOfRangeError);
    const updated = await updateChildProfileForUser({
      userId,
      childUuid: created.uuid,
      now: NOW,
      rawBody: { birth_year: YEAR - 2 },
    });
    expect(updated.age_profile).toBe("toddler");
  });
});
