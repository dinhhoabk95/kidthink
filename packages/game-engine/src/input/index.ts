// biome-ignore lint/performance/noBarrelFile: cửa `@mindkid/game-engine/input` cho input camera/micro (child-safety-privacy)
export {
  classifyMotionWindow,
  classifyStaticPose,
} from "./motion-gestures.js";
export {
  type AdaptationAdvice,
  type CameraPermissionState,
  EMPTY_REJECTION_STREAK,
  LOW_CONFIDENCE_STREAK_LIMIT,
  type MotionChannelMode,
  type MotionFallbackReason,
  type MotionModeDecision,
  type MotionModeInput,
  type RejectionStreak,
  recordGestureOutcome,
  resolveMotionMode,
} from "./motion-mode.js";
export {
  createMotionSession,
  EVENT_COOLDOWN_MS,
  MIN_ACCEPTED_CONFIDENCE,
  type MotionSession,
  type MotionSessionListener,
} from "./motion-session.js";
export {
  type MotionToInputOptions,
  motionEventToInputEvent,
  resolveStepFoot,
} from "./motion-to-input.js";
export {
  GESTURE_TOLERANCE_BY_PROFILE,
  relaxTolerance,
  toleranceForProfile,
} from "./motion-tolerance.js";
export {
  GESTURE_NAMES,
  type GestureName,
  type GestureTolerance,
  MOTION_VERBS,
  type MotionEvent,
  type MotionVerb,
  POSE_LANDMARK,
  POSE_NAMES,
  type PoseFrame,
  type PoseLandmark,
  type PoseName,
  STEP_NAMES,
  type StepName,
} from "./motion-types.js";
export {
  createVoicePractice,
  currentVoiceStep,
  reduceVoicePractice,
  type VoicePracticeEvent,
  type VoicePracticeMode,
  type VoicePracticePhase,
  type VoicePracticeState,
  type VoicePracticeStep,
} from "./voice-practice.js";
