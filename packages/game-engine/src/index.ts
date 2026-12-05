/// <reference lib="dom" />
// Public barrel entry point for @mindkid/game-engine (BR-MPA-01)

export type { InputEvent } from "@mindkid/kernel";
export { EmojiRef } from "./contracts/shared-fields";
export type {
  AgeBand,
  ContentStatus,
  GameTemplate,
  GameTemplateLimits,
  ScoringSchema,
} from "./contracts/types";
export { AGE_BANDS } from "./contracts/types";
export {
  ENGINE_EVENT_WILDCARD,
  type EngineConfig,
  type EventCallback,
  GameEngine,
} from "./core";
export {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  BaseGameSession,
  type FeedbackKind,
  type GameAction,
  type GameActionValue,
  type GameSession,
  type HintDemoStep,
  type HintLevel,
  type HintTarget,
  type SessionTelemetry,
  type TelemetryEvent,
  TemplateGameSession,
} from "./game-session";
export {
  getTemplateInput,
  TEMPLATE_INPUT_REGISTRY,
} from "./generated/input-registry.js";
export {
  createGameSessionSync,
  loadGameSession,
  preloadGameSession,
} from "./generated/session-loader.js";
export { STUDIO_TEMPLATE_OPTIONS } from "./generated/studio-options.js";
export {
  ALL_TEMPLATE_CODES,
  type TemplateCode,
} from "./generated/template-codes.js";
export {
  ALL_TEMPLATES,
  exportTemplateContracts,
  getGameTemplate,
  MVP_TEMPLATES,
  validateAgeBandForTemplate,
  validateContentPack,
} from "./generated/template-registry.js";
export { TEMPLATE_SEED_ENTRIES } from "./generated/template-seed.js";
export {
  ALL_LEVEL_GENERATORS,
  type GeneratedLevel,
  type GeneratorInput,
  getLevelGenerator,
  type LevelGenerator,
  type ThemeVocabulary,
  type VocabularyEntry,
} from "./generators/index.js";
export {
  createInputGate,
  dispatchInputEvent,
  gestureToInputEvent,
  type InputDispatchOutcome,
  type InputTargetSession,
  inputEventToGesture,
  inputVerbsOfPlayVerbs,
  type SessionInputGateOptions,
} from "./input/semantic.js";
export {
  sessionTouchTolerance,
  TOUCH_TOLERANCE_BY_AGE_PROFILE,
  type TouchTolerance,
  touchToleranceOfProfile,
} from "./input/touch-tolerance.js";
export {
  acceptsDragVerb,
  type Beat,
  type ClientPoint,
  type ElementRect,
  type EngineInput,
  type EngineView,
  type EntityVisual,
  type Gesture,
  getMinTouchTargetSize,
  InteractionManager,
  LIFECYCLE,
  PLAY_VERBS,
  type PlayVerb,
  TAP_ONLY_VERBS,
  toLogicPoint,
  type ViewEntity,
} from "./interaction";
export {
  DONG_DAO_CELEBRATION_CHANTS,
  type EncouragementMoment,
  PRESCHOOL_ENCOURAGEMENT_BY_BAND,
  pickEncouragementPhrase,
} from "./labels/encouragement-phrases.js";
export {
  GT001_STORY_LINE,
  GT001_THEME_STORIES,
  resolveGT001StoryLine,
} from "./labels/gt001-story-lines.js";
export {
  type AssetLabels,
  type KeywordAsset,
  resolveAssetLabels,
  spokenKeywordForAsset,
} from "./labels/spoken-keyword.js";
export {
  type AdultScreen,
  buildCoPlayCelebration,
  buildCoPlayScreens,
  CO_PLAY_ENTITLEMENT,
  CO_PLAY_MAX_PLAYERS,
  type CoPlayActivityContent,
  type CoPlayAvailability,
  type CoPlayCelebration,
  type CoPlayEntitlementKey,
  type CoPlayerKind,
  type CoPlayLayout,
  type CoPlayMode,
  type CoPlayPlayer,
  type CoPlayPlayerSettings,
  type CoPlayScreens,
  coPlayAvailability,
  coPlayTouchFloor,
  type KidScreen,
  leakedAnswers,
  longTermRecordOwner,
  planCoPlayLayout,
  REMOTE_PLAY,
  type RemotePlayStatus,
  type RosterIssue,
  rectsOverlap,
  requestRemotePlay,
  settingsForPlayers,
  validateCoPlayRoster,
} from "./layout/co-play.js";
export {
  getTouchFloor,
  getTouchFloorLogicPx,
  LOGIC_HEIGHT,
  LOGIC_WIDTH,
  SAFE_MARGIN_PX,
  SLOT_GAP_PX,
} from "./layout/constants.js";
export {
  computeBipartiteLayout,
  computeGridLayout,
  computeHorizontalRowLayout,
  computeMultiBucketLayout,
  computeTrackLayout,
} from "./layout/geometry.js";
export {
  computeFreeSceneLayout,
  computeMirrorAxisSplitLayout,
} from "./layout/geometry-boards.js";
export {
  computeHorizontalSlotTrackLayout,
  computeMatrixSlotGridLayout,
  computeNumberBondTreeLayout,
  computeTenFrameSplitLayout,
} from "./layout/geometry-numeracy.js";
export {
  findHitEntity,
  findHitSlotIndex,
  isPointInSlot,
  TAP_TOLERANCE_PX,
} from "./layout/hit-test.js";
export {
  type LayoutBaseInput,
  layoutForPlayers,
  MAX_PLAYERS,
  type PlayerLayout,
  type PlayerSpec,
  type PlayerZone,
  partitionPlayerZones,
  sessionTouchFloor,
  touchFloorOfProfile,
  touchFloorViolations,
  youngestProfile,
} from "./layout/player-zones.js";
export {
  isLayoutId,
  LAYOUT_IDS,
  LAYOUT_REGISTRY,
  resolveLayout,
} from "./layout/registry.js";
export {
  computeZonesForSession,
  type SessionZonesInput,
  stageFlagsOf,
} from "./layout/session-zones.js";
export {
  computeStageGroupsLayout,
  resolveStageRect,
  type StageGroupSpec,
  type StageGroupsInput,
} from "./layout/stage-groups.js";
export {
  computeStageZones,
  isPointInZone,
  type StageZones,
  type StageZonesInput,
  type ZoneRect,
} from "./layout/stage-zones.js";
export type {
  LayoutFn,
  LayoutId,
  LayoutInput,
  Slot,
  SlotRole,
} from "./layout/types.js";
export {
  OrderingMechanic,
  type OrderingMechanicOptions,
} from "./mechanics/ordering-mechanic.js";
export {
  type PairDefinition,
  PairingMechanic,
  type PairingMechanicOptions,
} from "./mechanics/pairing-mechanic.js";
export {
  type PlacementItem,
  PlacementMechanic,
  type PlacementMechanicOptions,
} from "./mechanics/placement-mechanic.js";
export {
  type SelectionItem,
  SelectionMechanic,
  type SelectionMechanicOptions,
} from "./mechanics/selection-mechanic.js";
export {
  type BufferedEvent,
  type BufferedEventPayload,
  createIndexedDbBufferStorage,
  createInMemoryBufferStorage,
  FLUSH_INTERVAL_MS,
  FLUSH_THRESHOLD,
  type IngestibleTelemetryEvent,
  MAX_BUFFER_BYTES,
  MAX_EVENT_AGE_MS,
  MAX_EVENTS_PER_BATCH,
  type OfflineBufferStorageAdapter,
  OfflineEventBuffer,
  type OfflineEventBufferOptions,
  PERSIST_INTERVAL_MS,
  type SendBufferedBatchFn,
  type SessionMeta,
} from "./offline-buffer";
export {
  type ActiveGestureVisualState,
  type CommitIcon,
  clearAllSprites,
  closeSpriteBitmapIfUnreferenced,
  drawActiveGestureOverlay,
  drawCentralTargetCard,
  drawCommitButton,
  drawMagneticSnapHalo,
  drawMascot,
  drawPromptZone,
  drawSceneBackground,
  drawTargetHoverAura,
  drawWoodenTokenDock,
  FLASHCARD_COUNTER_EMOJI_POOL,
  type GestureTransitionFlight,
  getEmojiSprite,
  getHeroEmojiSprite,
  getImageSprite,
  getWoodenTokenDockRect,
  MASCOT_POSES,
  MASCOT_SPRITE_FILES,
  MAX_IMAGE_SPRITES,
  type MascotPose,
  type MascotSprites,
  type PromptZoneOptions,
  type RegisterImageSpriteOptions,
  registerEmojiSprite,
  registerHeroEmojiSprite,
  registerImageSprite,
  unregisterImageSprite,
} from "./render/index.js";
export {
  drawEncouragementBanner,
  drawMontessoriControlOfErrorPill,
  type EncouragementBannerKind,
} from "./render/montessori-feedback.js";
export {
  SCENE_PAINTERS,
  type ScenePainter,
} from "./render/scene-themes.js";
export { createRng, deriveStream } from "./rng/mulberry32.js";
export { shuffle } from "./rng/shuffle.js";
export type { Rng, RngStreamName } from "./rng/types.js";
export {
  type NarrationTrigger,
  type RoundConfig,
  RoundRunner,
  type RoundRunnerOptions,
  type RoundRunnerState,
  type SessionFactory,
  withStoryLine,
} from "./round-runner";
export {
  type AssemblyAnchor,
  type AssemblyPart,
  type AssemblyPlacementResult,
  AssemblySystem,
} from "./systems/assembly-system.js";
export { AudioController } from "./systems/audio-controller";
export {
  type CardItem,
  type CardState,
  type CardStateItem,
  CardSystem,
  type FlipResult,
} from "./systems/card-system.js";
export {
  DegradationManager,
  type DegradationState,
} from "./systems/degradation";
export { designTokens } from "./systems/designTokens";
export {
  type BaseMascotPoseInput,
  drawFeedbackPulses,
  type FeedbackFrame,
  FeedbackOverlay,
  type FeedbackPoint,
  MASCOT_FEEDBACK_HOLD_MS,
  MILESTONE_BANNER_HOLD_MS,
  type OverlayFeedbackKind,
  resolveBaseMascotPose,
} from "./systems/feedback-overlay";
export {
  COMPLIMENTS,
  FEEDBACK_TABLE,
  type FeedbackConfig,
  type FeedbackState,
  FeedbackSystem,
  FORBIDDEN_WORDS,
  RETRY_ENCOURAGEMENTS,
} from "./systems/feedback-system";
export {
  EXTERNAL_HINT_LADDER_TEMPLATES,
  resolveSteppedHintTarget,
} from "./systems/hint-ladder";
export {
  canMove,
  cellKey,
  cellTowards,
  countDeadEnds,
  findPath,
  findRouteThrough,
  isDeadEnd,
  isInsideGrid,
  isJunction,
  isValidRoute,
  type MazeBlockedReason,
  type MazeCell,
  type MazeGrid,
  MazePathTracker,
  type MazeSide,
  type MazeStepResult,
  type MazeStepStatus,
  type MazeWall,
  nearestJunctionIndex,
  openNeighbors,
  reachableCells,
  sameCell,
} from "./systems/maze-system.js";
export {
  computeMirroredPoint,
  type GridCoord,
  getSymmetricGridPosition,
  isMirroredPointMatch,
  type MirrorAxis,
  type MirrorPoint,
  MirrorSystem,
  type SymmetricSlotPair,
} from "./systems/mirror-system.js";
export {
  type ControlOfErrorDiagnostics,
  type MontessoriExploreConfig,
  MontessoriExploreTracker,
  type MontessoriPhase,
} from "./systems/montessori-explore-system.js";
export {
  type CanvasViewport,
  type Particle,
  RenderSystem,
} from "./systems/render-system";
export {
  type FlipAxis,
  isPieceTransformMatch,
  type PieceTransform,
  type RotationAngle90,
  rotatePiece90,
  togglePieceFlip,
} from "./systems/rotation-system.js";
export {
  detectRule,
  type RuleDetectionOptions,
  type RuleDetectionResult,
} from "./systems/rule-detection-system.js";
export {
  type AgeBand as ScaffoldingAgeBand,
  resolveScaffoldingThresholds,
  type ScaffoldAction,
  type ScaffoldingBandThresholds,
  type ScaffoldingLevel,
  ScaffoldingSystem,
  type ScaffoldState,
} from "./systems/scaffolding";
export {
  type FindResult,
  type SceneObject,
  type SceneObjectState,
  SceneSystem,
} from "./systems/scene-system.js";
export {
  MAX_NOTE_VOLUME,
  MIN_RAMP_OUT_SEC,
  MINUS_ONE_DBTP_LINEAR,
  type NoteRecipe,
  RAMP_IN_SEC,
  SFXEngine,
  type SFXType,
  TRUE_PEAK_CEILING_LINEAR,
  VN_PENTATONIC_DEGREES,
  VN_PENTATONIC_HZ,
} from "./systems/sfx-engine";
export {
  computeMagneticPull,
  computeSquashStretch,
  type MagneticPullResult,
  type SquashStretchScale,
  sampleTactileSpring,
  type TactileMotionKind,
} from "./systems/spring-physics";
export {
  type TeacherVoiceText,
  teacherVoiceClipPaths,
  voiceSegmentsWithLead,
} from "./systems/teacher-voice";
export {
  type TracePathResult,
  type TracePoint,
  TraceSystem,
  type TraceWaypoint,
} from "./systems/trace-system.js";
export type {
  GT000Asset,
  GT000AssetRepresentation,
  GT000Content,
  GT000Difficulty,
  GT000InteractionHint,
  GT000PartWholeOperation,
  GT000QuantityRepKind,
  GT000RuleMemoryVariant,
  GT000SceneBoard,
  GT000SceneBoardMode,
  GT000Segment,
  GT000ShapeBadge,
  GT000SortingBasket,
  GT000SpatialAnchorProp,
  GT000SpatialRelation,
  GT000Step,
  GT000StoryContext,
  GT000ToneMark,
} from "./templates/GT-000/template.js";
export type {
  GT001Content,
  GT001Difficulty,
} from "./templates/GT-001/template.js";
export {
  GT002_ALL_STORY_LINES,
  GT002_DEFAULT_STORY_LINE,
  GT002_DEFAULT_THEME_PROFILE,
  GT002_OCEAN_STORY_LINE,
  GT002_THEME_PROFILES,
  GT002_THEME_STORIES,
  type GT002BoardStyle,
  type GT002SelectSfx,
  type GT002ThemeProfile,
  resolveGT002StoryLine,
  resolveGT002ThemeProfile,
} from "./templates/GT-002/gt002-story-lines.js";
export type {
  GT002ColorToken,
  GT002CompareRelation,
  GT002Content,
  GT002CriterionAnchor,
  GT002CriterionAnchorKind,
  GT002Difficulty,
  GT002GeometricSpec,
  GT002Item,
  GT002LeafCriterionAnchor,
  GT002PhonicsMode,
  GT002PlateVariant,
  GT002QuantityRep,
  GT002SelectionMode,
  GT002ShapeForm,
  GT002SizeTier,
} from "./templates/GT-002/template.js";
export type {
  GT003Content,
  GT003Difficulty,
} from "./templates/GT-003/template.js";
export { validateGT003Consistency } from "./templates/GT-003/template.js";
export type {
  GT004Content,
  GT004Difficulty,
} from "./templates/GT-004/template.js";
export type {
  GT005Content,
  GT005Difficulty,
} from "./templates/GT-005/template.js";
export type {
  GT006Content,
  GT006Difficulty,
} from "./templates/GT-006/template.js";
export type {
  GT007Content,
  GT007Difficulty,
} from "./templates/GT-007/template.js";
export type {
  GT008Content,
  GT008Difficulty,
} from "./templates/GT-008/template.js";
export type {
  GT009Content,
  GT009Difficulty,
} from "./templates/GT-009/template.js";
export type {
  GT010Content,
  GT010Difficulty,
} from "./templates/GT-010/template.js";
export type {
  GT011Content,
  GT011Difficulty,
} from "./templates/GT-011/template.js";
export type {
  GT012Content,
  GT012Difficulty,
} from "./templates/GT-012/template.js";
export type {
  GT013Content,
  GT013Difficulty,
} from "./templates/GT-013/template.js";
export type {
  GT014Content,
  GT014Difficulty,
} from "./templates/GT-014/template.js";
export type {
  GT015Content,
  GT015Difficulty,
} from "./templates/GT-015/template.js";
export type {
  GT016Content,
  GT016Difficulty,
} from "./templates/GT-016/template.js";
export type {
  GT017Content,
  GT017Difficulty,
} from "./templates/GT-017/template.js";
export type {
  GT018Content,
  GT018Difficulty,
} from "./templates/GT-018/template.js";
export type {
  GT019Content,
  GT019Difficulty,
} from "./templates/GT-019/template.js";
export type {
  GT020Content,
  GT020Difficulty,
} from "./templates/GT-020/template.js";
export type {
  GT021Content,
  GT021Difficulty,
} from "./templates/GT-021/template.js";
export type {
  GT022Content,
  GT022Difficulty,
} from "./templates/GT-022/template.js";
export type {
  GT023Content,
  GT023Difficulty,
} from "./templates/GT-023/template.js";
export type {
  GT024Content,
  GT024Difficulty,
} from "./templates/GT-024/template.js";
export type {
  GT025Content,
  GT025Difficulty,
} from "./templates/GT-025/template.js";
export type {
  GT026Content,
  GT026Difficulty,
} from "./templates/GT-026/template.js";
export type {
  GT027Content,
  GT027Difficulty,
} from "./templates/GT-027/template.js";
export type {
  GT028Content,
  GT028Difficulty,
} from "./templates/GT-028/template.js";
export type {
  GT029Content,
  GT029Difficulty,
} from "./templates/GT-029/template.js";
export type {
  GT030Content,
  GT030Difficulty,
} from "./templates/GT-030/template.js";
export type {
  GT031Content,
  GT031Difficulty,
} from "./templates/GT-031/template.js";
export type {
  GT032Content,
  GT032Difficulty,
} from "./templates/GT-032/template.js";
export type {
  GT033Content,
  GT033Difficulty,
} from "./templates/GT-033/template.js";
export type {
  GT034Content,
  GT034Difficulty,
  GT034Instrument,
} from "./templates/GT-034/template.js";
export type {
  GT035Content,
  GT035Difficulty,
} from "./templates/GT-035/template.js";
export {
  GT035CommandSchema,
  GT035ContentSchema,
  GT035DifficultySchema,
  isSolvableWithinMaxCommands as isGT035SolvableWithinMaxCommands,
} from "./templates/GT-035/template.js";
export type {
  GT036Content,
  GT036Difficulty,
  GT036PaletteItem,
} from "./templates/GT-036/template.js";
