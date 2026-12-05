import { and, eq } from "drizzle-orm";
import {
  CONTENT_ENTITY_TYPE,
  type ContentEntityType,
  type TagStatus,
} from "#src/constants/learning-enums";
import { BaseRepository } from "#src/repositories/base-repository";
import type { GameLevelEntity } from "#src/repositories/catalog-repository";
import { uniq } from "#src/repositories/utils";
import {
  contentSkillMap,
  contentTagMap,
  type contentTags,
} from "#src/schema/index";

export type ContentTagEntity = typeof contentTags.$inferSelect;
export type ContentSkillMapEntity = typeof contentSkillMap.$inferSelect;

export type ContentSkillMapWithGameLevelEntity = ContentSkillMapEntity & {
  readonly gameLevel: GameLevelEntity | null;
};

export interface SkillWeightInput {
  readonly skillId: number;
  readonly weight: number;
}

export class TaggingRepository extends BaseRepository {
  async listTags(filter?: {
    readonly status?: TagStatus;
    readonly codes?: readonly string[];
  }): Promise<ContentTagEntity[]> {
    const uniqueCodes = filter?.codes ? uniq(filter.codes) : null;
    if (uniqueCodes?.length === 0) {
      return [];
    }
    return await this.db.query.contentTags.findMany({
      where: {
        ...(filter?.status === undefined ? {} : { status: filter.status }),
        ...(uniqueCodes ? { code: { in: uniqueCodes } } : {}),
      },
      orderBy: { axis: "asc", code: "asc" },
    });
  }

  async replaceEntityTags(
    entityType: ContentEntityType,
    entityId: number,
    tagIds: readonly number[]
  ): Promise<void> {
    const uniqueTagIds = uniq(tagIds);
    const now = new Date();
    await this.transaction(async (tx) => {
      await tx
        .delete(contentTagMap)
        .where(
          and(
            eq(contentTagMap.entityType, entityType),
            eq(contentTagMap.entityId, entityId)
          )
        );
      if (uniqueTagIds.length > 0) {
        await tx.insert(contentTagMap).values(
          uniqueTagIds.map((tagId) => ({
            entityType,
            entityId,
            tagId,
            createdAt: now,
            updatedAt: now,
          }))
        );
      }
    });
  }

  async listSkillMaps(
    entityType?: ContentEntityType,
    entityId?: number
  ): Promise<ContentSkillMapEntity[]> {
    return await this.db.query.contentSkillMap.findMany({
      where: {
        ...(entityType === undefined ? {} : { entityType }),
        ...(entityId === undefined ? {} : { entityId }),
      },
      ...(entityId === undefined ? {} : { orderBy: { weight: "desc" } }),
    });
  }

  async listLevelIdsBySkillIds(
    skillIds: readonly number[],
    entityType: ContentEntityType = CONTENT_ENTITY_TYPE.GAME_LEVEL
  ): Promise<number[]> {
    const uniqueIds = uniq(skillIds);
    if (uniqueIds.length === 0) {
      return [];
    }
    const rows = await this.db.query.contentSkillMap.findMany({
      columns: { entityId: true },
      where: {
        entityType,
        skillId: { in: uniqueIds },
      },
    });
    return rows.map((row) => row.entityId);
  }

  private collectSkillCodes<TKey extends number | string>(
    entries: ReadonlyArray<{ readonly key: TKey; readonly skillCode: string }>
  ): Map<TKey, string[]> {
    const map = new Map<TKey, string[]>();
    for (const entry of entries) {
      const list = map.get(entry.key) ?? [];
      list.push(entry.skillCode);
      map.set(entry.key, list);
    }
    return map;
  }

  async mapSkillCodesByLevelIds(
    levelIds: readonly number[]
  ): Promise<Map<number, string[]>> {
    const uniqueIds = uniq(levelIds);
    if (uniqueIds.length === 0) {
      return new Map();
    }
    const rows = await this.db.query.contentSkillMap.findMany({
      columns: { entityId: true },
      where: {
        entityType: CONTENT_ENTITY_TYPE.GAME_LEVEL,
        entityId: { in: uniqueIds },
      },
      with: { skill: { columns: { code: true } } },
      orderBy: { weight: "desc" },
    });
    return this.collectSkillCodes(
      rows.map((row) => ({
        key: row.entityId,
        skillCode: row.skill.code,
      }))
    );
  }

  async mapSkillCodesByLevelCodes(
    levelCodes: readonly string[]
  ): Promise<Map<string, string[]>> {
    const uniqueCodes = uniq(levelCodes);
    if (uniqueCodes.length === 0) {
      return new Map();
    }
    const levels = await this.db.query.gameLevels.findMany({
      columns: { code: true },
      where: { code: { in: uniqueCodes } },
      with: {
        skillMaps: {
          columns: { weight: true },
          with: { skill: { columns: { code: true } } },
          orderBy: { weight: "desc" },
        },
      },
    });
    const entries: Array<{ readonly key: string; readonly skillCode: string }> =
      [];
    for (const level of levels) {
      for (const skillMap of level.skillMaps) {
        entries.push({ key: level.code, skillCode: skillMap.skill.code });
      }
    }
    return this.collectSkillCodes(entries);
  }

  async listLevelsForSkill(
    skillId: number
  ): Promise<ContentSkillMapWithGameLevelEntity[]> {
    return await this.db.query.contentSkillMap.findMany({
      where: {
        skillId,
        entityType: CONTENT_ENTITY_TYPE.GAME_LEVEL,
      },
      with: { gameLevel: true },
    });
  }

  async countDistinctGameLevelsBySkill(): Promise<Map<number, number>> {
    const rows = await this.db.query.contentSkillMap.findMany({
      columns: { skillId: true, entityId: true },
      where: { entityType: CONTENT_ENTITY_TYPE.GAME_LEVEL },
      with: { gameLevel: { columns: { id: true } } },
    });
    const perSkill = new Map<number, Set<number>>();
    for (const row of rows) {
      if (row.gameLevel === null) {
        continue;
      }
      const levelSet = perSkill.get(row.skillId) ?? new Set<number>();
      levelSet.add(row.entityId);
      perSkill.set(row.skillId, levelSet);
    }
    const counts = new Map<number, number>();
    for (const [skillId, levelSet] of perSkill.entries()) {
      counts.set(skillId, levelSet.size);
    }
    return counts;
  }

  async replaceEntitySkills(
    entityType: ContentEntityType,
    entityId: number,
    entries: readonly SkillWeightInput[]
  ): Promise<void> {
    const now = new Date();
    await this.transaction(async (tx) => {
      await tx
        .delete(contentSkillMap)
        .where(
          and(
            eq(contentSkillMap.entityType, entityType),
            eq(contentSkillMap.entityId, entityId)
          )
        );
      if (entries.length > 0) {
        await tx.insert(contentSkillMap).values(
          entries.map((entry) => ({
            entityType,
            entityId,
            skillId: entry.skillId,
            weight: Number.isFinite(entry.weight)
              ? entry.weight.toFixed(2)
              : "1.00",
            createdAt: now,
            updatedAt: now,
          }))
        );
      }
    });
  }
}
