import { z } from "zod";

export const SLUG_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export const SlugKeySchema = z
  .string()
  .min(2)
  .max(80)
  .regex(SLUG_PATTERN, "Slug phải là kebab-case tiếng Anh hợp lệ");

export const ACCESS_TIERS = ["free", "login", "standard", "premium"] as const;
export const AccessTierSchema = z.enum(ACCESS_TIERS);
export type AccessTier = z.infer<typeof AccessTierSchema>;

export const ACCESS_TIER_RANK: Record<AccessTier, number> = {
  free: 0,
  login: 1,
  standard: 2,
  premium: 3,
};

export const AGE_STAGE_KEYS = [
  "toddler-2-3",
  "mam-3-4",
  "choi-4-5",
  "pre-k-5-6",
] as const;
export const AgeStageKeySchema = z.enum(AGE_STAGE_KEYS);
export type AgeStageKey = z.infer<typeof AgeStageKeySchema>;

export const AGE_CADENCE_KEYS = [
  "daily-rhythm",
  "theme-cycle",
  "spiral-theme",
  "readiness-track",
] as const;
export const AgeCadenceSchema = z.enum(AGE_CADENCE_KEYS);
export type AgeCadence = z.infer<typeof AgeCadenceSchema>;

export const DOMAIN_KEYS = [
  "mathematics",
  "thinking-ef",
  "vietnamese-language",
  "english-play",
  "science-steam",
  "world-culture",
  "music-rhythm",
  "visual-arts",
  "physical-health",
  "sel-life-skills",
] as const;
export const DomainKeySchema = z.enum(DOMAIN_KEYS);
export type DomainKey = z.infer<typeof DomainKeySchema>;

export const DISPOSITION_KEYS = [
  "curiosity",
  "growth-mindset",
  "persistence",
  "creativity",
  "reflectiveness",
  "empathy-agency",
  "multiliteracy",
] as const;
export const DispositionKeySchema = z.enum(DISPOSITION_KEYS);
export type DispositionKey = z.infer<typeof DispositionKeySchema>;

export const THEME_KEYS = [
  "me-body-health",
  "family-home",
  "school-friends-tokkatsu",
  "animals-around",
  "plants-garden",
  "food-nutrition-shokuiku",
  "toys-objects-materials",
  "traffic-safety",
  "jobs-community",
  "water-weather-nature",
  "time-seasons-tet",
  "vietnam-heritage",
  "space-planets",
  "dinosaurs-prehistory",
  "ocean-wonders",
  "insects-lifecycle",
  "light-shadow-sound",
  "mini-science-lab",
  "builders-maker-loose-parts",
  "unplugged-coding-robots",
  "forest-green-earth",
  "world-cultures-time-machine",
  "feelings-mindfulness-yoga",
  "safety-superhero",
  "media-ai-detective",
  "big-questions-p4c",
  "finance-design-market",
  "montessori-life-skills",
  "show-tell-puppet-stage",
  "bilingual-play-world",
] as const;
export const ThemeKeySchema = z.enum(THEME_KEYS);
export type ThemeKey = z.infer<typeof ThemeKeySchema>;

export const ACTIVITY_KIND_KEYS = [
  "explore-card",
  "story-rhyme",
  "think-play",
  "literacy-trace",
  "creative-lab",
  "inquiry-dialogue",
  "real-world",
  "milestone-check",
] as const;
export const ActivityKindKeySchema = z.enum(ACTIVITY_KIND_KEYS);
export type ActivityKindKey = z.infer<typeof ActivityKindKeySchema>;

export const PROGRAM_KEYS = [
  "toddler-rhythm-2-3",
  "mam-discovery-3-4",
  "choi-steam-4-5",
  "pre-k-readiness-5-6",
  "gdmn-vn-36w",
  "steam-makers",
  "montessori-shokuiku",
  "global-inquiry",
] as const;
export const ProgramKeySchema = z.enum(PROGRAM_KEYS);
export type ProgramKey = z.infer<typeof ProgramKeySchema>;

export const UNIT_PHASE_KEYS = [
  "discover",
  "play-create",
  "apply-reflect",
] as const;
export const UnitPhaseSchema = z.enum(UNIT_PHASE_KEYS);
export type UnitPhase = z.infer<typeof UnitPhaseSchema>;

export const FALLBACK_SVG_SHAPES = [
  "circle",
  "rounded-square",
  "star",
  "leaf",
  "sun",
  "house",
  "cloud",
  "heart",
  "wave",
  "diamond",
] as const;
export const FallbackSvgShapeSchema = z.enum(FALLBACK_SVG_SHAPES);
export type FallbackSvgShape = z.infer<typeof FallbackSvgShapeSchema>;

export const FALLBACK_PALETTE_TOKENS = [
  "warm-sun",
  "meadow-green",
  "sky-blue",
  "coral-peach",
  "lavender-soft",
  "berry-rose",
  "sand-cream",
] as const;
export const FallbackPaletteTokenSchema = z.enum(FALLBACK_PALETTE_TOKENS);
export type FallbackPaletteToken = z.infer<typeof FallbackPaletteTokenSchema>;

export const FALLBACK_AUDIO_CUES = [
  "chime-soft",
  "tap-wood",
  "bell-happy",
  "marimba-up",
  "breeze-gentle",
  "drum-warm",
] as const;
export const FallbackAudioCueSchema = z.enum(FALLBACK_AUDIO_CUES);
export type FallbackAudioCue = z.infer<typeof FallbackAudioCueSchema>;

export const ActivityFallbackSchema = z.object({
  svg_shape: FallbackSvgShapeSchema,
  palette_token: FallbackPaletteTokenSchema,
  symbol: z.string().trim().min(1),
  label: z.string().trim().min(1),
  audio_cue: FallbackAudioCueSchema,
});
export type ActivityFallback = z.infer<typeof ActivityFallbackSchema>;

export const ActivityAssetsSchema = z.object({
  image_key: z.string().trim().min(1).optional(),
  audio_key: z.string().trim().min(1).optional(),
});
export type ActivityAssets = z.infer<typeof ActivityAssetsSchema>;

export const CognitiveLoadSchema = z.object({
  object_count: z.number().int().min(1).max(12),
  criteria_count: z.number().int().min(1).max(5),
  step_count: z.number().int().min(1).max(6),
  difficulty: z.number().int().min(1).max(5),
});
export type CognitiveLoad = z.infer<typeof CognitiveLoadSchema>;
