import { SKILL_DATASETS } from "@mindkid/content";
import {
  ACCESS_TIER_CODEC,
  CONTENT_ENTITY_TYPE,
  contentSkillMap,
  contentTagMap,
  contentTags,
  gameLevelRounds,
  gameLevels,
  type JsonRecord,
  type JsonValue,
  normalizeMechanicTagCode,
  type OwnerDb,
  skillDatasets,
  skills,
  TAG_AXIS_CODEC,
  TAG_STATUS,
  type TagAxis,
  validateContentSkillMap,
} from "@mindkid/db";
import { ValidationError } from "@mindkid/errors/common";
import { ALL_TEMPLATES } from "@mindkid/game-engine/registry";
import { inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { readSeedGatesBaseline } from "#src/cli/check-seed-gates";
import { runEightGates } from "#src/gates/runner";
import type {
  AnyContentSeed,
  ContentSeed,
  ContentSeedRound,
  GateResult,
} from "#src/types";

const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(z.string(), jsonValueSchema),
  ])
);

const jsonRecordSchema: z.ZodType<JsonRecord> = z.record(
  z.string(),
  jsonValueSchema
);

function serializeSeedRecord(value: ContentSeed["content_pack"]): JsonRecord {
  return jsonRecordSchema.parse(JSON.parse(JSON.stringify(value ?? {})));
}

export interface SeedBatchInput {
  batchCode: string;
  kind?: "game_level";
  gitSha?: string;
  prUrl?: string;
  approvedByManagerId?: number;
  seeds: AnyContentSeed[];
  skipGates?: boolean;
}

export interface SeedExecutionResult {
  batchCode: string;
  rowsInserted: number;
  rowsSkippedIdempotent: number;
  gateResults: GateResult[];
}

function validatePublishAxes(matchedTags: Array<{ axis: TagAxis }>) {
  const axesPresent = new Set(
    matchedTags.map((t) => TAG_AXIS_CODEC.toLabel(t.axis))
  );
  const requiredAxes: Array<"what" | "thinking" | "mechanic"> = [
    "what",
    "thinking",
    "mechanic",
  ];
  const missingAxes = requiredAxes.filter((axis) => !axesPresent.has(axis));
  if (missingAxes.length > 0) {
    throw new ValidationError(
      `Thiếu tag cho trục sư phạm: ${missingAxes.join(", ")}. theme là trục tuỳ chọn.`
    );
  }
}

function recordGateFailures(
  seedCode: string,
  gates: GateResult[],
  collector: { gate9Failures: number; blockingIssues: string[] }
): void {
  for (const g of gates) {
    if (g.passed) {
      continue;
    }
    if (g.gate === 9) {
      collector.gate9Failures += g.issues.length;
    } else {
      collector.blockingIssues.push(
        `Nội dung ${seedCode} trượt Cổng ${g.gate}: ${g.issues[0]?.message ?? ""}`
      );
    }
  }
}

export function validateSeedsWithGates(
  seeds: AnyContentSeed[],
  batchCode?: string
): GateResult[] {
  const existingCodes = new Set<string>();
  const allGateResults: GateResult[] = [];
  const baseline = readSeedGatesBaseline();
  const collector = { gate9Failures: 0, blockingIssues: [] as string[] };

  for (const seed of seeds) {
    const primarySkillCode = seed.header.skill_codes?.[0];
    const dataset = primarySkillCode
      ? SKILL_DATASETS[primarySkillCode]
      : undefined;
    const gates = runEightGates(
      seed,
      existingCodes,
      batchCode,
      ALL_TEMPLATES,
      dataset
    );
    allGateResults.push(...gates);
    existingCodes.add(seed.header.code);

    recordGateFailures(seed.header.code, gates, collector);
  }

  if (collector.blockingIssues.length > 0) {
    throw new ValidationError(
      collector.blockingIssues[0] ?? "Lỗi thẩm định cổng"
    );
  }

  if (collector.gate9Failures > baseline.maxGate9Violations) {
    throw new ValidationError(
      `Phát hiện ${collector.gate9Failures} vi phạm Cổng 9, vượt quá hạn mức baseline (${baseline.maxGate9Violations})`
    );
  }

  return allGateResults;
}

interface PreparedSeedMeta {
  code: string;
  rounds: ContentSeedRound[];
  headerInstruction: string;
  headerDifficulty: number;
  contentPack: JsonRecord;
  difficultyParams: JsonRecord;
  skillMapEntries: Array<{ skillId: number; weight: number }>;
  matchedTags: (typeof contentTags.$inferSelect)[];
}

interface ExistingLevelRow {
  id: number;
  code: string;
  contentPack: (typeof gameLevels.$inferSelect)["contentPack"];
  difficultyParams: (typeof gameLevels.$inferSelect)["difficultyParams"];
}

interface SeedLookupMaps {
  skillMap: Map<string, typeof skills.$inferSelect>;
  tagMap: Map<string, typeof contentTags.$inferSelect>;
  skillDatasetMap: Map<string, typeof skillDatasets.$inferSelect>;
  existingLevelByCode: Map<string, ExistingLevelRow>;
}

type SeedTx = Parameters<Parameters<OwnerDb["transaction"]>[0]>[0];

function resolveSeedSkillMap(
  skillCodes: readonly string[],
  skillMap: Map<string, typeof skills.$inferSelect>
): Array<{ skillId: number; weight: number }> {
  const entries: Array<{ skillId: number; weight: number }> = [];
  for (let idx = 0; idx < skillCodes.length; idx++) {
    const sc = skillCodes[idx];
    if (!sc) {
      continue;
    }
    const skill = skillMap.get(sc);
    if (!skill) {
      throw new ValidationError(`Skill ${sc} không tồn tại.`);
    }
    entries.push({ skillId: skill.id, weight: idx === 0 ? 1.0 : 0.5 });
  }
  validateContentSkillMap(entries);
  return entries;
}

function resolveSeedTags(
  header: ContentSeed["header"],
  mechanic: string | undefined,
  tagMap: Map<string, typeof contentTags.$inferSelect>
): (typeof contentTags.$inferSelect)[] {
  const normalizedMechanic = normalizeMechanicTagCode(mechanic || undefined);
  const allTagCodes = new Set([
    ...header.what_tags,
    ...header.thinking_tags,
    ...(header.theme_tag ? [header.theme_tag] : []),
  ]);
  if (normalizedMechanic) {
    allTagCodes.add(normalizedMechanic);
  }

  const matchedTags: (typeof contentTags.$inferSelect)[] = [];
  const missingTags: string[] = [];
  for (const code of allTagCodes) {
    const tag = tagMap.get(code);
    if (tag && tag.status === TAG_STATUS.ACTIVE) {
      matchedTags.push(tag);
    } else {
      missingTags.push(code);
    }
  }
  if (missingTags.length > 0) {
    throw new ValidationError(
      `Tag không hợp lệ hoặc chưa được duyệt trong từ vựng Lớp 1: ${missingTags.join(", ")}`
    );
  }
  validatePublishAxes(matchedTags);
  return matchedTags;
}

function prepareSeedChunk(
  chunk: readonly ContentSeed[],
  lookups: SeedLookupMaps
): {
  levelsToInsert: (typeof gameLevels.$inferInsert)[];
  preparedMeta: PreparedSeedMeta[];
  skippedCount: number;
} {
  const levelsToInsert: (typeof gameLevels.$inferInsert)[] = [];
  const preparedMeta: PreparedSeedMeta[] = [];
  let skippedCount = 0;

  for (const glSeed of chunk) {
    const { header, content_pack, difficulty_params } = glSeed;
    const contentPack = serializeSeedRecord(content_pack);
    const difficultyParams = serializeSeedRecord(difficulty_params);

    const template = ALL_TEMPLATES[header.template_code];
    if (!template) {
      throw new ValidationError(
        `Template ${header.template_code} không tồn tại.`
      );
    }

    const existing = lookups.existingLevelByCode.get(header.code);
    if (
      existing !== undefined &&
      JSON.stringify(existing.contentPack) === JSON.stringify(contentPack) &&
      JSON.stringify(existing.difficultyParams) ===
        JSON.stringify(difficultyParams)
    ) {
      skippedCount++;
      continue;
    }

    const skillMapEntries = resolveSeedSkillMap(
      header.skill_codes,
      lookups.skillMap
    );
    const matchedTags = resolveSeedTags(
      header,
      template.mechanic,
      lookups.tagMap
    );
    const primarySkillCode = header.skill_codes[0];
    const matchedDataset = primarySkillCode
      ? lookups.skillDatasetMap.get(primarySkillCode)
      : undefined;

    levelsToInsert.push({
      code: header.code,
      templateCode: template.code,
      title: header.title,
      instruction: header.instruction,
      ageMin: header.age_min,
      ageMax: header.age_max,
      difficulty: header.difficulty,
      accessTier: ACCESS_TIER_CODEC.toCode(header.access_tier),
      themeId: header.theme_tag || null,
      skillDatasetId: matchedDataset?.id ?? null,
      projectionRef: template.code,
      contentPack,
      difficultyParams,
    });

    preparedMeta.push({
      code: header.code,
      rounds: glSeed.rounds ?? [],
      headerInstruction: header.instruction,
      headerDifficulty: header.difficulty,
      contentPack,
      difficultyParams,
      skillMapEntries,
      matchedTags,
    });
  }

  return { levelsToInsert, preparedMeta, skippedCount };
}

function appendLevelRelations(
  levelId: number,
  meta: PreparedSeedMeta,
  out: {
    rounds: (typeof gameLevelRounds.$inferInsert)[];
    skillsToLink: (typeof contentSkillMap.$inferInsert)[];
    tagsToLink: (typeof contentTagMap.$inferInsert)[];
  }
): void {
  if (meta.rounds.length > 0) {
    for (let rIdx = 0; rIdx < meta.rounds.length; rIdx++) {
      const r = meta.rounds[rIdx];
      if (!r) {
        continue;
      }
      out.rounds.push({
        gameLevelId: levelId,
        roundIndex: rIdx,
        instruction: r.instruction,
        instructionAudioPath: r.instruction_audio_path ?? null,
        contentPack: serializeSeedRecord(r.content_pack),
        difficultyParams: serializeSeedRecord(r.difficulty_params),
        difficulty: r.difficulty,
      });
    }
  } else {
    out.rounds.push({
      gameLevelId: levelId,
      roundIndex: 0,
      instruction: meta.headerInstruction,
      instructionAudioPath: null,
      contentPack: meta.contentPack,
      difficultyParams: meta.difficultyParams,
      difficulty: meta.headerDifficulty,
    });
  }

  for (const entry of meta.skillMapEntries) {
    out.skillsToLink.push({
      entityType: CONTENT_ENTITY_TYPE.GAME_LEVEL,
      entityId: levelId,
      skillId: entry.skillId,
      weight: entry.weight.toString(),
    });
  }

  for (const tag of meta.matchedTags) {
    out.tagsToLink.push({
      entityType: CONTENT_ENTITY_TYPE.GAME_LEVEL,
      entityId: levelId,
      tagId: tag.id,
    });
  }
}

async function upsertSeedChunk(
  tx: SeedTx,
  levelsToInsert: (typeof gameLevels.$inferInsert)[],
  preparedMeta: readonly PreparedSeedMeta[],
  existingLevelByCode: Map<string, ExistingLevelRow>
): Promise<number> {
  if (levelsToInsert.length === 0) {
    return 0;
  }

  const insertedLevels = await tx
    .insert(gameLevels)
    .values(levelsToInsert)
    .onConflictDoUpdate({
      target: gameLevels.code,
      set: {
        templateCode: sql`excluded.template_code`,
        title: sql`excluded.title`,
        instruction: sql`excluded.instruction`,
        ageMin: sql`excluded.age_min`,
        ageMax: sql`excluded.age_max`,
        difficulty: sql`excluded.difficulty`,
        accessTier: sql`excluded.access_tier`,
        themeId: sql`excluded.theme_id`,
        skillDatasetId: sql`excluded.skill_dataset_id`,
        projectionRef: sql`excluded.projection_ref`,
        contentPack: sql`excluded.content_pack`,
        difficultyParams: sql`excluded.difficulty_params`,
        updatedAt: new Date(),
      },
    })
    .returning({ id: gameLevels.id, code: gameLevels.code });

  const upsertedIds = insertedLevels.map((l) => l.id);
  if (upsertedIds.length > 0) {
    await tx
      .delete(gameLevelRounds)
      .where(inArray(gameLevelRounds.gameLevelId, upsertedIds));
    await tx
      .delete(contentSkillMap)
      .where(inArray(contentSkillMap.entityId, upsertedIds));
    await tx
      .delete(contentTagMap)
      .where(inArray(contentTagMap.entityId, upsertedIds));
  }

  const levelByCode = new Map(insertedLevels.map((l) => [l.code, l]));
  const relations: {
    rounds: (typeof gameLevelRounds.$inferInsert)[];
    skillsToLink: (typeof contentSkillMap.$inferInsert)[];
    tagsToLink: (typeof contentTagMap.$inferInsert)[];
  } = { rounds: [], skillsToLink: [], tagsToLink: [] };

  for (const meta of preparedMeta) {
    const inserted = levelByCode.get(meta.code);
    if (!inserted) {
      continue;
    }
    existingLevelByCode.set(meta.code, {
      id: inserted.id,
      code: inserted.code,
      contentPack: meta.contentPack,
      difficultyParams: meta.difficultyParams,
    });
    appendLevelRelations(inserted.id, meta, relations);
  }

  if (relations.rounds.length > 0) {
    await tx.insert(gameLevelRounds).values(relations.rounds);
  }
  if (relations.skillsToLink.length > 0) {
    await tx.insert(contentSkillMap).values(relations.skillsToLink);
  }
  if (relations.tagsToLink.length > 0) {
    await tx.insert(contentTagMap).values(relations.tagsToLink);
  }

  return insertedLevels.length;
}

export async function executeSeedBatch(
  db: OwnerDb,
  input: SeedBatchInput,
  dryRun = false
): Promise<SeedExecutionResult> {
  const { batchCode, seeds } = input;
  let totalInserted = 0;
  let totalSkipped = 0;

  const allGateResults = input.skipGates
    ? []
    : validateSeedsWithGates(seeds, input.batchCode);

  const result = await db
    .transaction(async (tx) => {
      const [allSkills, allTags, allExistingLevels, allSkillDatasets] =
        await Promise.all([
          tx.select().from(skills),
          tx.select().from(contentTags),
          tx
            .select({
              id: gameLevels.id,
              code: gameLevels.code,
              contentPack: gameLevels.contentPack,
              difficultyParams: gameLevels.difficultyParams,
            })
            .from(gameLevels),
          tx.select().from(skillDatasets),
        ]);

      const lookups: SeedLookupMaps = {
        skillMap: new Map(allSkills.map((s) => [s.code, s])),
        tagMap: new Map(allTags.map((t) => [t.code, t])),
        skillDatasetMap: new Map(allSkillDatasets.map((d) => [d.code, d])),
        existingLevelByCode: new Map(allExistingLevels.map((l) => [l.code, l])),
      };

      const CHUNK_SIZE = 1000;
      for (let i = 0; i < seeds.length; i += CHUNK_SIZE) {
        const chunk = seeds.slice(i, i + CHUNK_SIZE);
        const { levelsToInsert, preparedMeta, skippedCount } = prepareSeedChunk(
          chunk,
          lookups
        );
        totalSkipped += skippedCount;
        totalInserted += await upsertSeedChunk(
          tx,
          levelsToInsert,
          preparedMeta,
          lookups.existingLevelByCode
        );
      }

      if (dryRun) {
        throw new Error("__DRY_RUN_ROLLBACK__");
      }

      return {
        batchCode,
        rowsInserted: totalInserted,
        rowsSkippedIdempotent: totalSkipped,
        gateResults: allGateResults,
      };
    })
    .catch((err) => {
      if (err.message === "__DRY_RUN_ROLLBACK__") {
        return {
          batchCode,
          rowsInserted: totalInserted,
          rowsSkippedIdempotent: totalSkipped,
          gateResults: allGateResults,
        };
      }
      throw err;
    });

  return result;
}

export function validateSingleSeed(
  seed: AnyContentSeed,
  existingCodes?: Set<string>
): GateResult[] {
  const codes = existingCodes || new Set<string>();
  const primarySkillCode = seed.header.skill_codes?.[0];
  const dataset = primarySkillCode
    ? SKILL_DATASETS[primarySkillCode]
    : undefined;
  const gates = runEightGates(seed, codes, undefined, ALL_TEMPLATES, dataset);
  const failed = gates.filter((g) => !g.passed);
  if (failed.length > 0) {
    const msg = failed
      .flatMap((g) =>
        g.issues.map((i) => `[Gate ${g.gate}] ${i.code}: ${i.message}`)
      )
      .join("; ");
    throw new ValidationError(`Seed validation failed: ${msg}`);
  }
  return gates;
}
