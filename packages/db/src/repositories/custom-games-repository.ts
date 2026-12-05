import { and, eq, sql } from "drizzle-orm";
import type { JsonRecord } from "#src/constants/json";
import {
  CUSTOM_GAME_STATUS,
  type CustomGameStatus,
} from "#src/constants/learning-enums";
import { BaseRepository } from "#src/repositories/base-repository";
import { firstOrNull, requireFirst } from "#src/repositories/utils";
import { customGames } from "#src/schema/index";

export type CustomGameEntity = typeof customGames.$inferSelect;

export interface CreateCustomGameInput {
  readonly userId: number;
  readonly templateId: string;
  readonly title: string;
  readonly instruction: string;
  readonly contentPack: JsonRecord;
  readonly difficultyParams: JsonRecord;
  readonly themeId?: string;
  readonly ageMin?: number;
  readonly ageMax?: number;
  readonly skillIds?: number[] | null;
  readonly status?: CustomGameStatus;
  readonly createdAt?: Date;
}

export interface UpdateCustomGameInput {
  readonly title: string;
  readonly instruction: string;
  readonly contentPack: JsonRecord;
  readonly difficultyParams: JsonRecord;
  readonly themeId: string;
  readonly ageMin: number;
  readonly ageMax: number;
  readonly skillIds: number[] | null;
  readonly status: CustomGameStatus;
  readonly updatedAt?: Date;
}

const COUNT_SQL = sql<number>`COUNT(*)`;

export class CustomGamesRepository extends BaseRepository {
  async countByUser(userId: number): Promise<number> {
    const [row] = await this.db
      .select({ total: COUNT_SQL })
      .from(customGames)
      .where(eq(customGames.userId, userId));
    return Number(row?.total ?? 0);
  }

  async findByUuidForUser(
    uuid: string,
    userId: number
  ): Promise<CustomGameEntity | null> {
    return (
      (await this.db.query.customGames.findFirst({
        where: { uuid, userId },
      })) ?? null
    );
  }

  async listForUser(
    userId: number,
    filter: {
      readonly status?: CustomGameStatus;
      readonly templateId?: string;
    } = {}
  ): Promise<CustomGameEntity[]> {
    return await this.db.query.customGames.findMany({
      where: {
        userId,
        ...(filter.status === undefined ? {} : { status: filter.status }),
        ...(filter.templateId === undefined
          ? {}
          : { templateId: filter.templateId }),
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async create(input: CreateCustomGameInput): Promise<CustomGameEntity> {
    const now = input.createdAt ?? new Date();
    return await requireFirst(
      this.db
        .insert(customGames)
        .values({
          userId: input.userId,
          templateId: input.templateId,
          title: input.title,
          instruction: input.instruction,
          contentPack: input.contentPack,
          difficultyParams: input.difficultyParams,
          themeId: input.themeId ?? "farm",
          ageMin: input.ageMin ?? 3,
          ageMax: input.ageMax ?? 6,
          skillIds: input.skillIds ?? null,
          status: input.status ?? CUSTOM_GAME_STATUS.DRAFT,
          version: 1,
          createdAt: now,
          updatedAt: now,
        })
        .returning(),
      "Failed to create custom game"
    );
  }

  async updateVersioned(
    id: number,
    userId: number,
    expectedVersion: number,
    input: UpdateCustomGameInput
  ): Promise<CustomGameEntity | null> {
    return await firstOrNull(
      this.db
        .update(customGames)
        .set({
          title: input.title,
          instruction: input.instruction,
          contentPack: input.contentPack,
          difficultyParams: input.difficultyParams,
          themeId: input.themeId,
          ageMin: input.ageMin,
          ageMax: input.ageMax,
          skillIds: input.skillIds,
          status: input.status,
          version: expectedVersion + 1,
          updatedAt: input.updatedAt ?? new Date(),
        })
        .where(
          and(
            eq(customGames.id, id),
            eq(customGames.userId, userId),
            eq(customGames.version, expectedVersion)
          )
        )
        .returning()
    );
  }

  async deleteForUser(id: number, userId: number): Promise<boolean> {
    const rows = await this.db
      .delete(customGames)
      .where(and(eq(customGames.id, id), eq(customGames.userId, userId)))
      .returning({ id: customGames.id });
    return rows.length > 0;
  }
}
