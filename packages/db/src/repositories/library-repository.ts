import { and, eq, sql } from "drizzle-orm";
import type { ContentEntityType } from "#src/constants/learning-enums";
import { BaseRepository } from "#src/repositories/base-repository";
import { clampLimit, firstOrNull, requireFirst } from "#src/repositories/utils";
import { collections, libraryItems } from "#src/schema/index";

export type CollectionEntity = typeof collections.$inferSelect;
export type LibraryItemEntity = typeof libraryItems.$inferSelect;

export interface CreateCollectionInput {
  readonly userId: number;
  readonly name: string;
  readonly position: number;
  readonly createdAt?: Date;
}

export interface AddLibraryItemInput {
  readonly userId: number;
  readonly entityType: ContentEntityType;
  readonly entityId: number;
  readonly collectionId?: number | null;
  readonly note?: string | null;
  readonly createdAt?: Date;
}

const COUNT_SQL = sql<number>`COUNT(*)`;

export class LibraryRepository extends BaseRepository {
  async listCollectionsByUser(userId: number): Promise<CollectionEntity[]> {
    return await this.db.query.collections.findMany({
      where: { userId },
      orderBy: { position: "asc", createdAt: "asc" },
    });
  }

  async findCollectionByIdForUser(
    collectionId: number,
    userId: number
  ): Promise<CollectionEntity | null> {
    return await firstOrNull(
      this.db
        .select()
        .from(collections)
        .where(
          and(eq(collections.id, collectionId), eq(collections.userId, userId))
        )
        .limit(1)
    );
  }

  async countCollectionsByUser(userId: number): Promise<number> {
    const [row] = await this.db
      .select({ total: COUNT_SQL })
      .from(collections)
      .where(eq(collections.userId, userId));
    return Number(row?.total ?? 0);
  }

  async countItemsByCollectionForUser(
    userId: number
  ): Promise<Map<number, number>> {
    const rows = await this.db
      .select({
        collectionId: libraryItems.collectionId,
        total: COUNT_SQL,
      })
      .from(libraryItems)
      .where(eq(libraryItems.userId, userId))
      .groupBy(libraryItems.collectionId);
    const result = new Map<number, number>();
    for (const row of rows) {
      if (row.collectionId !== null) {
        result.set(row.collectionId, Number(row.total));
      }
    }
    return result;
  }

  async createCollection(
    input: CreateCollectionInput
  ): Promise<CollectionEntity> {
    const now = input.createdAt ?? new Date();
    return await requireFirst(
      this.db
        .insert(collections)
        .values({
          userId: input.userId,
          name: input.name.trim(),
          position: input.position,
          createdAt: now,
          updatedAt: now,
        })
        .returning(),
      "Failed to create collection"
    );
  }

  async addLibraryItem(input: AddLibraryItemInput): Promise<LibraryItemEntity> {
    const now = input.createdAt ?? new Date();
    return await requireFirst(
      this.db
        .insert(libraryItems)
        .values({
          userId: input.userId,
          entityType: input.entityType,
          entityId: input.entityId,
          collectionId: input.collectionId ?? null,
          note: input.note?.trim() ?? null,
          createdAt: now,
          updatedAt: now,
        })
        .returning(),
      "Failed to add library item"
    );
  }

  async removeLibraryItem(
    userId: number,
    entityType: ContentEntityType,
    entityId: number
  ): Promise<boolean> {
    const rows = await this.db
      .delete(libraryItems)
      .where(
        and(
          eq(libraryItems.userId, userId),
          eq(libraryItems.entityType, entityType),
          eq(libraryItems.entityId, entityId)
        )
      )
      .returning({ entityId: libraryItems.entityId });
    return rows.length > 0;
  }

  async listLibraryItems(filter: {
    readonly userId: number;
    readonly entityType?: ContentEntityType;
    readonly entityId?: number;
    readonly collectionId?: number;
    readonly limit?: number;
  }): Promise<LibraryItemEntity[]> {
    return await this.db.query.libraryItems.findMany({
      where: {
        userId: filter.userId,
        ...(filter.entityType === undefined
          ? {}
          : { entityType: filter.entityType }),
        ...(filter.entityId === undefined ? {} : { entityId: filter.entityId }),
        ...(filter.collectionId === undefined
          ? {}
          : { collectionId: filter.collectionId }),
      },
      orderBy: { createdAt: "desc" },
      limit: clampLimit(filter.limit, 100, 100),
    });
  }
}
