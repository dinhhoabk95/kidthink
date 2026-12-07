import {
  type ActionResult,
  type FeedbackPoint,
  type GameEngine,
  type GameSession,
  type Gesture,
  isPointInZone,
  type OverlayFeedbackKind,
  type StageZones,
  TemplateGameSession,
  type ViewEntity,
} from "@mindkid/game-engine";
import {
  feedbackPointOf,
  WRONG_COOLDOWN_MS,
} from "~/composables/play/play-gesture-helpers";
import type { GestureVoiceCoordinator } from "~/composables/play/play-gesture-voice";

export function isSpeakerTap(
  gesture: Gesture,
  zones: StageZones | null | undefined
): boolean {
  if (gesture.type !== "tap" || !zones) {
    return false;
  }
  return isPointInZone(gesture.x, gesture.y, zones.promptSpeaker);
}

export function isActionTap(
  gesture: Gesture,
  session: TemplateGameSession,
  zones: StageZones | null | undefined
): boolean {
  if (gesture.type !== "tap" || !session.needsCommit || !zones) {
    return false;
  }
  return isPointInZone(gesture.x, gesture.y, zones.action);
}

export function getActiveSession(
  engine: GameEngine
): TemplateGameSession | null {
  if (!engine.acceptingInput) {
    return null;
  }
  const session = engine.activeSession;
  if (!(session instanceof TemplateGameSession && session.isAcceptingInput())) {
    return null;
  }
  return session;
}

export interface VerdictHandlerDeps {
  readonly voice: GestureVoiceCoordinator;
  readonly getViewEntities: () => readonly ViewEntity[];
  readonly syncView: () => void;
  readonly onRoundWon: () => void;
  readonly onRetryDisallowed?: () => void;
  readonly onVerdict?: (isCorrect: boolean) => void;
  readonly onFeedback?: (
    kind: OverlayFeedbackKind,
    point: FeedbackPoint
  ) => void;
}

const STRUCTURAL_LABEL_RE = /^(?:Ô|Bước)\s+\d/i;

function isMeaningfulSpokenLabel(label: string | undefined): boolean {
  if (!label) {
    return false;
  }
  return !STRUCTURAL_LABEL_RE.test(label.trim());
}

export function createVerdictHandler(deps: VerdictHandlerDeps) {
  let lastWrongAtMs = Number.NEGATIVE_INFINITY;

  function emitFeedback(kind: OverlayFeedbackKind, gesture: Gesture): void {
    const point = feedbackPointOf(gesture);
    if (point) {
      deps.onFeedback?.(kind, point);
    }
  }

  function handleSilentVerdict(
    engine: GameEngine,
    session: GameSession,
    tapped: ViewEntity | null
  ): void {
    const wasSelected = tapped?.state === "selected";
    deps.syncView();
    const isQuietUnselect =
      wasSelected &&
      tapped !== null &&
      deps.getViewEntities().find((e) => e.id === tapped.id)?.state === "idle";
    const invitation =
      session instanceof TemplateGameSession
        ? session.takeSpokenInvitation()
        : null;
    if (invitation) {
      deps.voice.speakInvitation(engine, session, invitation);
      return;
    }
    if (!isQuietUnselect && isMeaningfulSpokenLabel(tapped?.spokenLabel)) {
      deps.voice.speakName(engine, tapped);
    }
  }

  function applySuccessVerdict(
    engine: GameEngine,
    session: GameSession,
    gesture: Gesture
  ): void {
    deps.voice.cancelPendingVoice();
    engine.audio.stopVoice?.();
    if (gesture.type === "drop") {
      engine.audio.playSnapSound();
    } else {
      engine.audio.playPopCelebrateSound();
    }
    emitFeedback("success", gesture);
    if (typeof engine.resetScaffolding === "function") {
      engine.resetScaffolding();
    } else {
      engine.scaffolding?.onSuccess();
    }
    deps.syncView();
    if (session.checkWinCondition()) {
      deps.onRoundWon();
    }
  }

  return function handleVerdict(
    verdict: ActionResult,
    engine: GameEngine,
    session: GameSession,
    tapped: ViewEntity | null,
    gesture: Gesture
  ): void {
    if (verdict.feedback === "none") {
      handleSilentVerdict(engine, session, tapped);
      return;
    }

    if (!verdict.valid) {
      const speaksRetry = Date.now() - lastWrongAtMs >= WRONG_COOLDOWN_MS;
      deps.voice.speakWrongVoice(engine, session, tapped, speaksRetry);
    }

    deps.onVerdict?.(verdict.valid);

    if (verdict.valid) {
      applySuccessVerdict(engine, session, gesture);
      return;
    }

    engine.audio.playSoftFeedbackSound();
    emitFeedback("retry", gesture);
    const now = Date.now();
    if (now - lastWrongAtMs >= WRONG_COOLDOWN_MS) {
      engine.scaffolding?.onMiss();
    }
    lastWrongAtMs = now;
    deps.syncView();
    deps.onRetryDisallowed?.();
  };
}
