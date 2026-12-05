/**
 * RoundRunner của kernel — điều phối chuỗi vòng trong một level, thuần TS.
 *
 * Mỗi vòng: factory -> chuẩn bị -> chơi -> huỷ. Phát `round_started` và
 * `round_completed` cho MỌI vòng, kể cả level một vòng (BR-RSP-02).
 *
 * Khác bản cũ: không tạo AudioController, không gọi `Date.now`. Đồng hồ và vòng
 * đời được inject; âm thanh/câu dẫn đi qua callback hoặc hook của lớp con.
 */

import type { Clock } from "../ports/clock.js";
import type { Lifecycle } from "../ports/lifecycle.js";
import { isSandboxEvent } from "../sandbox/sandbox-session.js";
import type {
  ActionResult,
  GameAction,
  GameActionValue,
  KernelSession,
  TelemetryEvent,
  TelemetryEventData,
} from "../session/contract.js";

export interface RoundConfig {
  round_index: number;
  instruction?: string | null;
  instruction_audio_path?: string | null;
  narration_template?: string | null;
  content_pack: Record<string, GameActionValue> | null | undefined;
  difficulty_params: Record<string, GameActionValue> | null | undefined;
}

export type SessionFactory<TSession extends KernelSession<never>> = (
  contentPack: Record<string, GameActionValue> | null | undefined,
  difficultyParams: Record<string, GameActionValue> | null | undefined,
  layoutSeed: number
) => TSession;

/** Vì sao câu dẫn được phát: mở vòng, hay trẻ bấm "Nghe lại". */
export type NarrationTrigger = "round_open" | "replay";

export interface RoundRunnerOptions<TSession extends KernelSession<never>> {
  rounds: RoundConfig[];
  sessionFactory: SessionFactory<TSession>;
  /** Bắt buộc: kernel không tự đọc đồng hồ hệ thống. */
  clock: Clock;
  /** Có thì tự `pause()` khi trang ẩn và `resume()` khi hiện lại. */
  lifecycle?: Lifecycle;
  /**
   * Mã phiên đóng dấu MỌI sự kiện (`session_id`, `seq` tăng dần từ 1,
   * `player_id`) — spec `kernel-session` "Telemetry có định danh". Bắt buộc
   * khai: đường code mới truyền chuỗi. `null` chỉ dành cho adapter legacy của
   * game-engine để giữ nguyên hình dạng sự kiện cũ (parity).
   */
  sessionId: string | null;
  playerId?: string;
  layoutSeed?: number;
  /** Chủ sở hữu duy nhất phát câu dẫn; có mặt thì runner không tự phát thêm. */
  onPlayNarration?: (
    roundConfig: RoundConfig,
    trigger: NarrationTrigger
  ) => void;
  /** Tín hiệu thị giác dự phòng khi không có `onPlayNarration`. */
  onNarrationFallbackCue?: () => void;
  onRoundStarted?: (roundIndex: number, roundConfig: RoundConfig) => void;
  onRoundCompleted?: (roundIndex: number, wasSkipped: boolean) => void;
  onAllRoundsCompleted?: () => void;
  /** Trì hoãn đồng hồ vòng tới khi gọi `notePromptSettled()`. */
  gateOnPromptSettle?: boolean;
  /**
   * Chế độ sandbox / free-play (spec `sandbox-free-play`): không `answer_*`, không
   * thử lại bị cấm, và dòng telemetry chỉ còn sự kiện sử dụng `sandbox_*` — KHÔNG
   * đóng dấu `session_id`/`seq`/`player_id` (ẩn danh, không lưu tiến độ). Mặc
   * định tắt: hành vi mọi phiên khác không đổi.
   */
  sandbox?: boolean;
}

export interface RoundRunnerState {
  currentRoundIndex: number;
  roundsTotal: number;
  /** Tổng vòng đã hoàn thành. */
  roundsCompleted: number;
  roundsSkipped: number;
  isFinished: boolean;
  hintCountTotal: number;
}

/** Event vòng đời có hai nguồn (engine và session) nên chỉ giữ một lần cả phiên. */
const LIFECYCLE_EVENTS: ReadonlySet<string> = new Set([
  "game_started",
  "game_completed",
]);

/**
 * `round_started`/`round_completed` do runner phát đúng một lần mỗi vòng
 * (`BR-RSP-12`); bản session tự ghi bị bỏ.
 */
const RUNNER_OWNED_EVENTS: ReadonlySet<string> = new Set([
  "round_started",
  "round_completed",
]);

/**
 * `item_count` của một vòng. GT-000 (concept-intro) dùng `difficulty_fixed`,
 * schema strict không có trường này — tính là 1.
 */
function resolveItemCount(config: RoundConfig): number | undefined {
  const params = config.difficulty_params;
  if (
    typeof params === "object" &&
    params !== null &&
    "item_count" in params &&
    typeof params.item_count === "number"
  ) {
    return params.item_count;
  }
  const isConceptIntro =
    typeof config.content_pack === "object" &&
    config.content_pack !== null &&
    "concept" in config.content_pack;
  return isConceptIntro ? 1 : undefined;
}

export class RoundRunner<TSession extends KernelSession<never>> {
  protected readonly rounds: RoundConfig[];
  protected readonly sessionFactory: SessionFactory<TSession>;
  protected readonly clock: Clock;
  protected readonly layoutSeed: number;
  protected readonly onPlayNarration?: (
    roundConfig: RoundConfig,
    trigger: NarrationTrigger
  ) => void;
  protected readonly onNarrationFallbackCue?: () => void;
  private readonly onRoundStarted?: (
    roundIndex: number,
    roundConfig: RoundConfig
  ) => void;
  private readonly onRoundCompleted?: (
    roundIndex: number,
    wasSkipped: boolean
  ) => void;
  private readonly onAllRoundsCompleted?: () => void;
  protected readonly gateOnPromptSettle: boolean;
  private readonly sessionId: string | null;
  private readonly playerId: string;
  private readonly sandbox: boolean;
  private readonly unsubscribeLifecycle?: () => void;

  protected currentRoundIndex = 0;
  private roundsCompleted = 0;
  private roundsSkipped = 0;
  private hintCountTotal = 0;
  protected isFinished = false;
  protected currentSession: TSession | null = null;
  private readonly allEvents: TelemetryEvent[] = [];
  private readonly collectedEvents = new Set<TelemetryEvent>();
  private readonly collectedEventSeqs = new Set<number>();
  private readonly lifecycleEventsSeen = new Set<string>();
  private sessionStartMs = 0;
  /** Số lần thử đã ghi ở vòng hiện tại (`attempt_index` của `answer_*`). */
  private attemptIndex = 0;
  /** Số `answer_*` session tự phát mà runner đã thấy ở vòng hiện tại. */
  private sessionAnswerEventsSeen = 0;
  /** Lúc bắt đầu pause hiện tại; `null` khi không pause (BR-HPL-07). */
  private pausedSinceMs: number | null = null;
  private pausedTotalMs = 0;
  /** `true` khi chưa cần chờ (gate tắt) hoặc câu dẫn vòng hiện tại đã đọc xong. */
  protected promptSettled = true;

  constructor(options: RoundRunnerOptions<TSession>) {
    if (options.rounds.length === 0) {
      throw new Error("RoundRunner requires at least one round");
    }

    this.rounds = [...options.rounds].sort(
      (a, b) => a.round_index - b.round_index
    );
    // Kiểm hết từ đầu: ném giữa `advanceToNextRound` để lại runner ở trạng
    // thái không phục hồi được (`currentSession = null`, `isFinished = false`).
    for (const [index, config] of this.rounds.entries()) {
      if (resolveItemCount(config) === undefined) {
        throw new Error(
          `Round ${index} thiếu difficulty_params.item_count bắt buộc (BR-LDC-02).`
        );
      }
    }
    this.sessionFactory = options.sessionFactory;
    this.clock = options.clock;
    this.sessionId = options.sessionId;
    this.playerId = options.playerId ?? "p1";
    this.sandbox = options.sandbox ?? false;
    this.onPlayNarration = options.onPlayNarration;
    this.onNarrationFallbackCue = options.onNarrationFallbackCue;
    this.layoutSeed = options.layoutSeed ?? 0;
    this.onRoundStarted = options.onRoundStarted;
    this.onRoundCompleted = options.onRoundCompleted;
    this.onAllRoundsCompleted = options.onAllRoundsCompleted;
    this.gateOnPromptSettle = options.gateOnPromptSettle ?? false;
    if (options.lifecycle) {
      this.unsubscribeLifecycle = options.lifecycle.subscribe((kind) => {
        if (kind === "hidden") {
          this.pause();
        } else if (kind === "visible") {
          this.resume();
        }
      });
    }
  }

  // ---- Hook cho lớp con (adapter legacy) ---------------------------------

  /** Chuẩn bị session vừa dựng, trước khi phát câu dẫn. Mặc định `setupEntities`. */
  protected prepareSession(session: TSession): void {
    session.setupEntities();
  }

  /** Phát câu dẫn của vòng. Mặc định: callback, hoặc cue dự phòng rồi settle. */
  protected playRoundNarration(
    config: RoundConfig,
    trigger: NarrationTrigger
  ): void {
    if (this.onPlayNarration) {
      this.onPlayNarration(config, trigger);
      return;
    }
    this.onNarrationFallbackCue?.();
    this.notePromptSettled();
  }

  /** Gọi ngay sau khi một vòng hoàn thành, trước callback `onRoundCompleted`. */
  protected afterRoundCompleted(): void {
    // Mặc định không có tác dụng phụ ngoài kernel.
  }

  // ---- API công khai ------------------------------------------------------

  getState(): RoundRunnerState {
    return {
      currentRoundIndex: this.currentRoundIndex,
      roundsTotal: this.rounds.length,
      roundsCompleted: this.roundsCompleted,
      roundsSkipped: this.roundsSkipped,
      isFinished: this.isFinished,
      hintCountTotal: this.hintCountTotal,
    };
  }

  getCurrentSession(): TSession | null {
    return this.currentSession;
  }

  getCurrentRoundConfig(): RoundConfig | null {
    if (this.currentRoundIndex >= this.rounds.length) {
      return null;
    }
    return this.rounds[this.currentRoundIndex] ?? null;
  }

  /** Start the first round. Call once after construction. */
  startFirstRound(): void {
    this.collectedEvents.clear();
    this.collectedEventSeqs.clear();
    this.lifecycleEventsSeen.clear();
    this.startRound(0);
  }

  /** Delegate action to the current session. */
  handleAction(action: GameAction): ActionResult {
    if (!this.currentSession || this.isFinished) {
      return { valid: false, feedback: "none" };
    }
    const result = this.currentSession.validateAction(action);
    if (!result.valid && this.isRetryDisallowed()) {
      this.skipCurrentRound("retry_disallowed");
    }
    return result;
  }

  /**
   * Vòng hiện tại có cấm thử lại không (`allow_retry: false`). Bề mặt chơi gửi
   * cử chỉ thẳng vào `session.dispatch()` nên luật này phải đọc được từ ngoài.
   */
  isRetryDisallowed(): boolean {
    if (this.sandbox) {
      return false;
    }
    const config = this.rounds[this.currentRoundIndex];
    const params = config?.difficulty_params as
      | Record<string, GameActionValue>
      | undefined;
    return params?.allow_retry === false;
  }

  /** Check if the current round is won. */
  isCurrentRoundWon(): boolean {
    if (!this.currentSession) {
      return false;
    }
    return this.currentSession.checkWinCondition();
  }

  /**
   * Complete the current round and advance to the next.
   * Returns true if there are more rounds, false if finished.
   */
  completeCurrentRound(): boolean {
    if (!this.currentSession || this.isFinished) {
      return false;
    }

    this.collectSessionTelemetry();
    this.recordEvent("round_completed", {
      round_index: this.currentRoundIndex,
      duration_ms: this.roundElapsedMs(),
    });

    this.currentSession.completeSession();
    this.currentSession.destroy();
    this.currentSession = null;
    this.roundsCompleted++;
    this.afterRoundCompleted();

    this.onRoundCompleted?.(this.currentRoundIndex, false);

    return this.advanceToNextRound();
  }

  /**
   * Skip the current round (scaffold exhaustion).
   * Returns true if there are more rounds, false if finished.
   */
  skipCurrentRound(
    reason: "scaffold_exhausted" | "user" | "retry_disallowed"
  ): boolean {
    if (!this.currentSession || this.isFinished) {
      return false;
    }

    if (this.sandbox) {
      // Người dùng thoát: chốt phiên để `sandbox_end` vào dòng sử dụng.
      this.currentSession.completeSession();
    }
    this.collectSessionTelemetry();
    this.recordEvent("round_skipped", {
      round_index: this.currentRoundIndex,
      reason,
    });

    this.currentSession.destroy();
    this.currentSession = null;
    this.roundsSkipped++;

    this.onRoundCompleted?.(this.currentRoundIndex, true);

    return this.advanceToNextRound();
  }

  /**
   * Ghi một lần thử của trẻ vào dòng telemetry (`answer_correct` /
   * `answer_incorrect` mang `attempt_index`) để server dựng `rounds_correct`
   * và `first_try_ratio` (`BR-SCO-01`, `BR-RSP-12`). Session đã tự phát
   * `answer_*` (GT-000) thì không ghi trùng.
   */
  recordAnswerVerdict(isCorrect: boolean): void {
    if (!this.currentSession || this.isFinished) {
      return;
    }
    let ownAnswers = 0;
    for (const e of this.currentSession.getTelemetry().events) {
      if (
        e.event_name === "answer_correct" ||
        e.event_name === "answer_incorrect"
      ) {
        ownAnswers++;
      }
    }
    if (ownAnswers > this.sessionAnswerEventsSeen) {
      this.sessionAnswerEventsSeen = ownAnswers;
      this.attemptIndex++;
      return;
    }
    this.attemptIndex++;
    this.recordEvent(isCorrect ? "answer_correct" : "answer_incorrect", {
      round_index: this.currentRoundIndex,
      attempt_index: this.attemptIndex,
      elapsed_ms: this.roundElapsedMs(),
      ...(this.currentSession.isTrialBased?.() ? { trial_based: true } : {}),
    });
  }

  /** Increment hint counter (accumulates across rounds, not reset per round). */
  recordHint(): void {
    this.hintCountTotal++;
  }

  /**
   * Nhận một event do engine phát (scaffolding, demo...) vào dòng telemetry
   * của lượt chơi.
   */
  recordExternalEvent(event: TelemetryEvent): void {
    if (this.sandbox && !isSandboxEvent(event.event_name)) {
      return;
    }
    if (
      RUNNER_OWNED_EVENTS.has(event.event_name) ||
      this.isDuplicateLifecycleEvent(event.event_name)
    ) {
      return;
    }
    if (event.event_name === "hint_requested") {
      this.recordHint();
    }
    this.pushLifecycleAware(event);
  }

  /** Get all accumulated telemetry events across all rounds. */
  getAllTelemetry(): TelemetryEvent[] {
    if (this.currentSession) {
      this.collectSessionTelemetry();
    }
    if (this.sandbox) {
      // Chỉ sự kiện sử dụng, nguyên dạng, không định danh.
      return this.allEvents
        .filter((event) => isSandboxEvent(event.event_name))
        .map((event) => ({ ...event }));
    }
    return this.allEvents.map((event, index) => this.stamp(event, index));
  }

  /** Clean up. Must be called when the level is done or abandoned. */
  destroy(): void {
    this.unsubscribeLifecycle?.();
    if (this.currentSession) {
      this.currentSession.destroy();
      this.currentSession = null;
    }
    this.isFinished = true;
  }

  /** Dừng đồng hồ vòng (BR-HPL-07). Gọi lặp là vô hại. */
  pause(): void {
    if (this.pausedSinceMs !== null || this.isFinished) {
      return;
    }
    this.pausedSinceMs = this.clock.nowMs();
  }

  /** Chạy tiếp: không tính thời gian đã pause. */
  resume(): void {
    if (this.pausedSinceMs === null) {
      return;
    }
    this.pausedTotalMs += this.clock.nowMs() - this.pausedSinceMs;
    this.pausedSinceMs = null;
  }

  /**
   * Báo câu dẫn của vòng hiện tại đã đọc xong. Từ đây mới tính `duration_ms`
   * (`BR-PNR-11`). Vô hiệu khi gate tắt hoặc đã settle rồi — idempotent.
   */
  notePromptSettled(): void {
    if (!this.gateOnPromptSettle || this.promptSettled) {
      return;
    }
    this.promptSettled = true;
    this.beginRoundTiming();
  }

  /** Câu dẫn vòng hiện tại đã đọc xong hay chưa (`BR-PNR-11`). */
  isPromptSettled(): boolean {
    return this.promptSettled;
  }

  // ---- Nội bộ -------------------------------------------------------------

  /**
   * Bắt đầu đồng hồ vòng (`sessionStartMs`) — ngay khi mở vòng nếu gate tắt,
   * hoặc từ `notePromptSettled` nếu gate bật (`BR-PNR-11`).
   */
  private beginRoundTiming(): void {
    this.pausedTotalMs = 0;
    const now = this.clock.nowMs();
    if (this.pausedSinceMs !== null) {
      this.pausedSinceMs = now;
    }
    this.sessionStartMs = now;
  }

  /** Thời gian chơi thật của vòng, đã trừ mọi lần pause (BR-HPL-07). */
  private roundElapsedMs(): number {
    const now = this.clock.nowMs();
    const pausedNow =
      this.pausedSinceMs === null ? 0 : now - this.pausedSinceMs;
    return Math.max(
      0,
      now - this.sessionStartMs - this.pausedTotalMs - pausedNow
    );
  }

  /** `game_started` luôn đứng đầu dòng telemetry để `seq = 1`. */
  private pushLifecycleAware(event: TelemetryEvent): void {
    this.collectedEvents.add(event);
    const seq = event.data?.seq;
    if (typeof seq === "number") {
      this.collectedEventSeqs.add(seq);
    }
    if (LIFECYCLE_EVENTS.has(event.event_name)) {
      this.lifecycleEventsSeen.add(event.event_name);
    }
    if (event.event_name === "game_started") {
      this.allEvents.unshift(event);
      return;
    }
    this.allEvents.push(event);
  }

  /**
   * Đóng dấu định danh khi có `sessionId`; không thì trả nguyên sự kiện.
   * `seq` = chỉ số trong dòng cuối cùng + 1, nên `game_started` chèn đầu dòng
   * vẫn nhận `seq = 1` và dãy luôn tăng liên tục, không trùng.
   */
  private stamp(event: TelemetryEvent, index: number): TelemetryEvent {
    if (this.sessionId === null) {
      return event;
    }
    return {
      ...event,
      session_id: this.sessionId,
      seq: index + 1,
      player_id: event.player_id ?? this.playerId,
    };
  }

  /**
   * `game_started` / `game_completed` có hai nguồn (engine và session) và mỗi
   * vòng session ghi lại một lần: `game_started` đúng một lần cả phiên,
   * `game_completed` đúng một lần sau vòng cuối.
   */
  private isDuplicateLifecycleEvent(eventName: string): boolean {
    if (!LIFECYCLE_EVENTS.has(eventName)) {
      return false;
    }
    if (this.lifecycleEventsSeen.has(eventName)) {
      return true;
    }
    const isFinalRound = this.currentRoundIndex >= this.rounds.length - 1;
    return eventName === "game_completed" && !isFinalRound;
  }

  private startRound(index: number): void {
    if (index >= this.rounds.length) {
      this.isFinished = true;
      this.onAllRoundsCompleted?.();
      return;
    }

    this.currentRoundIndex = index;
    this.attemptIndex = 0;
    this.sessionAnswerEventsSeen = 0;
    const config = this.rounds[index];
    if (!config) {
      return;
    }

    // Constructor đã chặn round thiếu item_count.
    const itemCount = resolveItemCount(config) ?? 1;

    this.recordEvent("round_started", {
      round_index: index,
      item_count: itemCount,
    });

    const session = this.sessionFactory(
      config.content_pack,
      config.difficulty_params,
      this.layoutSeed + index
    );
    this.currentSession = session;
    this.prepareSession(session);

    if (this.gateOnPromptSettle) {
      this.promptSettled = false;
    } else {
      this.beginRoundTiming();
    }

    // Nhịp N2: phát câu dẫn mở vòng (BR-PNR-04, BR-PNR-06)
    this.playRoundNarration(config, "round_open");

    this.onRoundStarted?.(index, config);
  }

  private advanceToNextRound(): boolean {
    const nextIndex = this.currentRoundIndex + 1;
    if (nextIndex >= this.rounds.length) {
      this.isFinished = true;
      this.onAllRoundsCompleted?.();
      return false;
    }
    this.startRound(nextIndex);
    return true;
  }

  private collectSessionTelemetry(): void {
    if (!this.currentSession) {
      return;
    }
    const telemetry = this.currentSession.getTelemetry();
    for (const event of telemetry.events) {
      if (
        RUNNER_OWNED_EVENTS.has(event.event_name) ||
        this.isDuplicateLifecycleEvent(event.event_name)
      ) {
        continue;
      }
      const seq = event.data?.seq;
      if (typeof seq === "number" && this.collectedEventSeqs.has(seq)) {
        continue;
      }
      if (!this.collectedEvents.has(event)) {
        this.pushLifecycleAware(event);
      }
    }
  }

  private recordEvent(eventName: string, data?: TelemetryEventData): void {
    const event: TelemetryEvent = {
      event_name: eventName,
      timestamp_ms: this.clock.nowMs(),
      data,
    };
    if (LIFECYCLE_EVENTS.has(eventName)) {
      this.lifecycleEventsSeen.add(eventName);
    }
    const seq = data?.seq;
    if (typeof seq === "number") {
      this.collectedEventSeqs.add(seq);
    }
    this.collectedEvents.add(event);
    this.allEvents.push(event);
  }
}
