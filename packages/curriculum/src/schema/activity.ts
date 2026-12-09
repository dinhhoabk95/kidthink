import { z } from "zod";
import {
  AccessTierSchema,
  ActivityAssetsSchema,
  ActivityFallbackSchema,
  AgeStageKeySchema,
  CognitiveLoadSchema,
  DispositionKeySchema,
  DomainKeySchema,
  FallbackAudioCueSchema,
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

const LiteracyTraceBaseShape = {
  target_grapheme: z.string().trim().min(1),
  spoken_phoneme: z.string().trim().min(1),
  prompt_vi: z.string().trim().min(1),
  example_words: z.array(LiteracyTraceExampleWordSchema).min(1),
  success_feedback_vi: z.string().trim().min(1),
  gentle_hint_vi: z.string().trim().min(1),
};

export const LiteracyTraceChoiceSchema = z.object({
  choice_key: SlugKeySchema,
  grapheme: z.string().trim().min(1),
  spoken_text: z.string().trim().min(1),
  is_target: z.boolean(),
});
export type LiteracyTraceChoice = z.infer<typeof LiteracyTraceChoiceSchema>;

export const LiteracyTraceBlendSchema = z.object({
  onset: z.string().trim().min(1),
  spoken_onset: z.string().trim().min(1),
  rime: z.string().trim().min(1),
  spoken_rime: z.string().trim().min(1),
  result: z.string().trim().min(1),
  spoken_result: z.string().trim().min(1),
});
export type LiteracyTraceBlend = z.infer<typeof LiteracyTraceBlendSchema>;

export const TracePointSchema = z.object({
  x: z.number().min(0).max(8),
  y: z.number().min(0).max(6),
});
export type TracePoint = z.infer<typeof TracePointSchema>;

export const LiteracyTraceDistractorPartSchema = z.object({
  text: z.string().trim().min(1),
  spoken_text: z.string().trim().min(1),
});
export type LiteracyTraceDistractorPart = z.infer<
  typeof LiteracyTraceDistractorPartSchema
>;

export const LiteracyTraceStrokeSchema = z.object({
  stroke_key: SlugKeySchema,
  direction_vi: z.string().trim().min(1),
  points: z.array(TracePointSchema).min(2),
});
export type LiteracyTraceStroke = z.infer<typeof LiteracyTraceStrokeSchema>;

export const LiteracyTraceGuideSchema = z.object({
  cols: z.number().int().min(2).max(8),
  rows: z.number().int().min(2).max(6),
});
export type LiteracyTraceGuide = z.infer<typeof LiteracyTraceGuideSchema>;

export const LiteracyTraceLetterRecognitionPayloadSchema = z.object({
  mode: z.literal("letter-recognition"),
  ...LiteracyTraceBaseShape,
  choices: z.array(LiteracyTraceChoiceSchema).min(2).max(6),
});

export const LiteracyTraceToneMarkPayloadSchema = z.object({
  mode: z.literal("tone-mark"),
  ...LiteracyTraceBaseShape,
  base_syllable: z.string().trim().min(1),
  choices: z.array(LiteracyTraceChoiceSchema).min(2).max(6),
});

export const LiteracyTraceSyllableBlendPayloadSchema = z.object({
  mode: z.literal("syllable-blend"),
  ...LiteracyTraceBaseShape,
  blend: LiteracyTraceBlendSchema,
  distractor_parts: z.array(LiteracyTraceDistractorPartSchema).min(1).max(4),
});

export const LiteracyTraceStrokeTracePayloadSchema = z.object({
  mode: z.literal("stroke-trace"),
  ...LiteracyTraceBaseShape,
  guide: LiteracyTraceGuideSchema,
  strokes: z.array(LiteracyTraceStrokeSchema).min(1).max(4),
});

export const LiteracyTracePayloadSchema = z.discriminatedUnion("mode", [
  LiteracyTraceLetterRecognitionPayloadSchema,
  LiteracyTraceToneMarkPayloadSchema,
  LiteracyTraceSyllableBlendPayloadSchema,
  LiteracyTraceStrokeTracePayloadSchema,
]);
export type LiteracyTracePayload = z.infer<typeof LiteracyTracePayloadSchema>;
export type LiteracyTraceMode = LiteracyTracePayload["mode"];

export const CreativeLabStickerSchema = z.object({
  sticker_key: SlugKeySchema,
  label: z.string().trim().min(1),
  symbol: z.string().trim().min(1),
});
export type CreativeLabSticker = z.infer<typeof CreativeLabStickerSchema>;

export const PENTATONIC_PITCHES = ["do", "re", "mi", "sol", "la"] as const;
export const PentatonicPitchSchema = z.enum(PENTATONIC_PITCHES);
export type PentatonicPitch = z.infer<typeof PentatonicPitchSchema>;

export const CreativeLabNoteSchema = z.object({
  note_key: SlugKeySchema,
  label_vi: z.string().trim().min(1),
  pitch: PentatonicPitchSchema,
  octave: z.union([z.literal(4), z.literal(5)]),
  palette_token: FallbackPaletteTokenSchema,
});
export type CreativeLabNote = z.infer<typeof CreativeLabNoteSchema>;

export const CreativeLabRhythmPadSchema = z.object({
  pad_key: SlugKeySchema,
  label_vi: z.string().trim().min(1),
  cue: FallbackAudioCueSchema,
});
export type CreativeLabRhythmPad = z.infer<typeof CreativeLabRhythmPadSchema>;

const CreativeLabBaseShape = {
  prompt_vi: z.string().trim().min(1),
  palette_tokens: z.array(FallbackPaletteTokenSchema).min(1),
  completion_message_vi: z.string().trim().min(1),
};

export const CreativeLabFreeDrawPayloadSchema = z.object({
  studio: z.literal("free-draw"),
  ...CreativeLabBaseShape,
  brush_sizes: z.array(z.number().int().min(4).max(32)).min(1).max(3),
  background_symbol: z.string().trim().min(1).optional(),
});

export const CreativeLabMusicPadPayloadSchema = z.object({
  studio: z.literal("music-pad"),
  ...CreativeLabBaseShape,
  notes: z.array(CreativeLabNoteSchema).min(3).max(8),
  rhythm_pads: z.array(CreativeLabRhythmPadSchema).max(3).default([]),
});

export const CreativeLabCollageMixPayloadSchema = z.object({
  studio: z.literal("collage-mix"),
  ...CreativeLabBaseShape,
  stickers: z.array(CreativeLabStickerSchema).min(2).max(12),
});

export const CreativeLabPayloadSchema = z.discriminatedUnion("studio", [
  CreativeLabFreeDrawPayloadSchema,
  CreativeLabMusicPadPayloadSchema,
  CreativeLabCollageMixPayloadSchema,
]);
export type CreativeLabPayload = z.infer<typeof CreativeLabPayloadSchema>;
export type CreativeLabStudio = CreativeLabPayload["studio"];

export const INQUIRY_DIALOGUE_FOCUSES = [
  "p4c",
  "sel",
  "show-tell",
  "media-literacy",
] as const;
export const InquiryDialogueFocusSchema = z.enum(INQUIRY_DIALOGUE_FOCUSES);
export type InquiryDialogueFocus = z.infer<typeof InquiryDialogueFocusSchema>;

export const InquiryDialoguePayloadSchema = z.object({
  scenario_vi: z.string().trim().min(1),
  focus: InquiryDialogueFocusSchema,
  scene_symbols: z.array(z.string().trim().min(1)).min(1).max(4),
  open_questions: z.array(z.string().trim().min(1)).length(3),
  thought_starters: z.array(z.string().trim().min(1)).min(2).max(4),
  adult_facilitation_tip_vi: z.string().trim().min(1),
  closing_message_vi: z.string().trim().min(1),
});
export type InquiryDialoguePayload = z.infer<
  typeof InquiryDialoguePayloadSchema
>;

export const MILESTONE_LEVELS = [
  "not_yet",
  "with_prompt",
  "confident",
] as const;
export type MilestoneLevel = (typeof MILESTONE_LEVELS)[number];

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
  observations: z.array(MilestoneObservationItemSchema).min(1).max(3),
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

export function buildMilestoneSkillKey(
  activity: Pick<MilestoneCheckActivity, "domain_key" | "strand_key">,
  observationKey: string
): string {
  return `${activity.domain_key}.${activity.strand_key}.${observationKey}`;
}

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
