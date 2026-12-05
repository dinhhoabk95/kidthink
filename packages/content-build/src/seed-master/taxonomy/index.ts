import {
  competencies,
  type getOwnerDb,
  type JsonObject,
  type JsonValue,
  learningObjectives,
  SKILL_TIER_CODEC,
  skillDatasets,
  skillPrerequisites,
  skills,
  strands,
} from "@mindkid/db";
import type {
  DatasetAxis,
  DatasetItem,
  DatasetRelation,
  DifficultyRung,
  SkillDataset,
  SkillPhrasing,
} from "@mindkid/shared";
import { COMPETENCIES, STRANDS } from "@mindkid/taxonomy";
import { sql } from "drizzle-orm";
import {
  getAllTaxonomySkills,
  type ParsedSkill,
  parseTaxonomyDocs,
} from "./parser.js";
import { validateTaxonomyInvariants } from "./validator.js";

type TaxonomyDbClient = ReturnType<typeof getOwnerDb>;

async function seedCompetenciesStep(
  db: TaxonomyDbClient
): Promise<Map<string, number>> {
  const values = COMPETENCIES.map((comp) => ({
    code: comp.code,
    name: comp.name || "",
    description: comp.description || null,
    colorToken: `color-${comp.code.toLowerCase()}`,
    icon: `icon-${comp.code.toLowerCase()}`,
    position: Number.parseInt(comp.code.replace("C", ""), 10),
  }));

  if (values.length > 0) {
    await db
      .insert(competencies)
      .values(values)
      .onConflictDoUpdate({
        target: competencies.code,
        set: {
          name: sql`excluded.name`,
          description: sql`excluded.description`,
        },
      });
  }

  const dbComps = await db.select().from(competencies);
  const compIdMap = new Map<string, number>();
  for (const c of dbComps) {
    compIdMap.set(c.code, c.id);
  }
  return compIdMap;
}

async function seedStrandsStep(
  db: TaxonomyDbClient,
  compIdMap: Map<string, number>
): Promise<Map<string, number>> {
  const values = STRANDS.map((str, idx) => {
    const compId = compIdMap.get(str.competency_code);
    if (!compId) {
      return null;
    }
    return {
      code: str.code,
      competencyId: compId,
      name: str.name || "",
      description: str.description || null,
      position: idx + 1,
    };
  }).filter((s): s is NonNullable<typeof s> => s !== null);

  if (values.length > 0) {
    await db
      .insert(strands)
      .values(values)
      .onConflictDoUpdate({
        target: strands.code,
        set: {
          competencyId: sql`excluded.competency_id`,
          name: sql`excluded.name`,
          description: sql`excluded.description`,
        },
      });
  }

  const dbStrands = await db.select().from(strands);
  const strandIdMap = new Map<string, number>();
  for (const s of dbStrands) {
    strandIdMap.set(s.code, s.id);
  }
  return strandIdMap;
}

async function seedSkillsStep(
  db: TaxonomyDbClient,
  seededSkills: ParsedSkill[],
  strandIdMap: Map<string, number>
): Promise<Map<string, number>> {
  const values = seededSkills
    .map((sk, idx) => {
      const strandId = strandIdMap.get(sk.strand_code);
      if (!strandId) {
        return null;
      }
      return {
        code: sk.code,
        strandId,
        name: sk.name || "",
        ageMin: sk.age_min,
        ageMax: sk.age_max,
        difficulty: sk.difficulty,
        thinkingProcesses: sk.thinking_processes,
        tier: SKILL_TIER_CODEC.toCode(sk.tier),
        position: idx + 1,
      };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  if (values.length > 0) {
    await db
      .insert(skills)
      .values(values)
      .onConflictDoUpdate({
        target: skills.code,
        set: {
          strandId: sql`excluded.strand_id`,
          name: sql`excluded.name`,
          ageMin: sql`excluded.age_min`,
          ageMax: sql`excluded.age_max`,
          difficulty: sql`excluded.difficulty`,
          thinkingProcesses: sql`excluded.thinking_processes`,
          tier: sql`excluded.tier`,
          position: sql`excluded.position`,
        },
      });
  }

  const dbSkills = await db.select().from(skills);
  const skillIdMap = new Map<string, number>();
  for (const s of dbSkills) {
    skillIdMap.set(s.code, s.id);
  }
  return skillIdMap;
}

async function seedPrerequisitesStep(
  db: TaxonomyDbClient,
  seededSkills: ParsedSkill[],
  skillIdMap: Map<string, number>
): Promise<void> {
  const values: {
    skillId: number;
    prerequisiteId: number;
    strength: string;
  }[] = [];
  for (const sk of seededSkills) {
    const skillId = skillIdMap.get(sk.code);
    if (!skillId) {
      continue;
    }

    for (const pCode of sk.prerequisites) {
      const prereqId = skillIdMap.get(pCode);
      if (prereqId) {
        values.push({
          skillId,
          prerequisiteId: prereqId,
          strength: "1.00",
        });
      }
    }
  }

  if (values.length > 0) {
    await db.insert(skillPrerequisites).values(values).onConflictDoNothing();
  }
}

async function seedLearningObjectivesStep(
  db: TaxonomyDbClient,
  seededSkills: ParsedSkill[],
  skillIdMap: Map<string, number>
): Promise<number> {
  const values: {
    code: string;
    skillId: number;
    behaviour: string;
    observableCriteria: string;
    position: number;
  }[] = [];

  for (const sk of seededSkills) {
    const skillId = skillIdMap.get(sk.code);
    if (!skillId) {
      continue;
    }

    for (const lo of sk.learning_objectives) {
      values.push({
        code: lo.code,
        skillId,
        behaviour: lo.behaviour,
        observableCriteria: lo.observable_criteria,
        position: lo.position,
      });
    }
  }

  if (values.length > 0) {
    await db
      .insert(learningObjectives)
      .values(values)
      .onConflictDoUpdate({
        target: learningObjectives.code,
        set: {
          skillId: sql`excluded.skill_id`,
          behaviour: sql`excluded.behaviour`,
          observableCriteria: sql`excluded.observable_criteria`,
          position: sql`excluded.position`,
        },
      });
  }

  return values.length;
}

export async function seedSkillDatasetsStep(
  db: TaxonomyDbClient,
  skillIdMap: Map<string, number>,
  datasetsOverride?: Record<string, SkillDataset>
): Promise<number> {
  const { SKILL_DATASETS } = await import("@mindkid/content");
  const datasets = datasetsOverride ?? SKILL_DATASETS;
  if (!datasetsOverride) {
    const { checkSkillRegistry } = await import(
      "#src/gates/check-skill-registry"
    );
    const registryGate = checkSkillRegistry(SKILL_DATASETS);
    if (!registryGate.passed) {
      const details = registryGate.issues
        .map((i) => `  - ${i.message}`)
        .join("\n");
      throw new Error(
        `[db:seed] BR-SDS-07: Phát hiện file kỹ năng chưa được đăng ký trong SKILL_DATASETS:\n${details}`
      );
    }
  }
  const serializePrimitiveRecord = (
    record: Readonly<Record<string, string | number | boolean>>
  ): JsonObject => {
    const out: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(record)) {
      out[k] = v;
    }
    return out;
  };

  const serializeDatasetItem = (item: DatasetItem): JsonObject => {
    let imageJson: JsonObject | undefined;
    if (item.image) {
      if (item.image.kind === "emoji") {
        imageJson = { kind: item.image.kind, ref: item.image.ref };
      } else if (item.image.kind === "image") {
        imageJson = { kind: item.image.kind, path: item.image.path };
      } else {
        imageJson = { kind: item.image.kind, text: item.image.text };
      }
    }
    return {
      id: item.id,
      label: item.label,
      spokenLabel: item.spokenLabel,
      glyph: item.glyph,
      image: imageJson,
      value: item.value,
      ordering: item.ordering,
      category: item.category
        ? serializePrimitiveRecord(item.category)
        : undefined,
      audio_path: item.audio_path,
      contrast_group: item.contrast_group,
      metadata: item.metadata
        ? serializePrimitiveRecord(item.metadata)
        : undefined,
    };
  };

  const serializeDifficultyRung = (rung: DifficultyRung): JsonObject => ({
    rung: rung.rung,
    dimension: rung.dimension,
    description: rung.description,
    representation: rung.representation,
  });

  const serializePhrasing = (phrasing: SkillPhrasing): JsonObject => ({
    prompt_template: phrasing.prompt_template,
    narration_template: phrasing.narration_template,
  });

  const serializeRelation = (rel: DatasetRelation): JsonObject => ({
    type: rel.type,
    source_id: rel.source_id,
    target_id: rel.target_id,
    explanation: rel.explanation,
    metadata: rel.metadata ? serializePrimitiveRecord(rel.metadata) : undefined,
  });

  const isDatasetAxisObject = (
    axis: DatasetAxis
  ): axis is {
    readonly values: readonly string[];
    readonly ordered?: boolean;
  } => typeof axis === "object" && !Array.isArray(axis);

  const serializeAxes = (
    axes: Readonly<Record<string, DatasetAxis>>
  ): JsonObject => {
    const out: Record<string, JsonValue> = {};
    for (const [k, axis] of Object.entries(axes)) {
      out[k] = isDatasetAxisObject(axis)
        ? { values: [...axis.values], ordered: axis.ordered }
        : [...axis];
    }
    return out;
  };

  const values: (typeof skillDatasets.$inferInsert)[] = [];

  for (const [code, dataset] of Object.entries(datasets)) {
    const skillId = skillIdMap.get(code);
    if (!skillId) {
      continue;
    }
    values.push({
      skillId,
      code: dataset.skill_code,
      conceptLabel: dataset.concept_label,
      items: dataset.items.map(serializeDatasetItem),
      ladder: dataset.ladder.map(serializeDifficultyRung),
      phrasing: serializePhrasing(dataset.phrasing),
      relations: dataset.relations
        ? dataset.relations.map(serializeRelation)
        : null,
      ordering: dataset.ordering ? [...dataset.ordering] : null,
      axes: dataset.axes ? serializeAxes(dataset.axes) : null,
      extendsSkillCode: dataset.extends ?? null,
    });
  }

  if (values.length > 0) {
    for (let i = 0; i < values.length; i += 100) {
      const chunk = values.slice(i, i + 100);
      await db
        .insert(skillDatasets)
        .values(chunk)
        .onConflictDoUpdate({
          target: skillDatasets.code,
          set: {
            skillId: sql`excluded.skill_id`,
            conceptLabel: sql`excluded.concept_label`,
            items: sql`excluded.items`,
            ladder: sql`excluded.ladder`,
            phrasing: sql`excluded.phrasing`,
            relations: sql`excluded.relations`,
            ordering: sql`excluded.ordering`,
            axes: sql`excluded.axes`,
            extendsSkillCode: sql`excluded.extends_skill_code`,
            updatedAt: new Date(),
          },
        });
    }
  }

  return values.length;
}

/**
 * Seeds Master Taxonomy data (competencies, strands, skills, prerequisites, LOs, skillDatasets).
 * Pre-flight validation & assertDag run BEFORE any INSERTs (D-EG).
 * Idempotent according to `code`.
 */
export async function seedTaxonomyMasterData(
  db: TaxonomyDbClient,
  docsDir?: string
): Promise<{
  competencyCount: number;
  strandCount: number;
  skillCount: number;
  loCount: number;
  datasetCount: number;
}> {
  const allParsedSkills = docsDir
    ? parseTaxonomyDocs(docsDir)
    : getAllTaxonomySkills();

  validateTaxonomyInvariants(allParsedSkills);

  // Gieo **mọi** kỹ năng đã phân tích.
  const compIdMap = await seedCompetenciesStep(db);
  const strandIdMap = await seedStrandsStep(db, compIdMap);
  const skillIdMap = await seedSkillsStep(db, allParsedSkills, strandIdMap);
  await seedPrerequisitesStep(db, allParsedSkills, skillIdMap);
  const loCount = await seedLearningObjectivesStep(
    db,
    allParsedSkills,
    skillIdMap
  );
  const datasetCount = await seedSkillDatasetsStep(db, skillIdMap);

  return {
    competencyCount: compIdMap.size,
    strandCount: strandIdMap.size,
    skillCount: skillIdMap.size,
    loCount,
    datasetCount,
  };
}
