/**
 * RoundRunner của game-engine — adapter mỏng trên `RoundRunner` của
 * `@mindkid/kernel`.
 *
 * Logic điều phối vòng (telemetry, pause/resume, answer verdict, dedupe vòng
 * đời) sống ở kernel và chạy headless với đồng hồ inject. Lớp này chỉ thêm phần
 * dính engine cũ: `AudioController` mặc định, chuỗi dự phòng câu dẫn
 * (mp3 → TTS → cue), và `prepareRound`/`resolveSlots` của `TemplateGameSession`.
 *
 * Wraps TemplateGameSession (does NOT modify GameSession interface — BR-RSP-03).
 * Zero network requests during play (BR-ENG-03).
 */

import {
  type Clock,
  RoundRunner as KernelRoundRunner,
  type RoundRunnerOptions as KernelRoundRunnerOptions,
  type SessionFactory as KernelSessionFactory,
  type NarrationTrigger,
  type RoundConfig,
} from "@mindkid/kernel";
import { systemClock } from "./clock.js";
import type { AgeBand } from "./contracts/types";
import {
  BaseGameSession,
  type GameSession,
  TemplateGameSession,
} from "./game-session";
import type { LogicSpace } from "./layout/constants.js";
import type { ZoneRect } from "./layout/stage-zones.js";
import {
  SandboxGameSession,
  type SandboxGameSessionOptions,
} from "./sandbox-game-session.js";
import { AudioController } from "./systems/audio-controller";
import type { TeacherVoiceText } from "./systems/teacher-voice";

export type {
  NarrationTrigger,
  RoundConfig,
  RoundRunnerState,
} from "@mindkid/kernel";

export type SessionFactory = KernelSessionFactory<GameSession>;

export interface RoundRunnerOptions
  extends Omit<
    KernelRoundRunnerOptions<GameSession>,
    "clock" | "sessionId" | "sandbox"
  > {
  /**
   * Free-play (`sandbox-free-play`): bật thì `sessionFactory` bị bỏ qua, mỗi
   * vòng là một `SandboxGameSession`, telemetry chỉ còn `sandbox_*` ẩn danh.
   * Shell bật bằng `isSandboxTemplate(template_code)`; thiếu = hành vi legacy.
   */
  sandbox?: Omit<SandboxGameSessionOptions, "clock">;
  /** Mặc định `systemClock` — test truyền đồng hồ giả để phát lại tất định. */
  clock?: Clock;
  /**
   * Legacy: không truyền thì sự kiện giữ hình dạng cũ (không `session_id`/`seq`/
   * `player_id`) để bề mặt chơi và `/events` không đổi (parity, engine-kernel 2.4).
   */
  sessionId?: string;
  audioController?: AudioController;
  ageBand?: AgeBand;
  logicSpace?: LogicSpace;
  stageRect?: ZoneRect;
  trayRect?: ZoneRect;
  cssPerLogic?: number;
}

export interface SharedAudioSession {
  setSharedAudio(audio: AudioController): void;
}

function hasSharedAudioSession(
  session: GameSession
): session is GameSession & SharedAudioSession {
  return (
    typeof (session as GameSession & Partial<SharedAudioSession>)
      .setSharedAudio === "function"
  );
}

/**
 * Giữ lại `withStoryLine` cho tương thích export cũ; `BR-FBK-16` tắt tự động
 * phát khung chuyện trước câu dẫn.
 */
export function withStoryLine(
  _story: string | null | undefined,
  prompt: string
): TeacherVoiceText {
  return prompt;
}

export class RoundRunner extends KernelRoundRunner<GameSession> {
  private readonly ageBand: AgeBand;
  private readonly audioController: AudioController;
  private readonly ownsAudioController: boolean;
  /** Tăng mỗi lần mở vòng — callback câu dẫn của vòng cũ tự bỏ qua. */
  private narrationToken = 0;
  private logicSpace?: LogicSpace;
  private stageRect?: ZoneRect;
  private trayRect?: ZoneRect;
  private cssPerLogic?: number;

  constructor(options: RoundRunnerOptions) {
    const clock = options.clock ?? systemClock;
    const sandbox = options.sandbox;
    let sharedSandbox: SandboxGameSession | null = null;
    const rounds =
      sandbox !== undefined && options.rounds.length > 1
        ? options.rounds.slice(0, 1)
        : options.rounds;
    super({
      ...options,
      rounds,
      clock,
      sessionId: options.sessionId ?? null,
      sandbox: sandbox !== undefined,
      sessionFactory: sandbox
        ? () => {
            sharedSandbox ??= new SandboxGameSession({ ...sandbox, clock });
            return sharedSandbox;
          }
        : options.sessionFactory,
    });
    this.ownsAudioController = !options.audioController;
    this.audioController = options.audioController ?? new AudioController();
    this.ageBand = options.ageBand ?? "4-5";
    this.logicSpace = options.logicSpace;
    this.stageRect = options.stageRect;
    this.trayRect = options.trayRect;
    this.cssPerLogic = options.cssPerLogic;
  }

  /**
   * Lời đọc của một lượt phát câu dẫn (`BR-FBK-16` — chỉ phát trực tiếp câu
   * dẫn ngắn gọn, không ghép khung chuyện).
   */
  spokenPromptFor(
    prompt: string,
    _trigger: NarrationTrigger
  ): TeacherVoiceText {
    return prompt;
  }

  /** Đổi không gian logic (và vùng shell cấp) cho session đang chạy và mọi vòng sau. */
  setLogicSpace(
    space: LogicSpace,
    stage?: ZoneRect,
    tray?: ZoneRect,
    cssPerLogic?: number
  ): void {
    this.logicSpace = space;
    if (cssPerLogic !== undefined) {
      this.cssPerLogic = cssPerLogic;
    }
    if (stage) {
      this.stageRect = stage;
    }
    if (tray) {
      this.trayRect = tray;
    }
    // `setLogicSpace`/`resolveSlots` là API của `TemplateGameSession`; hỏi kiểu
    // bằng `typeof x === "function"` chỉ che mất việc session sai kiểu.
    if (this.currentSession instanceof TemplateGameSession) {
      this.currentSession.setLogicSpace(space);
      this.currentSession.resolveSlots(
        this.ageBand,
        space,
        this.stageRect,
        this.trayRect,
        this.cssPerLogic
      );
    }
  }

  /** Đổi vùng sân khấu cho session đang chạy và mọi vòng sau (Task #277 S3). */
  setStageRect(stage: ZoneRect): void {
    this.stageRect = stage;
    if (this.currentSession instanceof TemplateGameSession) {
      this.currentSession.stageRect = stage;
      this.currentSession.resolveSlots(
        this.ageBand,
        this.logicSpace,
        stage,
        this.trayRect,
        this.cssPerLogic
      );
    }
  }

  getStageRect(): ZoneRect | undefined {
    return this.stageRect;
  }

  getTrayRect(): ZoneRect | undefined {
    return this.trayRect;
  }

  getLogicSpace(): LogicSpace | undefined {
    return this.logicSpace;
  }

  /** Clean up. Must be called when the level is done or abandoned. */
  override destroy(): void {
    this.audioController.stopAll();
    if (this.ownsAudioController) {
      this.audioController.dispose();
    }
    super.destroy();
  }

  /** Lấy AudioController dùng trong lượt chơi. */
  getAudioController(): AudioController {
    return this.audioController;
  }

  /**
   * Phát lại câu dẫn vòng hiện tại khi trẻ bấm nút "Nghe lại" (BR-PNR-07).
   * Bấm nghe lại BẮT BUỘC không phạt, không tính là sai, không trừ điểm (BR-PNR-08).
   */
  replayCurrentRoundNarration(): void {
    const config = this.getCurrentRoundConfig();
    if (config) {
      this.playRoundNarration(config, "replay");
    }
  }

  protected override afterRoundCompleted(): void {
    this.audioController.playFolkChime?.();
  }

  /** prepareRound = setupEntities + computeSlots + computeRoundDerived. */
  protected override prepareSession(session: GameSession): void {
    // Đồng hồ của runner đi vào session legacy: mốc `game_started` của
    // `setupEntities` cũng theo đồng hồ inject (phát lại tất định).
    if (session instanceof BaseGameSession) {
      session.setTimeSource(this.clock);
    }
    if (hasSharedAudioSession(session)) {
      session.setSharedAudio(this.audioController);
    }
    if (session instanceof TemplateGameSession) {
      session.prepareRound(
        this.ageBand,
        this.logicSpace,
        this.stageRect,
        this.trayRect,
        this.cssPerLogic
      );
    } else {
      session.setupEntities();
    }
  }

  /**
   * Phát câu dẫn của vòng (BR-PNR-04, BR-PNR-06).
   *
   * Khi bề mặt chơi đã nhận việc phát qua `onPlayNarration`, đây là lời gọi
   * duy nhất và `RoundRunner` không tự phát — một vòng chỉ có một nguồn giọng
   * (BR-PNR-03).
   *
   * Đường phát nội bộ đi hết ba bậc của mục 7.2 và Cấm — NEVER dừng ở im lặng:
   *   bậc 1 `instruction_audio_path` → bậc 2 TTS tiếng Việt từ `instruction`
   *   hoặc `narration_template` → bậc 3 tín hiệu thị giác.
   */
  protected override playRoundNarration(
    config: RoundConfig,
    trigger: NarrationTrigger
  ): void {
    if (this.onPlayNarration) {
      this.onPlayNarration(config, trigger);
      return;
    }

    // Nghe lại cắt câu dẫn mở vòng đang phát nên settle lượt mở vòng ngay.
    if (trigger === "replay") {
      this.notePromptSettled();
    }
    if (trigger === "round_open") {
      this.narrationToken++;
    }
    const token = this.narrationToken;
    const settleIfRoundOpen = () => {
      if (trigger === "round_open" && token === this.narrationToken) {
        this.notePromptSettled();
      }
    };

    const audioPath = config.instruction_audio_path;
    const rawText = config.instruction || config.narration_template;
    const text = rawText ? this.spokenPromptFor(rawText, trigger) : rawText;

    const speakOrCue = () => {
      if (text) {
        this.audioController.speakPrompt(text, settleIfRoundOpen, () => {
          this.onNarrationFallbackCue?.();
          settleIfRoundOpen();
        });
        return;
      }
      this.onNarrationFallbackCue?.();
      settleIfRoundOpen();
    };

    if (audioPath) {
      // Cờ `mp3Failed` tránh settle sớm trước khi nhánh rơi xuống TTS đọc xong.
      let mp3Failed = false;
      this.audioController.playPromptAudio(
        audioPath,
        () => {
          if (!mp3Failed) {
            settleIfRoundOpen();
          }
        },
        () => {
          mp3Failed = true;
          speakOrCue();
        }
      );
      return;
    }
    speakOrCue();
  }
}
