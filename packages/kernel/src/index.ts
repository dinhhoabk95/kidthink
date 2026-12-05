export { adoptParsedContent } from "./content/adopt-parsed.js";
export type {
  InputEnvelope,
  InputEvent,
  InputEventOf,
  InputPayload,
  InputPoint,
  InputSource,
  InputVerb,
} from "./input/event.js";
export {
  clampConfidence,
  createTapEvent,
  INPUT_SOURCES,
  INPUT_VERBS,
  isInputVerb,
} from "./input/event.js";
export type {
  InputFallbackChannel,
  InputFallbackSuggestion,
  InputGateDecision,
  InputGateOptions,
  InputRejectionReason,
} from "./input/gate.js";
export {
  DEFAULT_FALLBACK_AFTER,
  INPUT_REJECTED_EVENT,
  InputGate,
  MAX_INPUT_DIAGNOSTICS,
} from "./input/gate.js";
export type {
  PlayerCelebration,
  SessionCelebration,
} from "./players/celebration.js";
export { celebrateAll } from "./players/celebration.js";
export type {
  PlayerRole,
  PlayMode,
  PlayModeSelection,
  SessionPlayer,
} from "./players/roster.js";
export {
  createRoster,
  filterPersistentTelemetry,
  MAX_SESSION_PLAYERS,
  MIN_SESSION_PLAYERS,
  PLAY_MODES,
  PLAYER_ROLES,
  persistsProgress,
  selectPlayMode,
} from "./players/roster.js";
export type { TurnCue } from "./players/turn-manager.js";
export { TurnManager } from "./players/turn-manager.js";
export type {
  Clock,
  ManualClock,
} from "./ports/clock.js";
export { createManualClock } from "./ports/clock.js";
export type {
  Lifecycle,
  LifecycleEventKind,
  LifecycleListener,
  LifecycleState,
  ManualLifecycle,
} from "./ports/lifecycle.js";
export { createManualLifecycle } from "./ports/lifecycle.js";
export { deriveDerangement } from "./rng/derangement.js";
export { createRng, deriveStream } from "./rng/mulberry32.js";
export { shuffle } from "./rng/shuffle.js";
export type { Rng, RngStreamName } from "./rng/types.js";
export type {
  NarrationTrigger,
  RoundConfig,
  RoundRunnerOptions,
  RoundRunnerState,
  SessionFactory,
} from "./runner/round-runner.js";
export { RoundRunner } from "./runner/round-runner.js";
export { SandboxIdeas } from "./sandbox/ideas.js";
export type {
  SandboxSessionOptions,
  SandboxUsageReport,
} from "./sandbox/sandbox-session.js";
export {
  isSandboxEvent,
  SANDBOX_ACTION_EVENT,
  SANDBOX_END_EVENT,
  SANDBOX_EVENT_PREFIX,
  SandboxSession,
} from "./sandbox/sandbox-session.js";
export type { KernelBaseSessionOptions } from "./session/base.js";
export { KernelBaseSession } from "./session/base.js";
export type {
  ActionResult,
  FeedbackKind,
  GameAction,
  GameActionValue,
  KernelSession,
  SessionTelemetry,
  TelemetryEvent,
  TelemetryEventData,
} from "./session/contract.js";
export {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
} from "./session/contract.js";
export type { PipelineTarget } from "./session/pipeline.js";
export { runActionPipeline } from "./session/pipeline.js";
export type { TelemetryRecorderOptions } from "./session/recorder.js";
export { TelemetryRecorder } from "./session/recorder.js";
