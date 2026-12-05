import type { GameMechanic } from "@mindkid/shared/taxonomy-types";
import type { z } from "zod";

export type LayoutId =
  | "grid"
  | "horizontal-row"
  | "grid-2x4"
  | "flex-wrap"
  | "top-source-bottom-target"
  | "left-source-right-target"
  | "multi-bucket-bottom"
  | "split-columns"
  | "two-column-matching"
  | "card-flip-grid"
  | "horizontal-track"
  | "step-ladder"
  | "number-bond-tree"
  | "ten-frame-split"
  | "horizontal-slot-track"
  | "matrix-slot-grid"
  | "clue-board"
  | "matrix-3x3"
  | "equation-rows"
  | "mirror-axis-split"
  | "free-scene"
  | "measure-strip"
  | "weave-grid"
  | "single-focus"
  | "scatter-board";

import type { AgeBand } from "@mindkid/shared/age-bands";

// biome-ignore lint/performance/noBarrelFile: Canonical types re-exported for game engine
export { AGE_BANDS, type AgeBand } from "@mindkid/shared/age-bands";
export type ContentStatus =
  | "draft"
  | "in_review"
  | "approved"
  | "published"
  | "archived";

export interface GameTemplateLimits {
  item_count: [min: number, max: number];
  distractor_count: [min: number, max: number];
  target_count: [min: number, max: number];
}

export interface ScoringSchema {
  max_score: number;
  pass_threshold: number;
  star_thresholds: [star1: number, star2: number, star3: number];
}

export const STANDARD_SCORING: ScoringSchema = {
  max_score: 100,
  pass_threshold: 60,
  star_thresholds: [60, 80, 100],
};

import type { PlayVerb } from "#src/interaction";

export interface EngineInputConfig {
  readonly family: string;
  readonly verbs: readonly PlayVerb[];
  readonly tolerance_px?: number;
}

export interface GameTemplate<
  C extends z.ZodType = z.ZodType,
  D extends z.ZodType = z.ZodType,
> {
  code: `GT-${string}`;
  name: string;
  mechanic: GameMechanic;
  layouts: LayoutId[];
  content_contract: C;
  difficulty_contract: D;
  limits: GameTemplateLimits;
  age_min: 3 | 4 | 5 | 6;
  age_max: 3 | 4 | 5 | 6;
  banned_age_bands?: AgeBand[];
  requires_tap_fallback: boolean;
  /** `text` có trong union của `assetSchema()` nên phải khai được ở đây. */
  asset_kinds: ("emoji" | "image" | "audio" | "text")[];
  kind?: "assess" | "teach";
  scoring: ScoringSchema;
  events: string[];
  engine_session: string;
  status: ContentStatus;
  version: number;
  input?: EngineInputConfig;
  /**
   * Cờ sandbox / free-play (`sandbox-free-play`): không điều kiện thắng, không
   * điểm, không kết thúc cưỡng bức; chỉ phát sự kiện sử dụng ẩn danh. Thiếu =
   * false. Chưa template legacy nào bật; phiên dựng bằng `SandboxSession` của kernel.
   */
  sandbox?: boolean;
}

export interface TemplateDefinition<
  C extends z.ZodType = z.ZodType,
  D extends z.ZodType = z.ZodType,
> extends GameTemplate<C, D> {
  session?: () => Promise<object>;
}

export function defineTemplate<
  C extends z.ZodType = z.ZodType,
  D extends z.ZodType = z.ZodType,
>(def: TemplateDefinition<C, D>): TemplateDefinition<C, D> {
  return def;
}

// Hợp đồng phiên sống ở `@mindkid/kernel` (thuần TS); giữ đường import cũ để
// mọi template và test không phải đổi. Cùng một đối tượng frozen ở mọi nơi.
export {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type FeedbackKind,
  type GameAction,
  type GameActionValue,
  type TelemetryEventData,
} from "@mindkid/kernel";
