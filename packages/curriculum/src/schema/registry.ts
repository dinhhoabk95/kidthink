import { z } from "zod";
import {
  AccessTierSchema,
  ActivityKindKeySchema,
  AgeCadenceSchema,
  AgeStageKeySchema,
  DispositionKeySchema,
  DomainKeySchema,
  ProgramKeySchema,
  SlugKeySchema,
  ThemeKeySchema,
} from "#src/schema/primitives";

export const AgeStageSchema = z.object({
  key: AgeStageKeySchema,
  name_vi: z.string().trim().min(1),
  short_label_vi: z.string().trim().min(1),
  age_range_label: z.string().trim().min(1),
  cadence: AgeCadenceSchema,
  cadence_label_vi: z.string().trim().min(1),
  session_minutes_range: z.tuple([
    z.number().int().min(1),
    z.number().int().min(1),
  ]),
  recommended_mix_vi: z.string().trim().min(1),
  max_objects: z.number().int().min(1),
  max_criteria: z.number().int().min(1),
  max_steps: z.number().int().min(1),
  max_difficulty: z.number().int().min(1).max(5),
});
export type AgeStageDefinition = z.infer<typeof AgeStageSchema>;

export const StrandDefinitionSchema = z.object({
  key: SlugKeySchema,
  name_vi: z.string().trim().min(1),
});
export type StrandDefinition = z.infer<typeof StrandDefinitionSchema>;

export const DomainProgressionSchema = z.object({
  summary_vi: z.string().trim().min(1),
  by_stage: z.object({
    "toddler-2-3": z.string().trim().min(1),
    "mam-3-4": z.string().trim().min(1),
    "choi-4-5": z.string().trim().min(1),
    "pre-k-5-6": z.string().trim().min(1),
  }),
});
export type DomainProgression = z.infer<typeof DomainProgressionSchema>;

export const DomainSchema = z.object({
  key: DomainKeySchema,
  name_vi: z.string().trim().min(1),
  short_name_vi: z.string().trim().min(1),
  strands: z.array(StrandDefinitionSchema).min(1),
  progression: DomainProgressionSchema,
});
export type DomainDefinition = z.infer<typeof DomainSchema>;

export const DispositionSchema = z.object({
  key: DispositionKeySchema,
  name_vi: z.string().trim().min(1),
  observable_signs_vi: z.string().trim().min(1),
});
export type DispositionDefinition = z.infer<typeof DispositionSchema>;

export const ThemeRingSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);
export type ThemeRing = z.infer<typeof ThemeRingSchema>;

export const ThemeSchema = z.object({
  key: ThemeKeySchema,
  ring: ThemeRingSchema,
  name_vi: z.string().trim().min(1),
  age_stages: z.array(AgeStageKeySchema).min(1),
  focus_vi: z.string().trim().min(1),
  primary_domains: z.array(DomainKeySchema).min(1),
});
export type ThemeDefinition = z.infer<typeof ThemeSchema>;

export const ActivityKindMetadataSchema = z.object({
  key: ActivityKindKeySchema,
  name_vi: z.string().trim().min(1),
  interaction_summary_vi: z.string().trim().min(1),
  pedagogical_focus_vi: z.string().trim().min(1),
  sub_templates: z.array(SlugKeySchema),
});
export type ActivityKindMetadata = z.infer<typeof ActivityKindMetadataSchema>;

export const ProgramGroupSchema = z.enum(["core", "extended"]);
export type ProgramGroup = z.infer<typeof ProgramGroupSchema>;

export const ProgramBlueprintSchema = z.object({
  key: ProgramKeySchema,
  group: ProgramGroupSchema,
  name_vi: z.string().trim().min(1),
  description_vi: z.string().trim().min(1),
  audience_vi: z.string().trim().min(1),
  cadence_summary_vi: z.string().trim().min(1),
  recommended_age_stages: z.array(AgeStageKeySchema).min(1),
  access_tier: AccessTierSchema,
  weekly_target_default: z.number().int().min(1).max(14),
  unit_keys: z.array(SlugKeySchema).min(1),
});
export type ProgramBlueprint = z.infer<typeof ProgramBlueprintSchema>;
