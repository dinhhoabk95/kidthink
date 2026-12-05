import {
  type Clock,
  type InputEvent,
  type InputFallbackSuggestion,
  type InputGate,
  isSandboxEvent,
  type SandboxUsageReport,
  type TurnManager,
} from "@mindkid/kernel";
import { systemClock } from "./clock.js";
import { resolveContentPack } from "./content-pack.js";
import type { AgeBand } from "./contracts/types.js";
import {
  buildScaffoldEscalationEvents,
  computeEngineSlots,
  computeViewKey,
  createEngineSession,
  EMPTY_GHOST_SEQUENCE,
  EMPTY_GHOST_SOURCES,
  EMPTY_HINT_REGION_IDS,
  EngineFpsMonitor,
  extractHintAfterMs,
  type GhostHandStep,
  hasDegradationSlot,
  holdsClockWhileInputClosed,
  renderScaffoldingOverlay,
  resolveEffectiveReducedMotion,
  resolveHintTargetState,
} from "./core-helpers.js";
import {
  type GameSession,
  type TelemetryEvent,
  TemplateGameSession,
} from "./game-session.js";
import { validateContentPack } from "./generated/template-registry.js";
import {
  createInputGate,
  dispatchInputEvent,
  type InputDispatchOutcome,
  inputVerbsOfPlayVerbs,
} from "./input/semantic.js";
import { type EngineView, InteractionManager } from "./interaction.js";
import type { Slot } from "./layout/types.js";
import { clearRenderCache } from "./render/index.js";
import { SandboxGameSession } from "./sandbox-game-session.js";
import { AudioController } from "./systems/audio-controller.js";
import { DegradationManager } from "./systems/degradation.js";
import { RenderSystem } from "./systems/render-system.js";
import {
  type ScaffoldingLevel,
  ScaffoldingSystem,
} from "./systems/scaffolding.js";

export type GameActionValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | object;

export interface EngineConfig {
  level_code: string;
  content_version: number;
  template_code: string;
  content_pack: Record<string, GameActionValue> | null | undefined;
  difficulty_params: Record<string, GameActionValue> | null | undefined;
  theme_id: string;
  age_band: AgeBand;
  reduced_motion: boolean;
  audio_enabled: boolean;
  layout_seed?: number;
  /**
   * Chỉ dùng khi template bật cờ `sandbox`: giới hạn thời lượng phụ huynh đặt
   * (ms); thiếu = không giới hạn (`sandbox-free-play`).
   */
  sandbox_max_duration_ms?: number;
  /** Chỉ dùng khi template bật cờ `sandbox`: gợi ý ý tưởng nhẹ, bỏ qua được. */
  sandbox_ideas?: readonly string[];
  /** Phiên sandbox dùng chung (vd. từ `RoundRunner`) để tránh dựng 2 phiên/2 đồng hồ. */
  sandbox_session?: SandboxGameSession;
}

export type EventCallback = (event: TelemetryEvent) => void;

/** Khoá listener nhận MỌI event của engine — dùng để nối telemetry ra ngoài. */
export const ENGINE_EVENT_WILDCARD = "*";

/** Trần một bước khung hình (ms) — xem `renderFrame`. */
const MAX_FRAME_DELTA_MS = 100;

/** Chu kỳ phát mẫu FPS về telemetry (ms) — `event-catalog.md` §7.3, `BR-PRF-03`. */
export const FPS_SAMPLE_INTERVAL_MS = 30_000;

export class GameEngine {
  /**
   * Đồng hồ inject (mặc định đồng hồ hệ thống). Test/replay gán đồng hồ giả.
   * `nowMs` = mốc tường cho telemetry; `monotonicMs` = mốc đơn điệu cho khung hình.
   */
  clock: Clock = systemClock;
  config?: EngineConfig;
  activeSession?: GameSession;
  slots: Slot[] = [];
  readonly renderSystem = new RenderSystem();
  readonly interaction = new InteractionManager();
  readonly audio = new AudioController();
  scaffolding?: ScaffoldingSystem;
  focusIndex: number | null = null;
  /**
   * Bàn tay ma đang được vẽ ở L2/L3: slot nguồn → đích (hoặc chỉ chạm). `null`
   * khi không có gì để vẽ; `demo_shown` chỉ phát khi khác `null` (Task #313).
   */
  demoGhostHand: {
    readonly from: { readonly x: number; readonly y: number };
    readonly to: { readonly x: number; readonly y: number } | null;
  } | null = null;
  /**
   * Chuỗi bàn tay ma nhiều bước ở `L3` (`getHintDemoSequence`): diễn tuần tự,
   * mỗi bước một chu kỳ. Rỗng = chỉ vẽ `demoGhostHand` như mọi engine khác.
   * Phần tử đầu luôn trùng `demoGhostHand`.
   */
  demoGhostSequence: readonly GhostHandStep[] = EMPTY_GHOST_SEQUENCE;
  /**
   * Slot nguồn của từng bước trong `demoGhostSequence` (cùng độ dài): vòng sáng
   * đi theo nguồn của bước đang diễn, không đứng yên ở bước 1 (`BR-SCF-09`).
   */
  private demoGhostSources: readonly number[] = EMPTY_GHOST_SOURCES;
  /** Gợi ý đang trỏ vào nút hành động ở `zones.action`; shell nháy nút (`BR-PSZ-05`). */
  actionHinted = false;
  /** Session đang hiện gợi ý bậc ≥1 — về `L0` thì phải báo `onHintCleared`. */
  private sessionHintShown = false;
  /** Danh sách id vùng chú ý đang được tô sáng ở `L1`/`L2` (Task #301 S2). */
  hintRegionIds: readonly string[] = EMPTY_HINT_REGION_IDS;
  skipSuggested = false;
  /**
   * Cổng chờ câu dẫn đọc xong (`BR-PNR-11`, Task #273).
   *
   * Mặc định `true` — mọi nơi gọi engine chưa gắn cổng câu dẫn (preview, test,
   * harness) không đổi hành vi. Bề mặt chơi thật hạ xuống `false` khi mở
   * vòng, trước khi phát câu dẫn, rồi nâng lại khi câu dẫn phát xong (hoặc
   * quá hạn dự phòng — Cấm — NEVER treo vô hạn, `BR-PNR-09`). `false` chặn
   * hai thứ: `dispatchGesture` (bề mặt chơi tự kiểm cờ này trước khi gọi
   * `session.dispatch`) và đồng hồ trợ giúp — xem `advanceFrame`.
   */
  acceptingInput = true;
  /**
   * Vòng đang chơi — bề mặt chơi gán khi RoundRunner mở vòng mới.
   * Event telemetry của engine cần `round_index` thật; đọc từ session bằng cách
   * đoán kiểu luôn cho 0 vì session Cấm — NEVER mang chỉ số vòng.
   */
  roundIndex = 0;

  /** Gọi khi scaffolding đã cạn và nút "bỏ qua" nên hiện. Không phải telemetry. */
  onSkipAvailable?: () => void;

  /**
   * Gọi đúng một lần khi vòng thắng ở nhịp `update()` thay vì ở cử chỉ — session
   * thời gian thực như GT-026 chỉ chốt lượt cuối khi khoảng nghỉ hết. Thắng do
   * cử chỉ vẫn đi đường `onRoundWon` của bề mặt chơi, không qua hook này.
   */
  onSessionWon?: () => void;

  /**
   * Gọi khi tập thực thể của `getView()` đổi ở nhịp `advanceFrame` (kích thích
   * GT-026 hiện/ẩn giữa hai cử chỉ). Bề mặt chơi dựng lại danh sách nút ẩn cho
   * trình đọc màn hình từ hook này; không gọi mỗi khung khi không đổi.
   */
  onViewChanged?: () => void;

  /**
   * Gọi khi `session.update()` trả verdict (khác `none`) mà không có cử chỉ nào
   * của trẻ — lượt hết giờ không chạm của GT-026 (`BR-E026-06`). Bề mặt chơi
   * nối vào `RoundRunner.recordAnswerVerdict` để telemetry có `answer_*`.
   */
  onUpdateVerdict?: (isCorrect: boolean) => void;

  /**
   * Gọi đúng một lần khi phiên sandbox hết giới hạn thời lượng phụ huynh đặt.
   * Phiên đã chốt (`sandbox_end` đã phát); việc đóng màn là của lớp nhúng.
   */
  onSandboxTimeLimit?: () => void;

  private lastViewKey = "";
  private lastEmittedView: EngineView | null = null;
  private sandboxTimeLimitNotified = false;
  private ownsActiveSession = true;

  onAfterRender?: (
    ctx: CanvasRenderingContext2D,
    rs: RenderSystem,
    nowMs: number
  ) => void;

  private isRunning = false;
  private isPaused = false;
  /** Lúc pause hiện tại (ms epoch) — để `game_resumed` báo `paused_ms` (BR-HPL-07). */
  private pausedAtMs = 0;
  private rafId?: number;
  private lastFrameTimeMs = 0;

  /**
   * Bỏ bớt hiệu ứng khi máy yếu (`BR-PRF-03`). Trước đây `DegradationManager`
   * chỉ có test của chính nó gọi, nên nhánh `degradation?.particles_enabled`
   * trong 36 session là mã chết: không ai gán trường đó bao giờ.
   */
  private readonly degradationManager = new DegradationManager();

  private readonly fpsMonitor = new EngineFpsMonitor();
  /** Set by `start(canvas)`. Absent in headless runs — the loop then skips drawing. */
  private ctx?: CanvasRenderingContext2D;

  private readonly eventListeners: Map<string, Set<EventCallback>> = new Map();
  private readonly networkRequestCountDuringPlay = 0; // Must remain 0 during play (BR-ENG-03)

  load(
    rawConfig: EngineConfig,
    sessionFactory: (config: EngineConfig) => GameSession
  ): void {
    const validation = validateContentPack(
      rawConfig.template_code,
      rawConfig.content_pack
    );
    if (!validation.success) {
      const detailsStr = validation.error?.details
        ? JSON.stringify(validation.error.details)
        : "";
      throw new Error(
        `CONTENT_PACK_INVALID: ${validation.error?.message || "Invalid content pack"}${detailsStr ? ` — ${detailsStr}` : ""}`
      );
    }

    // Dùng nội dung đã qua hợp đồng (kèm default Zod). Zod xoá khoá hợp đồng
    // không khai (đo 2026-09-01: `options[].label` ở 285 level và `scaffolding`
    // ở 12 level đang được vẽ thật), nên `resolveContentPack` hợp nhất bản đã
    // parse với khoá gốc thay vì thay hẳn bằng `validation.data`.
    const config: EngineConfig = {
      ...rawConfig,
      content_pack: resolveContentPack(
        rawConfig.template_code,
        rawConfig.content_pack
      ),
    };
    this.slots = computeEngineSlots(config);

    this.config = config;
    this.renderSystem.themeId = config.theme_id;
    this.renderSystem.bumpPaintGeneration();
    this.renderSystem.reducedMotion = resolveEffectiveReducedMotion(
      config.reduced_motion
    );
    this.audio.setEnabled(config.audio_enabled);
    this.scaffolding = new ScaffoldingSystem(
      config.age_band,
      extractHintAfterMs(config.difficulty_params)
    );
    this.focusIndex = null;
    this.demoGhostHand = null;
    this.demoGhostSequence = EMPTY_GHOST_SEQUENCE;
    this.demoGhostSources = EMPTY_GHOST_SOURCES;
    this.actionHinted = false;
    this.sessionHintShown = false;
    this.hintRegionIds = EMPTY_HINT_REGION_IDS;
    this.lastViewKey = "";
    this.lastEmittedView = null;
    this.skipSuggested = false;
    this.fpsMonitor.reset();

    if (
      this.activeSession &&
      this.ownsActiveSession &&
      this.activeSession !== config.sandbox_session
    ) {
      this.activeSession.destroy();
    }

    this.sandboxTimeLimitNotified = false;
    const created = createEngineSession({
      config,
      clock: this.clock,
      sessionFactory,
      sandboxSession: config.sandbox_session,
      sandboxMaxDurationMs: config.sandbox_max_duration_ms,
      sandboxIdeas: config.sandbox_ideas,
    });
    this.ownsActiveSession = created.ownsSession;
    this.activeSession = created.session;
  }

  /**
   * Begin the game loop. Pass the canvas the session should draw on; without it
   * the engine still ticks and emits telemetry but never draws (headless tests).
   */
  start(canvas?: HTMLCanvasElement): void {
    if (!this.activeSession) {
      throw new Error("No active session loaded in engine");
    }
    // Gọi lần hai sẽ mở vòng rAF thứ hai: game chạy gấp đôi mà `cancelFrame`
    // chỉ huỷ được một vòng.
    if (this.isRunning) {
      return;
    }
    if (canvas) {
      const vp = this.renderSystem.setupCanvas(canvas);
      this.ctx = canvas.getContext("2d") ?? undefined;
      if (this.activeSession instanceof TemplateGameSession) {
        this.activeSession.logicSpace =
          vp.logicSpace ?? this.renderSystem.logicSpace;
        if (this.config) {
          this.activeSession.resolveSlots(this.config.age_band);
        }
      }
    }
    this.isRunning = true;
    this.isPaused = false;
    this.lastFrameTimeMs = this.clock.monotonicMs();
    this.emitEvent({
      event_name: "game_started",
      timestamp_ms: this.clock.nowMs(),
    });

    this.loop();
  }

  /**
   * Đặt lại trạng thái trợ giúp và xoá ngay đích gợi ý trên engine về L0
   * (khi trẻ trả lời đúng, qua vòng, hoặc mở vòng mới).
   */
  /**
   * Hiện ngay đáp án đúng (hint mức 3) mà không đổi đồng hồ trợ giúp — dùng khi
   * vòng cấm thử lại sắp đóng, để trẻ thấy đáp án (Task #313 B10).
   */
  revealAnswer(): void {
    this.applyHintTargetForLevel(3);
  }

  /** Đặt `hint_after_ms` của vòng sắp chơi (Task #313 B8). */
  setRoundHintAfterMs(
    difficultyParams: EngineConfig["difficulty_params"]
  ): void {
    this.scaffolding?.configureHintAfter(extractHintAfterMs(difficultyParams));
  }

  resetScaffolding(): void {
    this.scaffolding?.onSuccess();
    this.applyHintTargetForLevel(0);
    this.skipSuggested = false;
  }

  private applyHintTargetForLevel(level: ScaffoldingLevel): void {
    if (level === 0 && this.sessionHintShown) {
      // Session dọn gợi ý riêng của nó (âm phát lặp, cột nước tách…) — không
      // thì gợi ý cũ ở lại sau khi trẻ đã làm đúng.
      this.sessionHintShown = false;
      if (this.activeSession instanceof TemplateGameSession) {
        this.activeSession.onHintCleared();
      }
    }
    if (level === 0 || !(this.activeSession instanceof TemplateGameSession)) {
      if (
        !this.actionHinted &&
        this.focusIndex === null &&
        this.hintRegionIds.length === 0
      ) {
        return;
      }
      this.actionHinted = false;
      this.hintRegionIds = EMPTY_HINT_REGION_IDS;
      this.focusIndex = null;
      this.demoGhostHand = null;
      this.demoGhostSequence = EMPTY_GHOST_SEQUENCE;
      this.demoGhostSources = EMPTY_GHOST_SOURCES;
      this.scaffolding?.setFocusIndex(null);
      return;
    }

    const resolved = resolveHintTargetState(this.activeSession, level);
    this.sessionHintShown = true;
    this.actionHinted = resolved.actionHinted;
    this.hintRegionIds = resolved.hintRegionIds;
    this.focusIndex = resolved.focusIndex;
    this.demoGhostHand = resolved.demoGhostHand;
    this.demoGhostSequence = resolved.demoGhostSequence;
    this.demoGhostSources = resolved.demoGhostSources;
    this.scaffolding?.setFocusIndex(resolved.focusIndex);
  }

  private tickScaffolding(deltaMs: number): void {
    if (!this.scaffolding) {
      return;
    }
    const prevLevel = this.scaffolding.getCurrentLevel();
    const prevSkip = this.scaffolding.isSkipSuggested;
    const level = this.scaffolding.tick(deltaMs);

    this.applyHintTargetForLevel(level);
    if (level === 0 && this.skipSuggested) {
      this.skipSuggested = false;
    }

    if (level !== prevLevel && level > 0) {
      this.onScaffoldLevelRaised(this.scaffolding, level);
    }

    if (this.scaffolding.isSkipSuggested && !prevSkip) {
      this.skipSuggested = true;
      // Cấm — NEVER phát `round_skipped` ở đây: RoundRunner sở hữu vòng đời
      // vòng chơi và đã ghi event đó kèm `round_index` khi vòng bị bỏ thật.
      // Phát thêm ở engine làm `validateRoundEvents` đếm thừa vòng đã kết thúc.
      this.onSkipAvailable?.();
    }
  }

  /** Mức trợ giúp vừa leo: báo session (thang riêng của engine) rồi ghi event. */
  private onScaffoldLevelRaised(
    scaffolding: ScaffoldingSystem,
    level: ScaffoldingLevel
  ): void {
    if (this.activeSession instanceof TemplateGameSession) {
      this.activeSession.onScaffoldEscalated(
        level === 2 || level === 3 ? level : 1,
        scaffolding.lastTrigger
      );
    }
    const events = buildScaffoldEscalationEvents({
      scaffolding,
      level,
      roundIndex: this.roundIndex,
      timestampMs: this.clock.nowMs(),
      hasDemoGhostHand: this.demoGhostHand !== null,
    });
    for (const event of events) {
      this.emitEvent(event);
    }
  }

  /**
   * Tiến một khung logic: đồng hồ trợ giúp (nếu `acceptingInput`) rồi
   * `session.update`. Không vẽ — `loop()` gọi hàm này mỗi khung rAF thật rồi
   * tự vẽ tiếp; test gọi trực tiếp để mô phỏng nhiều khung mà không cần
   * `requestAnimationFrame` (không có trong môi trường test headless).
   *
   * Khi `acceptingInput === false` (đang chờ câu dẫn đọc xong), đồng hồ trợ
   * giúp đứng yên — không tích thêm `deltaMs` — nhưng cảnh vẫn `update` để
   * hoạt ảnh nền/particle không đứng hình (`BR-PNR-11`).
   */
  advanceFrame(deltaMs: number): void {
    const isInputOpen = this.isInputOpen();
    const sandbox = this.getSandboxSession();
    if (sandbox) {
      // Free-play: không thang trợ giúp, không "bỏ qua"; chỉ canh giờ phụ huynh.
      this.checkSandboxTimeLimit(sandbox);
    } else if (isInputOpen) {
      this.tickScaffolding(deltaMs);
    }
    this.applyDegradation(deltaMs);
    const session = this.activeSession;
    const canWinOnUpdate =
      this.onSessionWon !== undefined && session?.update !== undefined;
    const wasWon =
      canWinOnUpdate && session ? session.checkWinCondition() : false;
    session?.setInputOpen?.(isInputOpen);
    const isClockHeld = !isInputOpen && holdsClockWhileInputClosed(session);
    const updateResult = session?.update?.(isClockHeld ? 0 : deltaMs);
    if (updateResult && updateResult.feedback !== "none") {
      // Cấm — NEVER đặt lại đồng hồ trợ giúp ở đây: verdict của nhịp update
      // (GT-026 kìm được lượt nogo) đến từ việc trẻ *không làm gì*. Đặt lại thì
      // trẻ không phản ứng được "khen" mỗi lượt nogo và thang `BR-E026-10`
      // không bao giờ leo. Chỉ một cử chỉ đúng thật mới đặt lại đồng hồ.
      this.onUpdateVerdict?.(updateResult.valid);
    }
    this.flushSessionCues(session);
    if (canWinOnUpdate && session && !wasWon && session.checkWinCondition()) {
      this.onSessionWon?.();
    }
    this.notifyViewChange(session);
  }

  /** Phiên sandbox đang chạy (template bật cờ `sandbox`); `null` với mọi template legacy. */
  getSandboxSession(): SandboxGameSession | null {
    return this.activeSession instanceof SandboxGameSession
      ? this.activeSession
      : null;
  }

  /**
   * Người dùng thoát free-play: chốt phiên (phát `sandbox_end` một lần) và trả
   * báo cáo sử dụng cho phụ huynh — thời lượng, số thao tác, loại công cụ;
   * không đúng/sai. `null` khi không phải phiên sandbox.
   */
  exitSandbox(): SandboxUsageReport | null {
    const sandbox = this.getSandboxSession();
    if (!sandbox) {
      return null;
    }
    sandbox.completeSession();
    return sandbox.getUsageReport();
  }

  private checkSandboxTimeLimit(sandbox: SandboxGameSession): void {
    // Người dùng đã thoát (`exitSandbox`) thì phiên đã chốt: không báo hết giờ muộn sau đó.
    if (
      this.sandboxTimeLimitNotified ||
      sandbox.isEnded() ||
      !sandbox.isTimeLimitReached()
    ) {
      return;
    }
    this.sandboxTimeLimitNotified = true;
    sandbox.completeSession();
    this.onSandboxTimeLimit?.();
  }

  /** Phát cue âm đặc trưng session đã xếp hàng — một lần mỗi khung (`BR-FBK-14`). */
  private flushSessionCues(session: GameSession | undefined): void {
    const cues = session?.takeSfxCues?.();
    if (!cues) {
      return;
    }
    for (const cue of cues) {
      this.audio.play(cue);
    }
  }

  private notifyViewChange(session: GameSession | undefined): void {
    if (!(session?.getView && this.onViewChanged)) {
      this.lastEmittedView = null;
      return;
    }
    if (this.lastViewKey !== "" && session.update === undefined) {
      this.lastEmittedView = null;
      return;
    }
    const view = session.getView();
    this.lastEmittedView = view;
    const key = computeViewKey(view);
    if (key === this.lastViewKey) {
      return;
    }
    this.lastViewKey = key;
    this.onViewChanged();
  }

  /**
   * Đẩy trạng thái tuột hiệu ứng vào session đang chạy và lấy mẫu `fps_sample`
   * định kỳ (`BR-PRF-03`). Sàn chạm, kênh âm và cỡ chữ Cấm — NEVER tuột: chúng
   * là sàn tiếp cận, không phải trang trí.
   */
  private applyDegradation(deltaMs: number): void {
    const sample = this.fpsMonitor.record(deltaMs);
    if (sample) {
      this.emitEvent({
        event_name: "fps_sample",
        timestamp_ms: this.clock.nowMs(),
        data: { ...sample },
      });
    }
    const state = this.degradationManager.updateFps(
      this.fpsMonitor.smoothedFps
    );
    this.renderSystem.ambientMotionEnabled = state.ambient_motion_enabled;
    this.renderSystem.softShadowsEnabled = state.soft_shadows_enabled;
    const session = this.activeSession;
    if (!hasDegradationSlot(session)) {
      return;
    }
    session.degradation = state;
  }

  /**
   * Cử chỉ của trẻ có được tính lúc này không: cổng câu dẫn vòng của bề mặt
   * chơi (`acceptingInput`, `BR-PNR-11`) VÀ cổng của chính session — GT-000
   * tự đọc câu hỏi ở mức bước (`BR-E000-12`, Task #274 S2).
   */
  isInputOpen(): boolean {
    return (
      this.acceptingInput && (this.activeSession?.isAcceptingInput?.() ?? true)
    );
  }

  private inputGateState: { session: GameSession; gate: InputGate } | null =
    null;
  /** Quản lý lượt (chế độ `turn`); `null` = một người chơi hoặc co-op/versus. */
  turnManager: TurnManager | null = null;

  private gateFor(session: GameSession): InputGate {
    if (this.inputGateState?.session === session) {
      return this.inputGateState.gate;
    }
    const gate = createInputGate({
      declaredVerbs: () =>
        session instanceof TemplateGameSession
          ? inputVerbsOfPlayVerbs(session.acceptedVerbs())
          : null,
      minConfidence: session.minInputConfidence?.() ?? 0,
      isPlayerActive: (id) => this.turnManager?.acceptsInput(id) ?? true,
    });
    this.inputGateState = { session, gate };
    return gate;
  }

  /**
   * Đường input ngữ nghĩa (`semantic-input`): cổng cưỡng chế verb khai báo,
   * ngưỡng tin cậy và lượt chơi rồi mới vào session. Đóng cổng câu dẫn
   * (`isInputOpen`) thì nuốt như đường cũ. Đường `Gesture` cũ không đổi.
   */
  dispatchInput(event: InputEvent): InputDispatchOutcome {
    const session = this.activeSession;
    if (!(session && this.isInputOpen())) {
      return { status: "ignored", reason: "input-closed" };
    }
    return dispatchInputEvent(session, this.gateFor(session), event);
  }

  /** Chẩn đoán input bị bỏ qua của session đang chạy (tách khỏi telemetry phiên). */
  getInputDiagnostics(): readonly TelemetryEvent[] {
    return this.inputGateState?.gate.getDiagnostics() ?? [];
  }

  /**
   * Gợi ý đổi kênh (`touch`/`offscreen`) sau chuỗi input kém tin cậy
   * (`semantic-input`: Ngưỡng tin cậy) — lấy một lần, shell trình bày cho
   * phụ huynh, không báo lỗi cho trẻ.
   */
  takeInputFallbackSuggestion(): InputFallbackSuggestion | null {
    return this.inputGateState?.gate.takeFallbackSuggestion() ?? null;
  }

  private readonly loop = (): void => {
    if (!this.isRunning || this.isPaused) {
      return;
    }

    try {
      this.renderFrame();
    } finally {
      // Một listener hay một lần vẽ ném lỗi không được làm chết vòng lặp.
      if (
        this.isRunning &&
        !this.isPaused &&
        typeof requestAnimationFrame !== "undefined"
      ) {
        this.rafId = requestAnimationFrame(this.loop);
      }
    }
  };

  private renderFrame(): void {
    const now = this.clock.monotonicMs();
    // Tab quay lại từ nền hoặc GC dài cho một delta cả giây: trần lại để thang
    // trợ giúp và hẹn giờ lật thẻ không nhảy cóc.
    const deltaMs = Math.min(now - this.lastFrameTimeMs, MAX_FRAME_DELTA_MS);
    this.lastFrameTimeMs = now;

    this.advanceFrame(deltaMs);

    if (this.ctx) {
      this.renderSystem.frameTimeMs = now;
      this.renderSystem.clear(this.ctx);
      this.activeSession?.render?.(this.ctx, this.renderSystem, now);
      renderScaffoldingOverlay(this.ctx, this.renderSystem, {
        scaffolding: this.scaffolding,
        focusIndex: this.focusIndex,
        activeSession: this.activeSession,
        demoGhostHand: this.demoGhostHand,
        demoGhostSequence: this.demoGhostSequence,
        demoGhostSources: this.demoGhostSources,
        hintRegionIds: this.hintRegionIds,
        lastEmittedView: this.lastEmittedView,
        now,
      });
      this.onAfterRender?.(this.ctx, this.renderSystem, now);
    }
  }

  pause(reason = "user_paused"): void {
    if (this.isPaused) {
      return;
    }
    this.isPaused = true;
    this.pausedAtMs = this.clock.nowMs();
    this.cancelFrame();
    this.emitEvent({
      event_name: "game_paused",
      timestamp_ms: this.clock.nowMs(),
      data: { reason },
    });
  }

  resume(): void {
    if (!this.isPaused) {
      return;
    }
    this.isPaused = false;
    this.emitEvent({
      event_name: "game_resumed",
      timestamp_ms: this.clock.nowMs(),
      data: { paused_ms: Math.max(0, this.clock.nowMs() - this.pausedAtMs) },
    });
    this.lastFrameTimeMs = this.clock.monotonicMs();
    this.loop();
  }

  checkWinCondition(): boolean {
    return this.activeSession?.checkWinCondition() ?? false;
  }

  handleAssetLoadError(
    assetRef: string,
    assetKind: "emoji" | "image" | "audio" = "image",
    retryCount = 0
  ): void {
    this.emitEvent({
      event_name: "asset_load_failed",
      timestamp_ms: this.clock.nowMs(),
      data: {
        asset_kind: assetKind,
        asset_ref: assetRef,
        retry_count: retryCount,
      },
    });
  }

  on(event: string, callback: EventCallback): void {
    let listeners = this.eventListeners.get(event);
    if (!listeners) {
      listeners = new Set();
      this.eventListeners.set(event, listeners);
    }
    listeners.add(callback);
  }

  off(event: string, callback: EventCallback): void {
    this.eventListeners.get(event)?.delete(callback);
  }

  emitEvent(event: TelemetryEvent): void {
    if (this.getSandboxSession() && !isSandboxEvent(event.event_name)) {
      // Free-play chỉ phát sự kiện sử dụng ẩn danh (`sandbox-free-play`).
      return;
    }
    const directListeners = this.eventListeners.get(event.event_name);
    if (directListeners) {
      for (const cb of directListeners) {
        cb(event);
      }
    }
    const wildcardListeners = this.eventListeners.get(ENGINE_EVENT_WILDCARD);
    if (wildcardListeners) {
      for (const cb of wildcardListeners) {
        cb(event);
      }
    }
  }

  getNetworkRequestCount(): number {
    return this.networkRequestCountDuringPlay;
  }

  destroy(): void {
    this.isRunning = false;
    this.isPaused = false;
    this.ctx = undefined;
    this.fpsMonitor.reset();
    this.cancelFrame();
    this.audio.dispose();
    this.lastEmittedView = null;
    this.onSkipAvailable = undefined;
    this.onSessionWon = undefined;
    this.onViewChanged = undefined;
    this.onUpdateVerdict = undefined;
    this.onSandboxTimeLimit = undefined;
    this.onAfterRender = undefined;
    if (this.activeSession) {
      if (this.ownsActiveSession) {
        this.activeSession.destroy();
      }
      this.activeSession = undefined;
    }
    this.ownsActiveSession = true;
    this.inputGateState = null;
    this.eventListeners.clear();
    this.interaction.clearSelection();
    this.interaction.cancelLongPressExit();
    clearRenderCache();
  }

  private cancelFrame(): void {
    if (this.rafId && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(this.rafId);
      this.rafId = undefined;
    }
  }
}
