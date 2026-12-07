import {
  FeedbackSystem,
  type GameEngine,
  type GameSession,
  TemplateGameSession,
  type ViewEntity,
} from "@mindkid/game-engine";
import {
  ENTITY_NAME_REPEAT_MS,
  speakEntityKeyword,
} from "~/composables/play/play-gesture-helpers";

export interface GestureVoiceCoordinator {
  speakInvitation(
    engine: GameEngine,
    session: GameSession,
    preTakenInvitation?: string | null
  ): void;
  speakName(
    engine: GameEngine,
    entity: ViewEntity | null,
    onDone?: () => void,
    opensRetry?: boolean
  ): void;
  speakWrongVoice(
    engine: GameEngine,
    session: GameSession,
    tapped: ViewEntity | null,
    speaksRetry: boolean
  ): void;
  cancelPendingVoice(): void;
}

export function createGestureVoiceCoordinator(
  onVoiceStart?: () => void
): GestureVoiceCoordinator {
  const retryVoice = new FeedbackSystem();
  const spokenNameAt = new Map<string, number>();
  let nameSession: GameSession | null = null;
  let retryPending = false;
  let voiceEpoch = 0;
  let consecutiveWrongCount = 0;

  function syncSession(session: GameSession): void {
    if (session !== nameSession) {
      nameSession = session;
      spokenNameAt.clear();
      consecutiveWrongCount = 0;
    }
  }

  function speakInvitation(
    engine: GameEngine,
    session: GameSession,
    preTakenInvitation?: string | null
  ): void {
    let invitation = preTakenInvitation;
    if (invitation === undefined) {
      invitation =
        session instanceof TemplateGameSession
          ? session.takeSpokenInvitation()
          : null;
    }
    if (invitation) {
      onVoiceStart?.();
      engine.audio.speakPrompt(invitation);
    }
  }

  function speakName(
    engine: GameEngine,
    entity: ViewEntity | null,
    onDone?: () => void,
    opensRetry = false
  ): void {
    if (engine.activeSession !== nameSession) {
      nameSession = engine.activeSession ?? null;
      spokenNameAt.clear();
    }
    const now = Date.now();
    const lastAt = entity ? spokenNameAt.get(entity.id) : undefined;
    const isRepeat =
      lastAt !== undefined && now - lastAt < ENTITY_NAME_REPEAT_MS;
    const hasVoice = Boolean(entity?.spokenLabel || entity?.spokenAudioPath);
    if (!(entity && hasVoice) || isRepeat || (retryPending && !opensRetry)) {
      onDone?.();
      return;
    }
    spokenNameAt.set(entity.id, now);
    onVoiceStart?.();
    speakEntityKeyword(engine, entity, onDone);
  }

  function speakWrongVoice(
    engine: GameEngine,
    session: GameSession,
    _tapped: ViewEntity | null,
    speaksRetry: boolean
  ): void {
    syncSession(session);
    if (!speaksRetry || retryPending) {
      return;
    }
    const pillLine =
      session instanceof TemplateGameSession
        ? session.takePillNarration()
        : null;
    if (pillLine) {
      retryPending = true;
      const epoch = voiceEpoch;
      onVoiceStart?.();
      engine.audio.speakPrompt(pillLine, () => {
        if (epoch === voiceEpoch) {
          retryPending = false;
        }
      });
      return;
    }

    consecutiveWrongCount += 1;
    if (consecutiveWrongCount % 2 !== 0) {
      return;
    }
    retryPending = true;
    const epoch = voiceEpoch;
    onVoiceStart?.();
    const clip = retryVoice.getRetryEncouragementClip();
    const done = () => {
      if (epoch === voiceEpoch) {
        retryPending = false;
      }
    };
    if (typeof engine.audio.speakEncouragement === "function") {
      engine.audio.speakEncouragement(clip, done);
    } else {
      engine.audio.speakPrompt(clip.text, done);
    }
  }

  function cancelPendingVoice(): void {
    voiceEpoch++;
    retryPending = false;
    consecutiveWrongCount = 0;
  }

  return {
    speakInvitation,
    speakName,
    speakWrongVoice,
    cancelPendingVoice,
  };
}
