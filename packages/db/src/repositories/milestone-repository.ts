import type { AgeProfile } from "@mindkid/shared";
import { eq } from "drizzle-orm";
import { BaseRepository } from "#src/repositories/base-repository";
import { requireFirst, toDate } from "#src/repositories/utils";
import {
  type MilestoneObservationStatus,
  milestoneObservations,
} from "#src/schema/index";

export type MilestoneObservationEntity =
  typeof milestoneObservations.$inferSelect;

export interface UpsertMilestoneObservationInput {
  readonly childProfileId: number;
  readonly skillKey: string;
  readonly referenceAgeProfile: AgeProfile;
  readonly status: MilestoneObservationStatus;
  readonly observedAt: Date | string;
  readonly note?: string | null;
  readonly updatedAt?: Date;
}

export interface AsyncMilestoneObservationStore {
  deleteByChild(childUuid: string): Promise<number>;
}

export class MilestoneRepository extends BaseRepository {
  async getByChildSkill(
    childProfileId: number,
    skillKey: string
  ): Promise<MilestoneObservationEntity | null> {
    return (
      (await this.db.query.milestoneObservations.findFirst({
        where: { childProfileId, skillKey },
      })) ?? null
    );
  }

  async listByChild(
    childProfileId: number
  ): Promise<MilestoneObservationEntity[]> {
    return await this.db.query.milestoneObservations.findMany({
      where: { childProfileId },
      orderBy: { skillKey: "asc" },
    });
  }

  async upsert(
    input: UpsertMilestoneObservationInput
  ): Promise<MilestoneObservationEntity> {
    const now = input.updatedAt ?? new Date();
    const observedAt = toDate(input.observedAt);
    const note = input.note ?? null;

    return await requireFirst(
      this.db
        .insert(milestoneObservations)
        .values({
          childProfileId: input.childProfileId,
          skillKey: input.skillKey,
          referenceAgeProfile: input.referenceAgeProfile,
          status: input.status,
          observedAt,
          note,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            milestoneObservations.childProfileId,
            milestoneObservations.skillKey,
          ],
          set: {
            referenceAgeProfile: input.referenceAgeProfile,
            status: input.status,
            observedAt,
            note,
            updatedAt: now,
          },
        })
        .returning(),
      "Failed to upsert milestone observation"
    );
  }

  async deleteByChild(childProfileId: number): Promise<number> {
    const deleted = await this.db
      .delete(milestoneObservations)
      .where(eq(milestoneObservations.childProfileId, childProfileId))
      .returning({ id: milestoneObservations.id });
    return deleted.length;
  }

  async deleteByChildUuid(childUuid: string): Promise<number> {
    const child = await this.db.query.childProfiles.findFirst({
      columns: { id: true },
      where: { uuid: childUuid },
    });
    if (!child) {
      return 0;
    }
    return await this.deleteByChild(child.id);
  }

  asAsyncObservationStore(): AsyncMilestoneObservationStore {
    return {
      deleteByChild: (childUuid: string) => this.deleteByChildUuid(childUuid),
    };
  }
}
