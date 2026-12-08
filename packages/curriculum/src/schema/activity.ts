import { z } from "zod";
import {
  AccessTierSchema,
  ActivityAssetsSchema,
  ActivityFallbackSchema,
  AgeStageKeySchema,
  CognitiveLoadSchema,
  DispositionKeySchema,
  DomainKeySchema,
  FallbackPaletteTokenSchema,
  SlugKeySchema,
  ThemeKeySchema,
  UnitPhaseSchema,
} from "#src/schema/primitives";
import {
  ActivityKindMetadataSchema,
  AgeStageSchema,
  DispositionSchema,
  DomainSchema,
  ProgramBlueprintSchema,
  ThemeSchema,
} from "#src/schema/registry";

export const ExploreCardItemSchema = z.object({
  card_key: SlugKeySchema,
  title: z.string().trim().min(1),
  spoken_text: z.string().trim().min(1),
  fun_fact: z.string().trim().min(1),
  adult_prompt: z.string().trim().min(1),
  image_asset_key: z.string().trim().min(1).optional(),
  audio_asset_key: z.string().trim().min(1).optional(),
  fallback: ActivityFallbackSchema,
});
export type ExploreCardItem = z.infer<typeof ExploreCardItemSchema>;

export const ExploreCardPayloadSchema = z.object({
  cards: z.array(ExploreCardItemSchema).min(1),
});
export type ExploreCardPayload = z.infer<typeof ExploreCardPayloadSchema>;

export const RealWorldPayloadSchema = z.object({
  duration_minutes: z.number().int().min(1).max(30),
  materials: z.array(z.string().trim().min(1)).min(1),
  steps: z.tuple([
    z.string().trim().min(1),
    z.string().trim().min(1),
    z.string().trim().min(1),
  ]),
  taiwa_questions: z.array(z.string().trim().min(1)).min(1),
  safety_note: z.string().trim().min(1).optional(),
  fallback: ActivityFallbackSchema,
});
export type RealWorldPayload = z.infer<typeof RealWorldPayloadSchema>;

export const StoryRhymeHotspotSchema = z.object({
  hotspot_key: SlugKeySchema,
  character_vi: z.string().trim().min(1),
  reaction_vi: z.string().trim().min(1),
  audio_asset_key: z.string().trim().min(1).optional(),
  fallback: ActivityFallbackSchema,
});
export type StoryRhymeHotspot = z.infer<typeof StoryRhymeHotspotSchema>;

export const StoryRhymeEmotionChoiceSchema = z.object({
  choice_key: SlugKeySchema,
  label_vi: z.string().trim().min(1),
  response_vi: z.string().trim().min(1),
  fallback: ActivityFallbackSchema,
});
export type StoryRhymeEmotionChoice = z.infer<
  typeof StoryRhymeEmotionChoiceSchema
>;

export const StoryRhymePageSchema = z.object({
  page_key: SlugKeySchema,
  text_vi: z.string().trim().min(1),
  spoken_text: z.string().trim().min(1),
  interactive_prompt_vi: z.string().trim().min(1),
  image_asset_key: z.string().trim().min(1).optional(),
  audio_asset_key: z.string().trim().min(1).optional(),
  hotspots: z.array(StoryRhymeHotspotSchema).min(1).max(4).optional(),
  fallback: ActivityFallbackSchema,
});
export type StoryRhymePage = z.infer<typeof StoryRhymePageSchema>;

export const StoryRhymePayloadSchema = z.object({
  mode: z.enum(["story", "rhyme"]),
  pages: z.array(StoryRhymePageSchema).min(4).max(8),
  closing_questions: z.array(z.string().trim().min(1)).min(1),
  emotion_choices: z
    .array(StoryRhymeEmotionChoiceSchema)
    .min(2)
    .max(4)
    .optional(),
});
export type StoryRhymePayload = z.infer<typeof StoryRhymePayloadSchema>;

export const THINK_PLAY_TEMPLATES = [
  "pick",
  "pair-match",
  "sort-groups",
  "sequence-pattern",
  "memory-cards",
  "shape-puzzle",
  "grid-command",
] as const;
export const ThinkPlayTemplateSchema = z.enum(THINK_PLAY_TEMPLATES);
export type ThinkPlayTemplate = z.infer<typeof ThinkPlayTemplateSchema>;

export const GridCoordSchema = z.object({
  row: z.number().int().min(0).max(5),
  col: z.number().int().min(0).max(5),
});
export type GridCoord = z.infer<typeof GridCoordSchema>;

export const ThinkPlayGridConfigSchema = z.object({
  rows: z.number().int().min(2).max(5),
  cols: z.number().int().min(2).max(5),
  start: GridCoordSchema,
  goal: GridCoordSchema,
  obstacles: z.array(GridCoordSchema).default([]),
  max_commands: z.number().int().min(1).max(12).default(8),
});
export type ThinkPlayGridConfig = z.infer<typeof ThinkPlayGridConfigSchema>;

export const ThinkPlayItemSchema = z.object({
  item_key: SlugKeySchema,
  label: z.string().trim().min(1),
  group: z.string().trim().min(1).optional(),
  match_key: SlugKeySchema.optional(),
  order_index: z.number().int().min(0).optional(),
  is_target: z.boolean().optional(),
  image_asset_key: z.string().trim().min(1).optional(),
  audio_asset_key: z.string().trim().min(1).optional(),
  fallback: ActivityFallbackSchema,
});
export type ThinkPlayItem = z.infer<typeof ThinkPlayItemSchema>;

export const ThinkPlayPayloadSchema = z.object({
  template: ThinkPlayTemplateSchema,
  prompt_vi: z.string().trim().min(1),
  items: z.array(ThinkPlayItemSchema).min(2),
  grid: ThinkPlayGridConfigSchema.optional(),
  success_feedback_vi: z.string().trim().min(1),
  gentle_hint_vi: z.string().trim().min(1),
});
export type ThinkPlayPayload = z.infer<typeof ThinkPlayPayloadSchema>;

export const LiteracyTraceExampleWordSchema = z.object({
  word: z.string().trim().min(1),
  spoken_text: z.string().trim().min(1),
  fallback: ActivityFallbackSchema,
});
export type LiteracyTraceExampleWord = z.infer<
  typeof LiteracyTraceExampleWordSchema
>;

export const LiteracyTracePayloadSchema = z.object({
  mode: z.enum([
    "letter-recognition",
    "tone-mark",
    "syllable-blend",
    "stroke-trace",
  ]),
  target_grapheme: z.string().trim().min(1),
  spoken_phoneme: z.string().trim().min(1),
  stroke_directions: z.array(z.string().trim().min(1)).min(1),
  example_words: z.array(LiteracyTraceExampleWordSchema).min(1),
});
export type LiteracyTracePayload = z.infer<typeof LiteracyTracePayloadSchema>;

export const CreativeLabStickerSchema = z.object({
  sticker_key: SlugKeySchema,
  label: z.string().trim().min(1),
  symbol: z.string().trim().min(1),
});
export type CreativeLabSticker = z.infer<typeof CreativeLabStickerSchema>;

export const CreativeLabPayloadSchema = z.object({
  studio: z.enum(["free-draw", "music-pad", "collage-mix"]),
  prompt_vi: z.string().trim().min(1),
  palette_tokens: z.array(FallbackPaletteTokenSchema).min(1),
  sound_notes: z.array(z.string().trim().min(1)).optional(),
  stickers: z.array(CreativeLabStickerSchema).optional(),
});
export type CreativeLabPayload = z.infer<typeof CreativeLabPayloadSchema>;

export const InquiryDialoguePayloadSchema = z.object({
  scenario_vi: z.string().trim().min(1),
  open_questions: z.array(z.string().trim().min(1)).min(2),
  thought_starters: z.array(z.string().trim().min(1)).min(2),
  adult_facilitation_tip_vi: z.string().trim().min(1),
});
export type InquiryDialoguePayload = z.infer<
  typeof InquiryDialoguePayloadSchema
>;

export const MilestoneObservationItemSchema = z.object({
  observation_key: SlugKeySchema,
  behavior_vi: z.string().trim().min(1),
  levels: z.object({
    not_yet_vi: z.string().trim().min(1),
    with_prompt_vi: z.string().trim().min(1),
    confident_vi: z.string().trim().min(1),
  }),
});
export type MilestoneObservationItem = z.infer<
  typeof MilestoneObservationItemSchema
>;

export const MilestoneCheckPayloadSchema = z.object({
  domain_context_vi: z.string().trim().min(1),
  observations: z.array(MilestoneObservationItemSchema).min(1),
});
export type MilestoneCheckPayload = z.infer<typeof MilestoneCheckPayloadSchema>;

const ActivityBaseSchema = z.object({
  key: SlugKeySchema,
  title_vi: z.string().trim().min(1),
  summary_vi: z.string().trim().min(1),
  phase: UnitPhaseSchema,
  domain_key: DomainKeySchema,
  strand_key: SlugKeySchema,
  age_stage: AgeStageKeySchema,
  disposition_keys: z.array(DispositionKeySchema).min(1).max(3),
  access_tier: AccessTierSchema,
  estimated_minutes: z.number().int().min(1).max(20),
  cognitive_load: CognitiveLoadSchema,
  assets: ActivityAssetsSchema.optional(),
  fallback: ActivityFallbackSchema,
});

export const ExploreCardActivitySchema = ActivityBaseSchema.extend({
  kind: z.literal("explore-card"),
  payload: ExploreCardPayloadSchema,
});
export type ExploreCardActivity = z.infer<typeof ExploreCardActivitySchema>;

export const RealWorldActivitySchema = ActivityBaseSchema.extend({
  kind: z.literal("real-world"),
  payload: RealWorldPayloadSchema,
});
export type RealWorldActivity = z.infer<typeof RealWorldActivitySchema>;

export const StoryRhymeActivitySchema = ActivityBaseSchema.extend({
  kind: z.literal("story-rhyme"),
  payload: StoryRhymePayloadSchema,
});
export type StoryRhymeActivity = z.infer<typeof StoryRhymeActivitySchema>;

export const ThinkPlayActivitySchema = ActivityBaseSchema.extend({
  kind: z.literal("think-play"),
  payload: ThinkPlayPayloadSchema,
});
export type ThinkPlayActivity = z.infer<typeof ThinkPlayActivitySchema>;

export const LiteracyTraceActivitySchema = ActivityBaseSchema.extend({
  kind: z.literal("literacy-trace"),
  payload: LiteracyTracePayloadSchema,
});
export type LiteracyTraceActivity = z.infer<typeof LiteracyTraceActivitySchema>;

export const CreativeLabActivitySchema = ActivityBaseSchema.extend({
  kind: z.literal("creative-lab"),
  payload: CreativeLabPayloadSchema,
});
export type CreativeLabActivity = z.infer<typeof CreativeLabActivitySchema>;

export const InquiryDialogueActivitySchema = ActivityBaseSchema.extend({
  kind: z.literal("inquiry-dialogue"),
  payload: InquiryDialoguePayloadSchema,
});
export type InquiryDialogueActivity = z.infer<
  typeof InquiryDialogueActivitySchema
>;

export const MilestoneCheckActivitySchema = ActivityBaseSchema.extend({
  kind: z.literal("milestone-check"),
  payload: MilestoneCheckPayloadSchema,
});
export type MilestoneCheckActivity = z.infer<
  typeof MilestoneCheckActivitySchema
>;

export const ActivitySchema = z.discriminatedUnion("kind", [
  ExploreCardActivitySchema,
  RealWorldActivitySchema,
  StoryRhymeActivitySchema,
  ThinkPlayActivitySchema,
  LiteracyTraceActivitySchema,
  CreativeLabActivitySchema,
  InquiryDialogueActivitySchema,
  MilestoneCheckActivitySchema,
]);
export type Activity = z.infer<typeof ActivitySchema>;

export const LearningUnitSchema = z.object({
  key: SlugKeySchema,
  title_vi: z.string().trim().min(1),
  summary_vi: z.string().trim().min(1),
  theme_key: ThemeKeySchema,
  age_stage: AgeStageKeySchema,
  primary_domain_key: DomainKeySchema,
  domain_keys: z.array(DomainKeySchema).min(1),
  disposition_keys: z.array(DispositionKeySchema).min(1).max(3),
  access_tier: AccessTierSchema,
  estimated_minutes: z.number().int().min(1).max(30),
  activity_keys: z.array(SlugKeySchema).min(2).max(4),
  adult_guidance_vi: z.string().trim().min(1),
  fallback: ActivityFallbackSchema,
});
export type LearningUnit = z.infer<typeof LearningUnitSchema>;

export const ProgramPatchSchema = z.object({
  hidden_unit_keys: z.array(SlugKeySchema).default([]),
  reordered_unit_keys: z.array(SlugKeySchema).default([]),
  swapped_activities: z
    .record(SlugKeySchema, z.record(SlugKeySchema, SlugKeySchema))
    .default({}),
  added_unit_keys: z.array(SlugKeySchema).default([]),
  adult_notes: z.record(SlugKeySchema, z.string().trim().max(500)).default({}),
  weekly_target: z.number().int().min(1).max(14).optional(),
});
export type ProgramPatch = z.infer<typeof ProgramPatchSchema>;
export type ProgramPatchInput = z.input<typeof ProgramPatchSchema>;

export const ActivityProgressStatusSchema = z.enum([
  "not_started",
  "in_progress",
  "completed",
]);
export type ActivityProgressStatus = z.infer<
  typeof ActivityProgressStatusSchema
>;

export const ActivityProgressRecordSchema = z.object({
  unit_key: SlugKeySchema,
  activity_key: SlugKeySchema,
  status: ActivityProgressStatusSchema,
  completed_count: z.number().int().min(0),
  last_played_at: z.string().nullable().optional(),
});
export type ActivityProgressRecord = z.infer<
  typeof ActivityProgressRecordSchema
>;

export const CurriculumCatalogSchema = z.object({
  age_stages: z.array(AgeStageSchema),
  domains: z.array(DomainSchema),
  dispositions: z.array(DispositionSchema),
  themes: z.array(ThemeSchema),
  activity_kinds: z.array(ActivityKindMetadataSchema),
  programs: z.array(ProgramBlueprintSchema),
  activities: z.array(ActivitySchema),
  units: z.array(LearningUnitSchema),
});
export type CurriculumCatalog = z.infer<typeof CurriculumCatalogSchema>;
