import {
  type EngineConfig,
  GameEngine,
  type RenderSystem,
  type RoundRunner,
  type StageZones,
} from "@mindkid/game-engine";
import type { AgeBand } from "@mindkid/shared/client";
import { nextTick, type Ref, ref } from "vue";
import {
  type CompletionOutcome,
  createOnceGuard,
  finishWithSessionRefresh,
  presentCompletion,
} from "~/composables/play/completion-outcome";
import {
  assertPlayRoundsValid,
  buildPlayEngineConfig,
  type IntroSessionView,
  readIntroStepFlags,
} from "~/composables/play/play-intro-narration";
import {
  createTimerBag,
  scheduleRetryDisallowedSkip,
  scheduleWonRoundCompletion,
  skipCurrentRoundIfUnwon,
} from "~/composables/play/play-round-token";
import {
  createPlayRoundRunner,
  mountPlayEngine,
} from "~/composables/play/play-session-rounds";
import {
  applyPlayRoundZones,
  preloadPlaySessionBundle,
} from "~/composables/play/play-session-stage";
import { usePlayAudio } from "~/composables/play/use-play-audio";
import {
  type CelebrationTier,
  type SessionCompleteSticker,
  usePlayTelemetry,
} from "~/composables/play/use-play-telemetry";
import { useApi } from "~/composables/use-api";

export interface JsonObject {
  [key: string]: string | number | boolean | readonly string[] | undefined;
}

export interface RoundPayload {
  round_index: number;
  instruction?: string | null;
  instruction_audio_path?: string | null;
  narration_template?: string | null;
  content_pack: JsonObject;
  difficulty_params: JsonObject;
}

export interface ConfigPayload {
  level_code: string;
  code: string;
  title?: string;
  name?: string;
  content_version?: number;
  template_code: string;
  content_pack?: JsonObject;
  difficulty_params?: JsonObject;
  theme_id: string;
  age_band?: AgeBand;
  layout_seed?: number;
  scoring?: { mode: "rounds" | "attempts" };
  rounds?: RoundPayload[];
  session?: { uuid: string; started_at?: string };
  flags?: {
    reduced_motion?: boolean;
    audio_enabled?: boolean;
    tap_fallback?: boolean;
  };
  assets?: Array<{
    ref: string;
    kind: string;
    url?: string;
    glyph?: string;
  }>;
}

export interface UsePlaySessionOptions {
  readonly canvasRef: Ref<HTMLCanvasElement | null>;
  readonly loggedIn: Ref<boolean>;
  /** Làm mới phiên khi `/complete` nhận 401; `true` nếu còn đăng nhập. */
  readonly refreshSession?: () => Promise<boolean>;
  readonly syncView: () => void;
  readonly onFallbackCue?: () => void;
  /** Lời dẫn sắp phát — xem `PlayAudioOptions.onNarrationStart`. */
  readonly onNarrationStart?: () => void;
  /**
   * Tính lại vùng bàn chơi cho session đang chạy (`BR-PSZ-13`): số vật khay
   * đổi theo vòng nên khay đổi cao. Trả `null` khi chưa có viewport.
   */
  readonly refreshStageZones?: () => StageZones | null;
  readonly onAfterRender?: (
    ctx: CanvasRenderingContext2D,
    rs: RenderSystem,
    now: number
  ) => void;
}

/** Seed dựng bàn cho lượt chơi (`BR-RNG-06`) — thiếu thì rơi về `0` cố định thay vì `Math.random()`. */
export function resolveLayoutSeed(payload: ConfigPayload): number {
  if (payload.layout_seed !== undefined) {
    return payload.layout_seed;
  }
  console.warn(
    `[play-session] payload thiếu layout_seed cho level ${payload.level_code} — dùng seed 0 (BR-RNG-06).`
  );
  return 0;
}

/** Gom tài nguyên (ảnh + âm câu dẫn mọi vòng) để preload trước Vòng 1 (`BR-OFF-02`). */
export function collectSessionAssets(
  payload: ConfigPayload
): Array<{ ref: string; kind: string; url?: string; glyph?: string }> {
  const result: Array<{
    ref: string;
    kind: string;
    url?: string;
    glyph?: string;
  }> = [];
  const seenUrls = new Set<string>();
  const pushUniqueAsset = (asset: {
    ref: string;
    kind: string;
    url?: string;
    glyph?: string;
  }): void => {
    if (asset.url) {
      if (seenUrls.has(asset.url)) {
        return;
      }
      seenUrls.add(asset.url);
    }
    result.push(asset);
  };
  for (const asset of payload.assets ?? []) {
    pushUniqueAsset(asset);
  }
  for (const round of payload.rounds ?? []) {
    if (round.instruction_audio_path) {
      pushUniqueAsset({
        ref: `round_audio_${round.round_index}`,
        kind: "audio",
        url: round.instruction_audio_path,
      });
    }
  }
  return result;
}

/** Nhịp ăn mừng giữa lúc thắng một vòng và lúc mở vòng kế. */
const ROUND_WON_ADVANCE_DELAY_MS = 900;
/** Chờ sau khi trả lời sai ở vòng cấm thử lại, để bé kịp thấy đáp án đúng. */
const RETRY_DISALLOWED_REVEAL_MS = 1500;

export function usePlaySession(options: UsePlaySessionOptions) {
  const { canvasRef, loggedIn, syncView, onFallbackCue } = options;

  let engine: GameEngine | null = null;
  let roundRunner: RoundRunner | null = null;
  const roundTimers = createTimerBag();
  let sessionStartGen = 0;
  let cachedPayload: ConfigPayload | null = null;
  /** Chặn gọi `/complete` đôi cho cùng `session.uuid` (BR-FBK-19). */
  const claimCompletion = createOnceGuard();

  const isLoading = ref(true);
  const displayTitle = ref("");
  const currentThemeId = ref("default");
  const ageBand = ref<AgeBand>("3-4");
  const totalRounds = ref(1);
  const currentRound = ref(0);
  const canSkipRound = ref(false);

  const isEchoStep = ref(false);
  const isIntroCardStep = ref(false);
  const introStepIndex = ref(0);

  const showVictoryModal = ref(false);
  const progressUnsaved = ref(false);
  const earnedCelebration = ref<CelebrationTier>("great");
  const earnedStars = ref<number | null>(null);
  const earnedSticker = ref<SessionCompleteSticker | null>(null);

  const {
    initTelemetrySession,
    setActiveRoundRunner,
    uploadTelemetry,
    finishSession,
    destroyTelemetrySession,
  } = usePlayTelemetry();
  const {
    setInstructionAudio,
    playInstructionNarration,
    stopNarrationAudio,
    yieldNarrationToVoice,
    pauseNarration,
    resumeNarration,
    speakErrorPrompt,
  } = usePlayAudio({
    getEngine: () => engine,
    onNarrationStart: () => options.onNarrationStart?.(),
    onFallbackCue:
      onFallbackCue ??
      (() => {
        /* noop */
      }),
  });

  function getEngine(): GameEngine | null {
    return engine;
  }

  function getRoundRunner(): RoundRunner | null {
    return roundRunner;
  }

  function getCachedPayload(): ConfigPayload | null {
    return cachedPayload;
  }

  function syncIntroStepState(): void {
    if (cachedPayload?.template_code === "GT-000" && engine?.activeSession) {
      const flags = readIntroStepFlags(
        engine.activeSession as IntroSessionView
      );
      introStepIndex.value = flags.stepIndex;
      isEchoStep.value = flags.isEchoStep;
      isIntroCardStep.value = flags.isIntroCardStep;
    } else if (isIntroCardStep.value) {
      isIntroCardStep.value = false;
      isEchoStep.value = false;
    }
  }

  let lastUploadedTelemetryCount = -1;

  async function uploadTelemetrySafely(sessionUuid: string): Promise<void> {
    if (!roundRunner) {
      return;
    }
    const events = roundRunner.getAllTelemetry();
    const currentCount = events.length;
    if (currentCount > 0 && currentCount === lastUploadedTelemetryCount) {
      return;
    }
    await uploadTelemetry(
      sessionUuid,
      roundRunner,
      loggedIn.value,
      cachedPayload?.session?.started_at,
      events
    );
    lastUploadedTelemetryCount = currentCount;
  }

  async function resolveCompletionOutcome(
    sessionUuid: string
  ): Promise<CompletionOutcome | null> {
    const runner = roundRunner;
    if (!runner) {
      return null;
    }
    try {
      await uploadTelemetrySafely(sessionUuid);
    } catch (err) {
      console.error(
        `[play-session] uploadTelemetry thất bại trước complete — session: ${sessionUuid}, error: ${err instanceof Error ? err.message : String(err)}`
      );
    }

    const result = await finishWithSessionRefresh(
      () => finishSession(sessionUuid, runner, loggedIn.value),
      options.refreshSession
    );
    if (result.ok) {
      return {
        celebration: result.data.celebration ?? "good",
        stars: typeof result.data.stars === "number" ? result.data.stars : null,
        sticker: result.data.sticker ?? null,
      };
    }
    return null;
  }

  async function completeSessionOnFinish(): Promise<void> {
    const sessionUuid = cachedPayload?.session?.uuid;
    // Một-lần mỗi session: engine có thể báo hết vòng nhiều lần (BR-FBK-19).
    if (sessionUuid && !claimCompletion(sessionUuid)) {
      return;
    }
    if (!(sessionUuid && roundRunner)) {
      earnedCelebration.value = "nice_try";
      earnedStars.value = null;
      earnedSticker.value = null;
      showVictoryModal.value = true;
      return;
    }
    // Modal hiện ngay; tier/sao/sticker cập nhật khi server trả lời (Task #313 B4, BR-FBK-18).
    await presentCompletion({
      fetchOutcome: () => resolveCompletionOutcome(sessionUuid),
      show: (outcome) => {
        earnedCelebration.value = outcome.celebration;
        earnedStars.value = outcome.stars;
        earnedSticker.value = outcome.sticker ?? null;
        showVictoryModal.value = true;
      },
      update: (outcome) => {
        earnedCelebration.value = outcome.celebration;
        earnedStars.value = outcome.stars;
        earnedSticker.value = outcome.sticker ?? null;
      },
      unsaved: () => {
        progressUnsaved.value = true;
      },
    });
  }

  function handleRoundWonInternal(): void {
    if (!roundRunner) {
      return;
    }
    // Vòng đã thắng: đóng cổng cử chỉ suốt nhịp ăn mừng — chạm lúc này Cấm
    // đọc tên vật hay lời mời đè lên chuyển vòng (`BR-EPL-04`). Vòng sau mở
    // lại khi câu dẫn đọc xong (`onNarrationSettled`).
    if (engine) {
      engine.acceptingInput = false;
      engine.audio.stopVoice();
    }
    options.onNarrationStart?.();
    engine?.resetScaffolding();
    const sessionUuid = cachedPayload?.session?.uuid;
    if (sessionUuid) {
      uploadTelemetrySafely(sessionUuid).catch((err) => {
        console.error(
          `[play-session] uploadTelemetry thất bại ở round won — session: ${sessionUuid}, error: ${err instanceof Error ? err.message : String(err)}`
        );
      });
    }

    // Đóng vòng vừa thắng sau nhịp ăn mừng — neo vào đúng vòng đó (Task #274
    // E2): bỏ qua, chơi lại hay rời trang trong lúc chờ thì hẹn giờ tự huỷ.
    scheduleWonRoundCompletion(
      roundTimers,
      getRoundRunner,
      ROUND_WON_ADVANCE_DELAY_MS
    );
  }

  function startRounds(
    payload: ConfigPayload,
    rounds: RoundPayload[],
    engineConfig: EngineConfig
  ): void {
    // Chơi lại dựng runner mới — hẹn giờ của lượt trước Cấm — NEVER chạy tiếp.
    roundTimers.clearAll();
    totalRounds.value = rounds.length;
    currentRound.value = 0;
    earnedStars.value = null;
    earnedSticker.value = null;

    if (!canvasRef.value) {
      return;
    }
    if (engine) {
      engine.destroy();
      engine = null;
    }
    engine = new GameEngine();

    roundRunner = createPlayRoundRunner({
      payload,
      rounds,
      engineConfig,
      layoutSeed: resolveLayoutSeed(payload),
      roundTimers,
      audioController: engine.audio,
      getEngine,
      getRunner: getRoundRunner,
      setInstructionAudio,
      playInstructionNarration,
      applyRoundZones,
      syncView,
      onRoundStartedState: (roundIndex) => {
        currentRound.value = roundIndex;
        canSkipRound.value = false;
      },
      onRoundCompletedState: () => {
        canSkipRound.value = false;
      },
      onUploadTelemetry: (sessionUuid, context) => {
        uploadTelemetrySafely(sessionUuid).catch((err) => {
          console.error(
            `[play-session] uploadTelemetry thất bại ở ${context} — session: ${sessionUuid}, error: ${err instanceof Error ? err.message : String(err)}`
          );
        });
      },
      onAllRoundsCompleted: () => {
        roundTimers.set(() => {
          completeSessionOnFinish().catch((err) => {
            console.error(
              `[play-session] completeSessionOnFinish gặp lỗi — session: ${cachedPayload?.session?.uuid}, error: ${err instanceof Error ? err.message : String(err)}`
            );
            earnedCelebration.value = "nice_try";
            earnedStars.value = null;
            showVictoryModal.value = true;
          });
        }, 500);
      },
    });
    setActiveRoundRunner(roundRunner);

    mountPlayEngine({
      engine,
      canvas: canvasRef.value,
      templateCode: payload.template_code,
      engineConfig,
      ageBand: ageBand.value,
      roundRunner,
      refreshStageZones: options.refreshStageZones,
      syncView,
      syncIntroStepState,
      onSkipAvailable: () => {
        canSkipRound.value = true;
      },
      onRoundWon: handleRoundWonInternal,
      onAnswerVerdict: handleAnswerVerdict,
      onAfterRender: options.onAfterRender,
    });
  }

  /**
   * Đầu mỗi vòng: session mới có thể có số vật khay khác vòng trước, nên vùng
   * tính lại và chỉ cấp lại cho runner khi khay hoặc sân khấu đổi
   * (`BR-PSZ-13`).
   */
  function applyRoundZones(): void {
    applyPlayRoundZones(roundRunner, engine, options.refreshStageZones);
  }

  function initSessionTelemetryIfPresent(
    payload: ConfigPayload,
    levelCode: string
  ): void {
    const sessionUuid = payload.session?.uuid;
    if (!sessionUuid) {
      return;
    }
    const startedAtStr = payload.session?.started_at;
    initTelemetrySession({
      session_uuid: sessionUuid,
      level_code: payload.code || payload.level_code || levelCode,
      content_version: payload.content_version ?? 1,
      is_guest: !loggedIn.value,
      started_at: startedAtStr ? new Date(startedAtStr).getTime() : Date.now(),
    });
  }

  async function fetchAndStartGame(levelCode: string): Promise<void> {
    const endpoint = loggedIn.value
      ? `/api/users/levels/${levelCode}/config`
      : `/api/guest/levels/${levelCode}/config`;

    progressUnsaved.value = false;
    const api = useApi();
    const payload = await api<ConfigPayload>(endpoint);
    cachedPayload = payload;
    displayTitle.value =
      payload.title || payload.name || `Bài học: ${levelCode}`;
    currentThemeId.value = payload.theme_id || "default";
    ageBand.value = payload.age_band || "3-4";

    const rounds = payload.rounds ?? [];
    if (rounds.length === 0) {
      throw new Error(
        "Cấu hình trò chơi thiếu danh sách câu hỏi. Bé thử lại sau nhé!"
      );
    }

    assertPlayRoundsValid(payload.template_code, rounds);

    initSessionTelemetryIfPresent(payload, levelCode);

    // BR-OFF-02: Tải trọn vẹn tài nguyên của toàn bộ các vòng + template session
    // trước khi tắt màn hình chờ và bắt đầu Vòng 1.
    const gen = ++sessionStartGen;
    const allAssets = collectSessionAssets(payload);
    await preloadPlaySessionBundle({
      templateCode: payload.template_code,
      contentPack: payload.content_pack,
      roundContentPacks: rounds.map((round) => round.content_pack),
      assets: allAssets,
    });

    if (gen !== sessionStartGen || !canvasRef.value) {
      return;
    }

    isLoading.value = false;
    await nextTick();
    if (gen !== sessionStartGen || !canvasRef.value) {
      return;
    }

    startRounds(
      payload,
      rounds,
      buildPlayEngineConfig(payload, levelCode, rounds[0])
    );
  }

  function handleSkipRound(): void {
    canSkipRound.value = false;
    if (!roundRunner) {
      return;
    }
    // Vòng đã thắng đang chờ nhịp ăn mừng thì không bỏ qua — hẹn giờ ở
    // `handleRoundWonInternal` sẽ đóng nó như một vòng hoàn thành.
    if (skipCurrentRoundIfUnwon(roundRunner, "scaffold_exhausted")) {
      engine?.audio.playTapSound();
      engine?.resetScaffolding();
    }
  }

  /**
   * Trả lời sai ở vòng cấm thử lại thì đóng vòng ngay, giữ nguyên thành quả đã
   * đúng (`GT-003.md` §5, nhánh 2). Vòng đã thắng đang chờ nhịp ăn mừng thì
   * `skipCurrentRoundIfUnwon` tự bỏ qua.
   */
  function handleRetryDisallowed(): void {
    if (!roundRunner?.isRetryDisallowed()) {
      return;
    }
    // Hiện đáp án đúng rồi mới bỏ qua, không đóng vòng cùng nhịp với tiếng sai
    // (Task #313 B10). Cổng cử chỉ đóng tới khi vòng sau mở.
    scheduleRetryDisallowedSkip({
      timers: roundTimers,
      getRunner: getRoundRunner,
      delayMs: RETRY_DISALLOWED_REVEAL_MS,
      onReveal: () => {
        if (engine) {
          engine.acceptingInput = false;
          engine.revealAnswer();
        }
      },
      onSkipped: () => engine?.resetScaffolding(),
    });
  }

  function handleAnswerVerdict(isCorrect: boolean): void {
    roundRunner?.recordAnswerVerdict(isCorrect);
  }

  function setPaused(isPaused: boolean, reason?: string): void {
    if (!engine) {
      return;
    }
    // Pause dừng cả lời dẫn, hẹn giờ vòng và đồng hồ vòng của runner
    // (BR-HPL-07, Task #313 B5), không chỉ nét vẽ.
    if (isPaused) {
      engine.pause(reason);
      roundRunner?.pause();
      roundTimers.pause();
      if (reason === "victory_modal") {
        stopNarrationAudio();
      } else {
        pauseNarration();
      }
    } else {
      engine.resume();
      roundRunner?.resume();
      roundTimers.resume();
      resumeNarration();
    }
  }

  function cleanupSession(): void {
    sessionStartGen++;
    lastUploadedTelemetryCount = -1;
    roundTimers.clearAll();
    stopNarrationAudio();
    setActiveRoundRunner(null);
    destroyTelemetrySession();
    if (roundRunner) {
      roundRunner.destroy();
      roundRunner = null;
    }
    if (engine) {
      engine.audio.stopAll();
      engine.destroy();
      engine = null;
    }
  }

  return {
    isLoading,
    displayTitle,
    currentThemeId,
    ageBand,
    totalRounds,
    currentRound,
    canSkipRound,
    isEchoStep,
    isIntroCardStep,
    introStepIndex,
    showVictoryModal,
    progressUnsaved,
    earnedCelebration,
    earnedStars,
    earnedSticker,
    getEngine,
    getRoundRunner,
    getCachedPayload,
    fetchAndStartGame,
    handleSkipRound,
    handleRetryDisallowed,
    handleAnswerVerdict,
    handleRoundWonInternal,
    completeSessionOnFinish,
    setPaused,
    cleanupSession,
    stopNarrationAudio,
    yieldNarrationToVoice,
    speakErrorPrompt,
  };
}
