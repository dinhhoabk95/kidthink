import {
  type AudioController,
  createGameSessionSync,
  ENGINE_EVENT_WILDCARD,
  type EngineConfig,
  type GameEngine,
  type NarrationTrigger,
  type RenderSystem,
  type RoundConfig,
  RoundRunner,
  type StageZones,
  type TeacherVoiceText,
} from "@mindkid/game-engine";
import type { AgeBand } from "@mindkid/shared/client";
import { playOpeningAudioThenSettle } from "~/composables/play/opening-audio";
import {
  handleIntroRoundNarration,
  openingAudioSource,
} from "~/composables/play/play-intro-narration";
import {
  scheduleRoundOpenNarration,
  type TimerBag,
} from "~/composables/play/play-round-token";
import { syncPlayRunnerStageZones } from "~/composables/play/play-session-stage";
import type {
  ConfigPayload,
  RoundPayload,
} from "~/composables/play/use-play-session";

export interface CreatePlayRoundRunnerOptions {
  readonly payload: ConfigPayload;
  readonly rounds: RoundPayload[];
  readonly engineConfig: EngineConfig;
  readonly layoutSeed: number;
  readonly roundTimers: TimerBag;
  readonly audioController?: AudioController;
  readonly getEngine: () => GameEngine | null;
  readonly getRunner: () => RoundRunner | null;
  readonly setInstructionAudio: (path?: string | null) => void;
  readonly playInstructionNarration: (
    text: TeacherVoiceText | undefined,
    onSettled?: () => void
  ) => void;
  readonly applyRoundZones: () => void;
  readonly syncView: () => void;
  readonly onRoundStartedState: (roundIndex: number) => void;
  readonly onRoundCompletedState: () => void;
  readonly onUploadTelemetry: (sessionUuid: string, context: string) => void;
  readonly onAllRoundsCompleted: () => void;
}

export function createPlayRoundRunner(
  opts: CreatePlayRoundRunnerOptions
): RoundRunner {
  const roundConfigs: RoundConfig[] = opts.rounds.map((r) => ({
    round_index: r.round_index,
    instruction: r.instruction,
    instruction_audio_path: r.instruction_audio_path,
    narration_template: r.narration_template,
    content_pack: r.content_pack,
    difficulty_params: r.difficulty_params,
  }));

  return new RoundRunner({
    rounds: roundConfigs,
    ageBand: opts.engineConfig.age_band,
    layoutSeed: opts.layoutSeed,
    audioController: opts.audioController,
    gateOnPromptSettle: true,
    sessionFactory: (contentPack, difficultyParams, roundSeed) =>
      createGameSessionSync(opts.payload.template_code, {
        ...opts.engineConfig,
        content_pack: contentPack,
        difficulty_params: difficultyParams,
        layout_seed: roundSeed,
      }),
    onPlayNarration: (roundConfig, trigger) =>
      playRoundNarration(opts, roundConfig, trigger),
    onRoundStarted: (roundIndex, roundConfig) =>
      handleRoundStarted(opts, roundIndex, roundConfig),
    onRoundCompleted: () => {
      opts.getEngine()?.resetScaffolding();
      opts.onRoundCompletedState();
      opts.syncView();
      const sessionUuid = opts.payload.session?.uuid;
      const runner = opts.getRunner();
      if (sessionUuid && runner && !runner.getState().isFinished) {
        opts.onUploadTelemetry(sessionUuid, "round completed");
      }
    },
    onAllRoundsCompleted: () => {
      const engine = opts.getEngine();
      if (engine) {
        engine.acceptingInput = false;
      }
      engine?.audio.playLevelCelebrateSound();
      opts.onAllRoundsCompleted();
    },
  });
}

function playRoundNarration(
  opts: CreatePlayRoundRunnerOptions,
  roundConfig: RoundConfig,
  trigger: NarrationTrigger
): void {
  opts.setInstructionAudio(roundConfig.instruction_audio_path);
  const runner = opts.getRunner();
  const engine = opts.getEngine();

  if (opts.payload.template_code === "GT-000") {
    handleIntroRoundNarration({
      trigger,
      currentSession: runner?.getCurrentSession() ?? engine?.activeSession,
      notePromptSettled: () => {
        runner?.notePromptSettled();
      },
      fallbackSpeak: (text) => {
        opts.playInstructionNarration(text);
      },
    });
    return;
  }

  const spokenPrompt = (
    text: string | undefined,
    when: NarrationTrigger
  ): TeacherVoiceText | undefined =>
    text ? (runner?.spokenPromptFor(text, when) ?? text) : text;
  const prompt =
    (roundConfig.content_pack as { prompt?: string })?.prompt ||
    roundConfig.instruction ||
    opts.payload.title;

  if (trigger === "replay") {
    opts.playInstructionNarration(spokenPrompt(prompt, trigger));
    return;
  }

  scheduleRoundOpenNarration({
    timers: opts.roundTimers,
    getRunner: opts.getRunner,
    delayMs: 600,
    play: (settle) =>
      opts.playInstructionNarration(spokenPrompt(prompt, trigger), () =>
        playOpeningAudioThenSettle(
          openingAudioSource(runner?.getCurrentSession()),
          (text, onEnd, onError) => {
            const activeEngine = opts.getEngine();
            return activeEngine
              ? activeEngine.audio.speakPrompt(text, onEnd, onError)
              : onEnd();
          },
          settle
        )
      ),
    onSettled: () => {
      const activeEngine = opts.getEngine();
      if (activeEngine) {
        activeEngine.acceptingInput = true;
      }
      opts.getRunner()?.notePromptSettled();
    },
  });
}

function handleRoundStarted(
  opts: CreatePlayRoundRunnerOptions,
  roundIndex: number,
  roundConfig: RoundConfig
): void {
  opts.onRoundStartedState(roundIndex);
  const engine = opts.getEngine();
  if (engine) {
    engine.roundIndex = roundIndex;
    engine.setRoundHintAfterMs(
      roundConfig.difficulty_params as EngineConfig["difficulty_params"]
    );
    engine.resetScaffolding();
    engine.acceptingInput = opts.payload.template_code === "GT-000";
  }
  const session = opts.getRunner()?.getCurrentSession();
  if (session && engine) {
    engine.activeSession = session;
    if (roundIndex === 0) {
      engine.audio.playStartSound();
    }
  }
  opts.applyRoundZones();
  opts.syncView();
}

export interface MountPlayEngineOptions {
  readonly engine: GameEngine;
  readonly canvas: HTMLCanvasElement;
  readonly templateCode: string;
  readonly engineConfig: EngineConfig;
  readonly ageBand: AgeBand;
  readonly roundRunner: RoundRunner;
  readonly refreshStageZones?: () => StageZones | null;
  readonly syncView: () => void;
  readonly syncIntroStepState: () => void;
  readonly onSkipAvailable: () => void;
  readonly onRoundWon: () => void;
  readonly onAnswerVerdict: (isCorrect: boolean) => void;
  readonly onAfterRender?: (
    ctx: CanvasRenderingContext2D,
    rs: RenderSystem,
    now: number
  ) => void;
}

export function mountPlayEngine(opts: MountPlayEngineOptions): GameEngine {
  const { engine } = opts;
  engine.onSkipAvailable = opts.onSkipAvailable;
  engine.on(ENGINE_EVENT_WILDCARD, (event) => {
    opts.roundRunner.recordExternalEvent(event);
  });
  engine.onSessionWon = opts.onRoundWon;
  engine.onViewChanged = opts.syncView;
  engine.onUpdateVerdict = opts.onAnswerVerdict;
  engine.onAfterRender = (ctx, rs, now) => {
    opts.syncIntroStepState();
    opts.onAfterRender?.(ctx, rs, now);
  };

  engine.load(opts.engineConfig, (cfg: EngineConfig) => {
    opts.roundRunner.startFirstRound();
    return (
      opts.roundRunner.getCurrentSession() ??
      createGameSessionSync(opts.templateCode, cfg)
    );
  });
  engine.start(opts.canvas);
  syncPlayRunnerStageZones(
    opts.roundRunner,
    engine,
    opts.ageBand,
    opts.refreshStageZones
  );
  opts.syncView();
  return engine;
}
