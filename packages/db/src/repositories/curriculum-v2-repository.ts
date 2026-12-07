import { and, asc, eq, sql } from "drizzle-orm";
import { BaseRepository } from "#src/repositories/base-repository";
import { firstOrNull, requireFirst } from "#src/repositories/utils";
import {
  type ChildActivityProgressStatus,
  childActivityProgress,
  childProgramPlans,
} from "#src/schema/curriculum-v2";

export type ChildProgramPlanEntity = typeof childProgramPlans.$inferSelect;
export type ChildActivityProgressEntity =
  typeof childActivityProgress.$inferSelect;

export interface UpsertStaticProgramPlanInput {
  readonly childId: number;
  readonly programKey: string;
  readonly now?: Date;
}

export interface RecordChildActivityProgressInput {
  readonly childId: number;
  readonly unitKey: string;
  readonly activityKey: string;
  readonly status: Exclude<ChildActivityProgressStatus, "not_started">;
  readonly playedAt?: Date;
}

export class CurriculumV2Repository extends BaseRepository {
  async findActivePlanForChild(
    childId: number
  ): Promise<ChildProgramPlanEntity | null> {
    return await firstOrNull(
      this.db
        .select()
        .from(childProgramPlans)
        .where(
          and(
            eq(childProgramPlans.childId, childId),
            eq(childProgramPlans.isActive, true)
          )
        )
        .limit(1)
    );
  }

  async upsertStaticPlanForChild(
    input: UpsertStaticProgramPlanInput
  ): Promise<ChildProgramPlanEntity> {
    const now = input.now ?? new Date();

    return await this.transaction(async (tx) => {
      await tx
        .update(childProgramPlans)
        .set({
          isActive: false,
          updatedAt: now,
        })
        .where(
          and(
            eq(childProgramPlans.childId, input.childId),
            eq(childProgramPlans.isActive, true)
          )
        );

      return await requireFirst(
        tx
          .insert(childProgramPlans)
          .values({
            childId: input.childId,
            sourceType: "static",
            programKey: input.programKey,
            userProgramId: null,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          })
          .returning(),
        "Failed to upsert static program plan"
      );
    });
  }

  async listProgressForChild(
    childId: number
  ): Promise<ChildActivityProgressEntity[]> {
    return await this.db
      .select()
      .from(childActivityProgress)
      .where(eq(childActivityProgress.childId, childId))
      .orderBy(
        asc(childActivityProgress.unitKey),
        asc(childActivityProgress.activityKey)
      );
  }

  async listProgressForChildUnit(
    childId: number,
    unitKey: string
  ): Promise<ChildActivityProgressEntity[]> {
    return await this.db
      .select()
      .from(childActivityProgress)
      .where(
        and(
          eq(childActivityProgress.childId, childId),
          eq(childActivityProgress.unitKey, unitKey)
        )
      )
      .orderBy(asc(childActivityProgress.activityKey));
  }

  async recordActivityProgress(
    input: RecordChildActivityProgressInput
  ): Promise<ChildActivityProgressEntity> {
    const playedAt = input.playedAt ?? new Date();
    const isCompleted = input.status === "completed";

    return await requireFirst(
      this.db
        .insert(childActivityProgress)
        .values({
          childId: input.childId,
          unitKey: input.unitKey,
          activityKey: input.activityKey,
          status: input.status,
          completedCount: isCompleted ? 1 : 0,
          lastPlayedAt: playedAt,
          createdAt: playedAt,
          updatedAt: playedAt,
        })
        .onConflictDoUpdate({
          target: [
            childActivityProgress.childId,
            childActivityProgress.unitKey,
            childActivityProgress.activityKey,
          ],
          set: isCompleted
            ? {
                status: "completed",
                completedCount: sql`${childActivityProgress.completedCount} + 1`,
                lastPlayedAt: playedAt,
                updatedAt: playedAt,
              }
            : {
                status: sql<ChildActivityProgressStatus>`CASE WHEN ${childActivityProgress.status} = 'completed' THEN 'completed' ELSE 'in_progress' END`,
                lastPlayedAt: playedAt,
                updatedAt: playedAt,
              },
        })
        .returning(),
      "Failed to record child activity progress"
    );
  }
}
