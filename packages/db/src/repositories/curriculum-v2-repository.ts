import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { BaseRepository } from "#src/repositories/base-repository";
import { firstOrNull, requireFirst } from "#src/repositories/utils";
import {
  type ChildActivityProgressStatus,
  childActivityProgress,
  childProgramPlans,
  userPrograms,
} from "#src/schema/curriculum-v2";

export type UserProgramEntity = typeof userPrograms.$inferSelect;
export type ChildProgramPlanEntity = typeof childProgramPlans.$inferSelect;
export type ChildActivityProgressEntity =
  typeof childActivityProgress.$inferSelect;

export interface CreateUserProgramInput {
  readonly userId: number;
  readonly title: string;
  readonly baseProgramKey: string;
  readonly patchJson: string;
  readonly now?: Date;
}

export interface UpdateUserProgramInput {
  readonly id: number;
  readonly userId: number;
  readonly title?: string;
  readonly patchJson?: string;
  readonly now?: Date;
}

export interface UpsertStaticProgramPlanInput {
  readonly childId: number;
  readonly programKey: string;
  readonly now?: Date;
}

export interface UpsertUserProgramPlanInput {
  readonly childId: number;
  readonly userProgramId: number;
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
  async listUserProgramsByUser(userId: number): Promise<UserProgramEntity[]> {
    return await this.db
      .select()
      .from(userPrograms)
      .where(eq(userPrograms.userId, userId))
      .orderBy(desc(userPrograms.updatedAt), desc(userPrograms.id));
  }

  async countUserProgramsByUser(userId: number): Promise<number> {
    const [row] = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(userPrograms)
      .where(eq(userPrograms.userId, userId));
    return Number(row?.count ?? 0);
  }

  async findUserProgramByUuidForUser(
    uuid: string,
    userId: number
  ): Promise<UserProgramEntity | null> {
    return await firstOrNull(
      this.db
        .select()
        .from(userPrograms)
        .where(
          and(eq(userPrograms.uuid, uuid), eq(userPrograms.userId, userId))
        )
        .limit(1)
    );
  }

  async findUserProgramById(id: number): Promise<UserProgramEntity | null> {
    return await firstOrNull(
      this.db
        .select()
        .from(userPrograms)
        .where(eq(userPrograms.id, id))
        .limit(1)
    );
  }

  async createUserProgram(
    input: CreateUserProgramInput
  ): Promise<UserProgramEntity> {
    const now = input.now ?? new Date();

    return await requireFirst(
      this.db
        .insert(userPrograms)
        .values({
          userId: input.userId,
          title: input.title,
          baseProgramKey: input.baseProgramKey,
          patchJson: input.patchJson,
          createdAt: now,
          updatedAt: now,
        })
        .returning(),
      "Failed to create user program"
    );
  }

  async updateUserProgram(
    input: UpdateUserProgramInput
  ): Promise<UserProgramEntity | null> {
    const now = input.now ?? new Date();
    const setValues: {
      title?: string;
      patchJson?: string;
      updatedAt: Date;
    } = {
      updatedAt: now,
    };

    if (input.title !== undefined) {
      setValues.title = input.title;
    }
    if (input.patchJson !== undefined) {
      setValues.patchJson = input.patchJson;
    }

    return await firstOrNull(
      this.db
        .update(userPrograms)
        .set(setValues)
        .where(
          and(
            eq(userPrograms.id, input.id),
            eq(userPrograms.userId, input.userId)
          )
        )
        .returning()
    );
  }

  async deleteUserProgram(id: number, userId: number): Promise<boolean> {
    return await this.transaction(async (tx) => {
      const existing = await firstOrNull(
        tx
          .select({ id: userPrograms.id })
          .from(userPrograms)
          .where(and(eq(userPrograms.id, id), eq(userPrograms.userId, userId)))
          .limit(1)
      );

      if (!existing) {
        return false;
      }

      await tx
        .delete(childProgramPlans)
        .where(eq(childProgramPlans.userProgramId, id));

      const deleted = await tx
        .delete(userPrograms)
        .where(and(eq(userPrograms.id, id), eq(userPrograms.userId, userId)))
        .returning({ id: userPrograms.id });

      return deleted.length > 0;
    });
  }

  async upsertUserProgramPlanForChild(
    input: UpsertUserProgramPlanInput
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
            sourceType: "user_program",
            programKey: null,
            userProgramId: input.userProgramId,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          })
          .returning(),
        "Failed to upsert user program plan"
      );
    });
  }

  async listActivePlansForUserPrograms(
    userProgramIds: readonly number[]
  ): Promise<ChildProgramPlanEntity[]> {
    if (userProgramIds.length === 0) {
      return [];
    }

    return await this.db
      .select()
      .from(childProgramPlans)
      .where(
        and(
          inArray(childProgramPlans.userProgramId, [...userProgramIds]),
          eq(childProgramPlans.isActive, true)
        )
      );
  }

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
