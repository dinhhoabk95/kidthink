import { and, eq, gte, inArray, isNotNull, lte, ne, sql } from "drizzle-orm";
import {
  EXPORT_JOB_STATUS,
  type ExportJobKind,
} from "#src/constants/learning-enums";
import { BaseRepository } from "#src/repositories/base-repository";
import {
  clampLimit,
  firstOrNull,
  requireFirst,
  toDate,
  uniq,
} from "#src/repositories/utils";
import { exportJobs } from "#src/schema/index";

export type ExportJobEntity = typeof exportJobs.$inferSelect;

const COUNT_SQL = sql<number>`COUNT(*)`;

export class ExportsRepository extends BaseRepository {
  async createJob(input: {
    readonly userId: number;
    readonly kind: ExportJobKind;
    readonly refId: string;
    readonly createdAt?: Date;
  }): Promise<ExportJobEntity> {
    const now = input.createdAt ?? new Date();
    return await requireFirst(
      this.db
        .insert(exportJobs)
        .values({
          userId: input.userId,
          kind: input.kind,
          refId: input.refId,
          status: EXPORT_JOB_STATUS.QUEUED,
          createdAt: now,
          updatedAt: now,
        })
        .returning(),
      "Create export job failed"
    );
  }

  async findByUuid(
    uuid: string,
    userId?: number
  ): Promise<ExportJobEntity | null> {
    return (
      (await this.db.query.exportJobs.findFirst({
        where: {
          uuid,
          ...(userId === undefined ? {} : { userId }),
        },
      })) ?? null
    );
  }

  async countMonthlyNonFailedByUser(
    userId: number,
    monthStart: Date | string
  ): Promise<number> {
    const [row] = await this.db
      .select({ total: COUNT_SQL })
      .from(exportJobs)
      .where(
        and(
          eq(exportJobs.userId, userId),
          ne(exportJobs.status, EXPORT_JOB_STATUS.FAILED),
          gte(exportJobs.createdAt, toDate(monthStart))
        )
      );
    return Number(row?.total ?? 0);
  }

  private async updateJob(
    id: number,
    patch: Partial<typeof exportJobs.$inferInsert>,
    updatedAt?: Date
  ): Promise<ExportJobEntity | null> {
    return await firstOrNull(
      this.db
        .update(exportJobs)
        .set({ ...patch, updatedAt: updatedAt ?? new Date() })
        .where(eq(exportJobs.id, id))
        .returning()
    );
  }

  async markProcessing(
    id: number,
    updatedAt?: Date
  ): Promise<ExportJobEntity | null> {
    return await this.updateJob(
      id,
      { status: EXPORT_JOB_STATUS.PROCESSING },
      updatedAt
    );
  }

  async markDone(
    id: number,
    input: {
      readonly filePath: string;
      readonly pageCount: number;
      readonly expiresAt: Date | string;
      readonly updatedAt?: Date;
    }
  ): Promise<ExportJobEntity | null> {
    return await this.updateJob(
      id,
      {
        status: EXPORT_JOB_STATUS.DONE,
        filePath: input.filePath,
        pageCount: input.pageCount,
        expiresAt: toDate(input.expiresAt),
      },
      input.updatedAt
    );
  }

  async markFailed(
    id: number,
    error: string,
    updatedAt?: Date
  ): Promise<ExportJobEntity | null> {
    return await this.updateJob(
      id,
      { status: EXPORT_JOB_STATUS.FAILED, error },
      updatedAt
    );
  }

  async listExpiredWithFiles(
    now: Date | string = new Date(),
    limit = 500
  ): Promise<ExportJobEntity[]> {
    const deadline = toDate(now);
    return await this.db
      .select()
      .from(exportJobs)
      .where(
        and(
          lte(exportJobs.expiresAt, deadline),
          isNotNull(exportJobs.filePath),
          ne(exportJobs.filePath, "")
        )
      )
      .limit(clampLimit(limit, 500, 1000));
  }

  async clearFilePaths(
    ids: readonly number[],
    updatedAt?: Date
  ): Promise<number> {
    const uniqueIds = uniq(ids);
    if (uniqueIds.length === 0) {
      return 0;
    }
    const rows = await this.db
      .update(exportJobs)
      .set({ filePath: null, updatedAt: updatedAt ?? new Date() })
      .where(inArray(exportJobs.id, uniqueIds))
      .returning({ id: exportJobs.id });
    return rows.length;
  }
}
