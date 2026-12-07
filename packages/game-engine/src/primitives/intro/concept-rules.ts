import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  type ConceptPayload,
  type ConceptRulesInit,
  type ConceptSegment,
  type ConceptStep,
  type IntroSegmentEvent,
  isLinkMatch,
  looseAssetId,
  MISS_LIMIT,
  pickConceptSteps,
  readConceptPayload,
  recallCorrectId,
  routeConceptAction,
  strictAssetId,
} from "./concept-step-helpers.js";
import type { IntroRules } from "./intro-rules.js";
import {
  INTRO_PROMPT_SETTLE_TIMEOUT_MS,
  type IntroSpeechRequest,
  type IntroVoice,
  NO_VOICE,
} from "./intro-voice.js";

export class ConceptRules implements IntroRules {
  private readonly segs: readonly ConceptSegment[];
  private readonly steps: readonly ConceptStep[];
  private readonly flatStart: number;
  private readonly requiresReintro: boolean;
  private readonly resumeSegment: number | undefined;
  private readonly storyLine: string | undefined;
  private readonly voice: IntroVoice;
  private readonly settleTimeoutMs: number;
  private readonly isFlat: boolean;
  private index = 0;
  private segIndex = 0;
  private segStepIndex = 0;
  private won = false;
  private advancePending = false;
  private explored = 0;
  private wrongCount = 0;
  private readonly misses = new Map<string, number>();
  private readonly deferred: string[] = [];
  private readonly replays = new Map<number, number>();
  private readonly recalls: { assetId: string; correct: boolean }[] = [];
  // --- giọng đọc (BR-E000-12, BR-E000-14) ---
  /** Câu hỏi của bước đang đọc: khoá input tới khi đọc xong hoặc quá `settleTimeoutMs`. */
  private promptPending = false;
  private promptToken = 0;
  private promptWaitedMs = 0;
  /** Thẻ present/echo đã đọc xong ít nhất một lần ở bước này. */
  private heard = false;
  private cardPlayId = 0;
  private readonly spokenCues = new Set<number>();
  private missBaseline = 0;
  private readonly segmentLog: IntroSegmentEvent[] = [];

  constructor(init: ConceptRulesInit) {
    this.segs = pickConceptSteps(init);
    this.steps = this.segs.flatMap((seg) => seg.steps);
    this.flatStart = init.startStep;
    this.requiresReintro = init.requiresReintro;
    this.resumeSegment = init.resumeSegment;
    this.storyLine = init.storyLine;
    this.voice = init.voice ?? NO_VOICE;
    this.settleTimeoutMs =
      init.settleTimeoutMs ?? INTRO_PROMPT_SETTLE_TIMEOUT_MS;
    this.isFlat = init.segments === undefined;
    this.reset();
  }

  reset(): void {
    this.won = false;
    this.advancePending = false;
    this.explored = 0;
    this.wrongCount = 0;
    this.misses.clear();
    this.deferred.length = 0;
    this.replays.clear();
    this.recalls.length = 0;
    this.segmentLog.length = 0;
    this.spokenCues.clear();
    this.missBaseline = 0;
    this.releasePrompt();
    this.heard = false;
    if (this.isFlat) {
      this.index = this.flatStart;
      this.segIndex = 0;
      this.segStepIndex = this.flatStart;
    } else {
      this.segIndex = this.startSegmentIndex();
      this.segStepIndex = 0;
      this.index = this.globalOffset(this.segIndex);
    }
    this.noteSegmentStarted(this.segIndex);
    this.enterStep();
  }

  /** Như `resolveStartSegmentIndex` của legacy: nguyên dương và nằm trong chuỗi, không thì 0. */
  private startSegmentIndex(): number {
    const raw = this.resumeSegment ?? 0;
    return Number.isInteger(raw) && raw > 0 && raw < this.segs.length ? raw : 0;
  }

  private globalOffset(segmentIndex: number): number {
    let offset = 0;
    for (let i = 0; i < segmentIndex; i++) {
      offset += this.segs[i]?.steps.length ?? 0;
    }
    return offset;
  }

  get isWon(): boolean {
    return this.won;
  }

  get isClosed(): boolean {
    return false;
  }

  get wrongAttempts(): number {
    return this.wrongCount;
  }

  get stepIndex(): number {
    return this.index;
  }

  get totalSteps(): number {
    return this.steps.length;
  }

  get currentStep(): ConceptStep | null {
    return this.steps[this.index] ?? null;
  }

  get segmentIndex(): number {
    return this.segIndex;
  }

  get segmentStepIndex(): number {
    return this.segStepIndex;
  }

  get segmentCount(): number {
    return this.segs.length;
  }

  /** Nhật ký sự kiện phân đoạn theo thứ tự phát. */
  get segmentEvents(): readonly IntroSegmentEvent[] {
    return this.segmentLog.map((event) => ({ ...event }));
  }

  get exploredCount(): number {
    return this.explored;
  }

  get isAdvancePending(): boolean {
    return this.advancePending;
  }

  get deferredIds(): readonly string[] {
    return [...this.deferred];
  }

  /** Câu hỏi của bước còn đọc (input đang khoá chờ giọng). */
  get isPromptPending(): boolean {
    return this.promptPending;
  }

  /** Thẻ present/echo của bước này đã đọc xong ít nhất một lần. */
  get isCardHeard(): boolean {
    return this.heard;
  }

  missCount(assetId: string): number {
    return this.misses.get(assetId) ?? 0;
  }

  replayCount(stepIndex: number): number {
    return this.replays.get(stepIndex) ?? 0;
  }

  get recallAnswers(): readonly { assetId: string; correct: boolean }[] {
    return this.recalls.map((r) => ({ ...r }));
  }

  isAcceptingInput(): boolean {
    return !(this.promptPending || this.advancePending || this.won);
  }

  checkWin(): boolean {
    return this.won || this.index >= this.steps.length;
  }

  // ---- Giọng đọc ----------------------------------------------------------

  private releasePrompt(): void {
    this.promptToken += 1;
    this.promptPending = false;
    this.promptWaitedMs = 0;
  }

  private request(
    kind: IntroSpeechRequest["kind"],
    step: ConceptStep,
    leadIn: readonly string[]
  ): IntroSpeechRequest {
    const line =
      step.action === "present" ? step.narrationLine : step.promptLine;
    return {
      kind,
      stepIndex: this.index,
      action: step.action,
      targetId: step.targetId,
      leadIn,
      line: line?.trim() || undefined,
    };
  }

  /** Đọc thẻ present/echo. `onEnd` của lượt MỚI NHẤT (cùng bước) mới tính là "đã nghe". */
  private playCard(step: ConceptStep, leadIn: readonly string[]): void {
    const token = this.promptToken;
    this.cardPlayId += 1;
    const playId = this.cardPlayId;
    this.voice.speak(this.request("card", step, leadIn), () => {
      if (playId === this.cardPlayId && token === this.promptToken) {
        this.heard = true;
      }
    });
  }

  /** Đọc câu hỏi của bước; có câu hỏi hoặc lời dẫn thì khoá input tới khi đọc xong. */
  private playPrompt(step: ConceptStep, leadIn: readonly string[]): void {
    const token = this.promptToken;
    const request = this.request("prompt", step, leadIn);
    if (!(request.line || leadIn.length > 0)) {
      this.promptPending = false;
      this.promptWaitedMs = 0;
      return;
    }
    let settledSync = false;
    const spoke = this.voice.speak(request, () => {
      settledSync = true;
      if (token === this.promptToken) {
        this.promptPending = false;
      }
    });
    this.promptPending = spoke && !settledSync;
    this.promptWaitedMs = 0;
  }

  /** Trẻ bấm Loa: thẻ thì đọc lại thẻ, bước khác thì đọc lại câu hỏi (không khoá input). */
  replayStepVoice(): void {
    const step = this.currentStep;
    if (!step) {
      return;
    }
    if (step.action === "present" || step.action === "echo") {
      this.playCard(step, []);
      return;
    }
    this.voice.speak(this.request("replay-prompt", step, []), () => undefined);
  }

  /** Không nối lời dẫn chuyện/mốc/cảnh dài dòng (BR-FBK-16, tối giản giọng đọc). */
  private consumeLeadIn(): readonly string[] {
    this.spokenCues.add(this.segIndex);
    return [];
  }

  /** Vào một bước (legacy `updateCurrentStepLayout`): nhả khoá cũ, quên "đã nghe", đọc bước mới. */
  private enterStep(): void {
    const step = this.currentStep;
    if (!step) {
      return;
    }
    this.releasePrompt();
    this.heard = false;
    const leadIn = this.consumeLeadIn();
    if (step.action === "present" || step.action === "echo") {
      this.playCard(step, leadIn);
    } else {
      this.playPrompt(step, leadIn);
    }
  }

  /** Cử chỉ chạm vào thẻ present/echo -> action (legacy `resolveGT000GestureToAction`). */
  cardTapAction(): GameAction | null {
    const step = this.currentStep;
    // Vào thẻ nào cũng đã yêu cầu đọc và không có khoá câu hỏi (legacy `audioPromptCalled &&
    // !stepPromptPending` luôn đúng ở thẻ present/echo), nên chỉ cần thẻ đã nghe hay chưa.
    if (!step || (step.action !== "present" && step.action !== "echo")) {
      return null;
    }
    if (!this.heard) {
      return { type: "tap_item", data: { intent: "replay" } };
    }
    if (step.action === "present") {
      return { type: "tap_item", data: { intent: "advance" } };
    }
    return {
      type: "tap_item",
      data: { item_id: step.targetId, asset_id: step.targetId },
    };
  }

  /** Nút Tiếp/Quay lại/Nghe lại (cử chỉ `commit`): không bị khoá bởi giọng ở bước này, chỉ ở `isAcceptingInput`. */
  commitGestureAction(intent?: string): GameAction {
    return { type: "tap_item", data: { intent: intent ?? "advance" } };
  }

  // ---- Luật ---------------------------------------------------------------

  private noteSegmentStarted(segmentIndex: number): void {
    const seg = this.segs[segmentIndex];
    if (!seg) {
      return;
    }
    this.segmentLog.push({
      kind: "segment_started",
      segmentId: seg.id,
      segmentIndex,
      assetCount: seg.assetCount ?? null,
      isReview: seg.isReview,
    });
  }

  private totalMisses(): number {
    let total = 0;
    for (const count of this.misses.values()) {
      total += count;
    }
    return total;
  }

  private advance(): void {
    this.voice.stop();
    this.explored = 0;
    const seg = this.segs[this.segIndex];
    this.index += 1;
    this.segStepIndex += 1;
    if (seg && this.segStepIndex < seg.steps.length) {
      this.enterStep();
      return;
    }
    const total = this.totalMisses();
    const segmentMisses = Math.max(0, total - this.missBaseline);
    this.missBaseline = total;
    if (seg) {
      this.segmentLog.push({
        kind: "segment_completed",
        segmentId: seg.id,
        segmentIndex: this.segIndex,
        missCount: segmentMisses,
      });
    }
    if (this.segIndex + 1 < this.segs.length) {
      this.segIndex += 1;
      this.segStepIndex = 0;
      this.noteSegmentStarted(this.segIndex);
      this.enterStep();
      return;
    }
    this.won = true;
  }

  private back(): void {
    if (this.index <= 0) {
      return;
    }
    this.voice.stop();
    this.explored = 0;
    this.index -= 1;
    let remaining = this.index;
    this.segIndex = 0;
    this.segStepIndex = 0;
    for (const [i, seg] of this.segs.entries()) {
      if (remaining < seg.steps.length) {
        this.segIndex = i;
        this.segStepIndex = remaining;
        break;
      }
      remaining -= seg.steps.length;
    }
    this.enterStep();
  }

  private evaluate(payload: ConceptPayload, step: ConceptStep): ActionResult {
    switch (step.action) {
      case "present":
      case "echo":
        return ACTION_CORRECT;
      case "recall":
        return strictAssetId(payload) === recallCorrectId(step)
          ? ACTION_CORRECT
          : ACTION_IGNORED;
      case "recognise":
        return strictAssetId(payload) === step.targetId
          ? ACTION_CORRECT
          : ACTION_RETRY;
      case "link":
        return isLinkMatch(payload, step) ? ACTION_CORRECT : ACTION_RETRY;
      default:
        return step satisfies never;
    }
  }

  validate(action: GameAction): ActionResult {
    const step = this.currentStep;
    if (!step) {
      return ACTION_IGNORED;
    }
    const payload = readConceptPayload(action);
    switch (routeConceptAction(payload, step)) {
      case "prev":
      case "replay_present":
      case "advance":
        return ACTION_CORRECT;
      case "replay_echo":
        return step.action === "echo" &&
          this.replayCount(this.index) < step.repeatCount
          ? ACTION_CORRECT
          : ACTION_IGNORED;
      default:
        return this.evaluate(payload, step);
    }
  }

  private miss(assetId: string): number {
    const count = this.missCount(assetId) + 1;
    this.misses.set(assetId, count);
    this.wrongCount += 1;
    return count;
  }

  private answer(payload: ConceptPayload, step: ConceptStep): void {
    switch (step.action) {
      case "present":
        this.advance();
        return;
      case "echo": {
        if (payload.intent === "replay") {
          const used = this.replayCount(this.index);
          if (used < step.repeatCount) {
            this.replays.set(this.index, used + 1);
            this.playCard(step, []);
          }
          return;
        }
        this.advance();
        return;
      }
      case "recognise": {
        if (looseAssetId(payload) === step.targetId) {
          this.advance();
          return;
        }
        const misses = this.miss(step.targetId);
        if (
          misses >= MISS_LIMIT &&
          this.requiresReintro &&
          !this.deferred.includes(step.targetId)
        ) {
          this.deferred.push(step.targetId);
          this.advance();
        }
        return;
      }
      case "link": {
        if (isLinkMatch(payload, step)) {
          this.advance();
          return;
        }
        this.miss(step.targetId);
        return;
      }
      case "recall": {
        const correct = recallCorrectId(step);
        const isCorrect = strictAssetId(payload) === correct;
        this.recalls.push({ assetId: correct, correct: isCorrect });
        if (isCorrect) {
          this.advance();
        } else {
          this.wrongCount += 1;
          this.advancePending = true;
        }
        return;
      }
      default:
        step satisfies never;
        return;
    }
  }

  commit(action: GameAction): void {
    const step = this.currentStep;
    if (!step) {
      return;
    }
    const payload = readConceptPayload(action);
    switch (routeConceptAction(payload, step)) {
      case "prev":
        this.back();
        return;
      case "replay_echo":
        this.answer(payload, step);
        return;
      case "replay_present":
        if (step.action === "present") {
          this.explored += 1;
          this.playCard(step, []);
        }
        return;
      case "advance":
        if (step.action === "present") {
          this.answer(payload, step);
        } else {
          this.advance();
        }
        return;
      default:
        this.answer(payload, step);
    }
  }

  /**
   * Một nhịp thời gian (legacy `update`): (1) chạy bước tiến bị hoãn sau một câu `recall` sai,
   * rồi (2) tính thời gian chờ câu hỏi đọc xong; quá `settleTimeoutMs` thì tự mở khoá
   * (`BR-E000-12`, `BR-PNR-09`). Thứ tự này giữ nguyên như legacy: bước tiến ở (1) có thể vào bước
   * mới đang chờ giọng và nhận luôn `deltaMs` của (2). KHÔNG kẹp `deltaMs` âm (như legacy).
   */
  tick(deltaMs: number): void {
    if (this.advancePending) {
      this.advancePending = false;
      this.advance();
    }
    if (this.promptPending) {
      this.promptWaitedMs += deltaMs;
      if (this.promptWaitedMs >= this.settleTimeoutMs) {
        this.promptPending = false;
      }
    }
  }
}
