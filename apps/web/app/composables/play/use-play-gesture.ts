import {
  type ActionResult,
  type ActiveGestureVisualState,
  type FeedbackPoint,
  FeedbackSystem,
  findHitEntity,
  type GameEngine,
  type GameSession,
  type Gesture,
  type GestureTransitionFlight,
  gestureToInputEvent,
  type InputEvent,
  isPointInZone,
  type OverlayFeedbackKind,
  type PlayerSpec,
  type PlayerZone,
  type StageZones,
  sessionTouchTolerance,
  TemplateGameSession,
  type ViewEntity,
} from "@mindkid/game-engine";
import type { AgeBand } from "@mindkid/shared/client";
import { computed, type Ref, ref } from "vue";
import {
  acceptsPointerOver,
  actionButtonOf,
  dispatchSessionGesture,
  dragSlopCssPx,
  ENTITY_NAME_REPEAT_MS,
  feedbackPointOf,
  findDropTargetsInEntities,
  HIDDEN_ACTION_BUTTON,
  playWoodClackHoverCue,
  playWoodPickupCue,
  sessionAcceptsDrag,
  sessionVerbs,
  speakEntityKeyword,
  speakSessionRetryVoice,
  WRONG_COOLDOWN_MS,
} from "~/composables/play/play-gesture-helpers";
import {
  acceptsTouchingItem,
  buildDragGestureForSession,
  computePostReleaseFlight,
  newPointerState,
  type PointerState,
  type PointerTrack,
  resolvePointerLogicPoint,
  resolveReleaseTapGesture,
} from "~/composables/play/play-gesture-pointer";

/** Người chơi mặc định khi phiên chỉ có một người chơi và chưa khai vùng. */
const DEFAULT_PLAYER_ID = "player-1";

/** Nút hành động ở `zones.action` cho bàn phím và trình đọc màn hình (`BR-PSZ-05`). */
export interface ActionButtonState {
  readonly visible: boolean;
  readonly enabled: boolean;
  readonly label: string;
}

export interface GestureOptions {
  readonly getEngine: () => GameEngine | null;
  /** Band tuổi để chọn ngưỡng kéo (`dragSlopCssPx`); thiếu thì dùng 4-5. */
  readonly getAgeBand?: () => AgeBand;
  readonly canvasRef: Ref<HTMLCanvasElement | null>;
  readonly onRoundWon: () => void;
  /**
   * Gọi khi trẻ trả lời sai ở một vòng cấm thử lại (`allow_retry: false`).
   * Bề mặt đi thẳng vào `session.dispatch()`, không qua `RoundRunner
   * .handleAction`, nên luật đóng vòng phải được gọi lại từ đây.
   */
  readonly onRetryDisallowed?: () => void;
  /**
   * Mọi verdict khác `none` — shell ghi một lần thử (`answer_correct` /
   * `answer_incorrect`) trước khi vòng đóng, để server chấm điểm từ event.
   */
  readonly onVerdict?: (isCorrect: boolean) => void;
  /** Vùng của bàn chơi (`play-stage-zones.md`). */
  readonly getStageZones?: () => StageZones | null;
  /** Chạm vào loa trong vùng lời dẫn (`zones.promptSpeaker`) phát lại lời dẫn (`BR-PSZ-08`). */
  readonly onPromptSpeakerTap?: () => void;
  /**
   * Giọng tên vật / khích lệ sắp phát — shell dừng mp3 "Nghe lại" đang đọc để
   * một lúc chỉ một giọng (`BR-PNR-13`).
   */
  readonly onVoiceStart?: () => void;
  /**
   * Verdict đúng/sai tại điểm trẻ chạm hoặc thả — shell đẩy vào lớp phủ phản
   * hồi chung và đổi dáng mascot (`BR-FBK-05`, `BR-FBK-11`).
   */
  /** Người chơi và vùng của họ (`partitionPlayerZones`); thiếu = một người chơi. */
  readonly getPlayerZones?: () => readonly PlayerZone[];
  /** Hồ sơ tuổi từng người chơi — dung sai kéo lấy theo hồ sơ nhỏ tuổi nhất. */
  readonly getPlayers?: () => readonly PlayerSpec[];
  /** Người chơi cho input bàn phím/trình đọc màn hình (vd. người đến lượt). */
  readonly getActivePlayerId?: () => string;
  /** Ở chế độ `turn`: `false` thì ngón của người đó bị bỏ qua nhẹ. */
  readonly acceptsPlayerInput?: (playerId: string) => boolean;
  /** Mỗi cử chỉ đi qua đây dưới dạng `InputEvent` ngữ nghĩa kèm `playerId`. */
  readonly onInputEvent?: (event: InputEvent) => void;
  readonly onFeedback?: (
    kind: OverlayFeedbackKind,
    point: FeedbackPoint
  ) => void;
}

export function usePlayGesture(options: GestureOptions) {
  const { getEngine, canvasRef, onRoundWon, onRetryDisallowed, onVerdict } =
    options;

  const viewEntities = ref<readonly ViewEntity[]>([]);
  const actionButton = ref<ActionButtonState>(HIDDEN_ACTION_BUTTON);
  const stagedSourceEntity = ref<ViewEntity | null>(null);
  const stagedEntityId = computed(() => stagedSourceEntity.value?.id ?? null);

  /** Ngón đang chạm, theo `pointerId`: mỗi người chơi một ngón (`semantic-input`: nhiều con trỏ). */
  const tracks = new Map<number, PointerTrack>();
  let cachedCanvasRect: DOMRect | null = null;
  /** Trạng thái con trỏ đang xử lý (đổi theo `pointerId` ở đầu mỗi handler). */
  let s: PointerState = newPointerState();
  let currentPlayerId = defaultPlayerId();

  /** Lúc verdict sai gần nhất (ms epoch) — cửa sổ cooldown `WRONG_COOLDOWN_MS`. */
  let lastWrongAtMs = Number.NEGATIVE_INFINITY;
  /** Xoay vòng câu khích lệ xuyên suốt phiên chơi (không lặp liên tiếp). */
  const retryVoice = new FeedbackSystem();
  /** Lúc đọc tên gần nhất theo id vật — chặn đọc lặp (`ENTITY_NAME_REPEAT_MS`). */
  const spokenNameAt = new Map<string, number>();
  let nameSession: GameSession | null = null;
  /**
   * Câu khích lệ / pill của lần sai đang chờ hoặc đang đọc. Lúc này tên vật
   * của lần chạm mới nhường — câu đã `takePillNarration()` Cấm bị cắt mất.
   */
  let retryPending = false;
  /** Tăng khi lời dẫn chiếm kênh giọng: chuỗi nối của giọng cũ tự huỷ. */
  let voiceEpoch = 0;
  let lastVerdictValid = false;
  let activeFlight: GestureTransitionFlight | null = null;
  let touchingEntityId: string | null = null;

  function syncTouchingItem(nextId: string | null): void {
    touchingEntityId = nextId;
    const engine = getEngine();
    const active = engine?.activeSession;
    if (!(active && acceptsTouchingItem(active))) {
      return;
    }
    if (
      nextId !== null &&
      (!engine.acceptingInput || active.isAcceptingInput?.() === false)
    ) {
      return;
    }
    active.setTouchingItem(nextId);
  }

  function nowClockMs(): number {
    return typeof performance === "undefined" ? Date.now() : performance.now();
  }

  /**
   * Bề mặt hai bước (kéo-thả) nhận ra qua việc view có ô đích.
   * Ở đó, chọn nguồn Cấm — NEVER gửi kèm gesture `tap`: template kéo-thả chấm
   * tap là sai, nên `scaffolding.onMiss()` chạy và hint leo thang chỉ vì trẻ
   * dùng bàn phím. Template chạm-chọn (không có ô đích) thì tap CHÍNH là đáp án.
   */
  function isTwoStepSurface(): boolean {
    return (
      sessionVerbs(getEngine()?.activeSession).includes("drop") &&
      viewEntities.value.some((entity) => entity.role === "target")
    );
  }

  function syncView(): void {
    const engine = getEngine();
    const session = engine?.activeSession;
    if (session instanceof TemplateGameSession) {
      viewEntities.value = session.getView?.().entities ?? [];
      actionButton.value = actionButtonOf(session);
    } else {
      viewEntities.value = [];
      actionButton.value = HIDDEN_ACTION_BUTTON;
    }
    if (
      stagedSourceEntity.value &&
      !(
        isTwoStepSurface() &&
        viewEntities.value.some((e) => e.id === stagedSourceEntity.value?.id)
      )
    ) {
      stagedSourceEntity.value = null;
    }
  }

  function defaultPlayerId(): string {
    return (
      options.getActivePlayerId?.() ??
      options.getPlayerZones?.()[0]?.playerId ??
      DEFAULT_PLAYER_ID
    );
  }

  /** Người chơi sở hữu điểm chạm: vùng chứa điểm; ngoài mọi vùng thì người đầu. */
  function playerIdAt(pt: { x: number; y: number }): string {
    const zones = options.getPlayerZones?.() ?? [];
    for (const zone of zones) {
      if (zone.rect && isPointInZone(pt.x, pt.y, zone.rect)) {
        return zone.playerId;
      }
    }
    return defaultPlayerId();
  }

  function getCanvasRect(): DOMRect | null {
    return cachedCanvasRect ?? canvasRef.value?.getBoundingClientRect() ?? null;
  }

  function getLogicPoint(e: PointerEvent): { x: number; y: number } {
    return resolvePointerLogicPoint(e, getCanvasRect(), getEngine());
  }

  function emitFeedback(kind: OverlayFeedbackKind, gesture: Gesture): void {
    const point = feedbackPointOf(gesture);
    if (point) {
      options.onFeedback?.(kind, point);
    }
  }

  /** Lời mời sau cử chỉ không phải lần sai (GT-036 chốt khi dải chưa có luật). */
  function speakInvitation(engine: GameEngine, session: GameSession): void {
    const invitation =
      session instanceof TemplateGameSession
        ? session.takeSpokenInvitation()
        : null;
    if (invitation) {
      engine.audio.speakPrompt(invitation);
    }
  }

  /**
   * Đọc tên vật vừa chạm (`BR-PNR-02`, `BR-PNR-13`): bỏ qua khi vừa đọc chính
   * vật đó trong `ENTITY_NAME_REPEAT_MS`, hoặc khi câu khích lệ đang chờ (trừ
   * khi chính lượt này mở chuỗi khích lệ — `opensRetry`). `onDone` luôn gọi.
   */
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
    options.onVoiceStart?.();
    speakEntityKeyword(engine, entity, onDone);
  }

  /** Lần sai: tên vật (nếu cần) rồi khích lệ / pill, đúng một chuỗi mỗi lúc. */
  function speakWrongVoice(
    engine: GameEngine,
    session: GameSession,
    tapped: ViewEntity | null,
    speaksRetry: boolean
  ): void {
    if (!speaksRetry || retryPending) {
      speakName(engine, tapped);
      return;
    }
    retryPending = true;
    const epoch = voiceEpoch;
    options.onVoiceStart?.();
    speakName(
      engine,
      tapped,
      () => {
        if (epoch !== voiceEpoch) {
          return;
        }
        speakSessionRetryVoice(engine, session, retryVoice, () => {
          if (epoch === voiceEpoch) {
            retryPending = false;
          }
        });
      },
      true
    );
  }

  /** Lời dẫn chiếm kênh giọng: huỷ chuỗi tên → khích lệ đang chờ (`BR-PNR-13`). */
  function cancelPendingVoice(): void {
    voiceEpoch++;
    retryPending = false;
  }

  function handleSilentVerdict(
    engine: GameEngine,
    session: GameSession,
    tapped: ViewEntity | null
  ): void {
    const wasSelected = tapped?.state === "selected";
    syncView();
    const isQuietUnselect =
      wasSelected &&
      tapped !== null &&
      viewEntities.value.find((e) => e.id === tapped.id)?.state === "idle";
    if (!isQuietUnselect) {
      speakName(engine, tapped);
    }
    speakInvitation(engine, session);
  }

  function handleVerdict(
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

    // Đúng thì chỉ pop/snap — đọc tên lúc này chồng lên âm ăn mừng (`BR-PNR-13`).
    if (!verdict.valid) {
      const speaksRetry = Date.now() - lastWrongAtMs >= WRONG_COOLDOWN_MS;
      speakWrongVoice(engine, session, tapped, speaksRetry);
    }

    onVerdict?.(verdict.valid);

    if (verdict.valid) {
      engine.audio.playSnapSound();
      engine.audio.playPopCelebrateSound();
      emitFeedback("success", gesture);
      if (typeof engine.resetScaffolding === "function") {
        engine.resetScaffolding();
      } else {
        engine.scaffolding?.onSuccess();
      }
      syncView();

      if (session.checkWinCondition()) {
        onRoundWon();
      }
      return;
    }

    engine.audio.playSoftFeedbackSound();
    emitFeedback("retry", gesture);
    const now = Date.now();
    if (now - lastWrongAtMs >= WRONG_COOLDOWN_MS) {
      engine.scaffolding?.onMiss();
    }
    lastWrongAtMs = now;
    syncView();
    onRetryDisallowed?.();
  }

  function isSpeakerTap(gesture: Gesture): boolean {
    if (gesture.type !== "tap") {
      return false;
    }
    const zones = options.getStageZones?.();
    return Boolean(
      zones && isPointInZone(gesture.x, gesture.y, zones.promptSpeaker)
    );
  }

  function isActionTap(
    gesture: Gesture,
    session: TemplateGameSession
  ): boolean {
    if (gesture.type !== "tap" || !session.needsCommit) {
      return false;
    }
    const zones = options.getStageZones?.();
    return Boolean(zones && isPointInZone(gesture.x, gesture.y, zones.action));
  }

  function getActiveSession(engine: GameEngine): TemplateGameSession | null {
    if (!engine.acceptingInput) {
      return null;
    }
    const session = engine.activeSession;
    if (!(session instanceof TemplateGameSession)) {
      return null;
    }
    if (!session.isAcceptingInput()) {
      return null;
    }
    return session;
  }

  function handleActionTap(
    gesture: Gesture,
    engine: GameEngine,
    session: TemplateGameSession
  ): boolean {
    if (!isActionTap(gesture, session)) {
      return false;
    }
    if (session.canCommit?.() === false) {
      return true;
    }
    const verdict = session.dispatch({
      type: "commit",
      timeMs: gesture.timeMs,
    });
    if (verdict) {
      handleVerdict(verdict, engine, session, null, gesture);
    }
    return true;
  }

  function dispatchGesture(gesture: Gesture): void {
    // Lượt có thể đổi giữa lúc nhấn và lúc nhả: kiểm lại trước khi phát sự kiện,
    // để cử chỉ bị bỏ qua không lọt ra `onInputEvent` như một hành động.
    if (options.acceptsPlayerInput?.(currentPlayerId) === false) {
      return;
    }
    options.onInputEvent?.(gestureToInputEvent(gesture, currentPlayerId));
    if (isSpeakerTap(gesture)) {
      options.onPromptSpeakerTap?.();
      return;
    }

    const engine = getEngine();
    if (!engine) {
      return;
    }
    const session = getActiveSession(engine);
    if (!session || handleActionTap(gesture, engine, session)) {
      return;
    }

    const { verdict, tapped } = dispatchSessionGesture(
      session,
      gesture,
      viewEntities.value
    );
    lastVerdictValid = Boolean(verdict?.valid);
    if (verdict) {
      handleVerdict(verdict, engine, session, tapped, gesture);
    }
  }

  function findDropTargetsFor(
    dragged: ViewEntity | null
  ): readonly ViewEntity[] {
    if (!sessionVerbs(getEngine()?.activeSession).includes("drop")) {
      return [];
    }
    return findDropTargetsInEntities(viewEntities.value, dragged);
  }

  function stepLiveMazeCellIfLegal(pt: { x: number; y: number }): void {
    const engine = getEngine();
    if (!engine) {
      return;
    }
    const session = getActiveSession(engine);
    if (!session) {
      return;
    }
    if (session instanceof TemplateGameSession && session.needsTray) {
      return;
    }
    const hitCell = findHitEntity(viewEntities.value, pt.x, pt.y);
    if (!(hitCell?.id.startsWith("cell_") && hitCell.id !== s.lastMazeCellId)) {
      return;
    }
    const tapGesture: Gesture = {
      type: "tap",
      x: hitCell.x,
      y: hitCell.y,
      timeMs: Date.now(),
    };
    const action = session.toAction?.(tapGesture);
    if (!(action && session.validateAction(action).valid)) {
      return;
    }
    s.lastMazeCellId = hitCell.id;
    s.didLiveMazeStep = true;
    dispatchGesture(tapGesture);
  }

  function currentSlop(): number {
    const profiles = options.getPlayers?.().map((p) => p.ageProfile);
    if (profiles && profiles.length > 0) {
      return sessionTouchTolerance(profiles).slopCssPx;
    }
    return dragSlopCssPx(options.getAgeBand?.() ?? "4-5");
  }

  function appendTrailPoint(pt: { x: number; y: number }): void {
    const lastPt = s.trailPoints.at(-1);
    if (lastPt && Math.hypot(pt.x - lastPt.x, pt.y - lastPt.y) < 6) {
      return;
    }
    if (s.trailPoints.length >= 48) {
      s.trailPoints = [...s.trailPoints.slice(1), { x: pt.x, y: pt.y }];
    } else {
      s.trailPoints.push({ x: pt.x, y: pt.y });
    }
  }

  /**
   * Nhận ngón mới: mỗi người chơi một ngón (ngón thứ hai của cùng người bị bỏ
   * qua như cũ); ngoài lượt thì bỏ qua nhẹ, không cử chỉ, không âm, không phạt.
   */
  function claimTrack(
    pointerId: number,
    downPt: { x: number; y: number }
  ): boolean {
    const playerId = playerIdAt(downPt);
    const taken = [...tracks.values()].some((t) => t.playerId === playerId);
    if (taken || options.acceptsPlayerInput?.(playerId) === false) {
      return false;
    }
    s = newPointerState();
    tracks.set(pointerId, { state: s, playerId });
    currentPlayerId = playerId;
    return true;
  }

  function handlePointerDown(e: PointerEvent): void {
    if (tracks.has(e.pointerId)) {
      return;
    }
    if (tracks.size === 0) {
      cachedCanvasRect = canvasRef.value?.getBoundingClientRect() ?? null;
    }
    const downPt = getLogicPoint(e);
    if (!claimTrack(e.pointerId, downPt)) {
      return;
    }
    s.activePointerId = e.pointerId;
    s.startClientX = e.clientX;
    s.startClientY = e.clientY;
    s.isDragging = false;

    const pt = downPt;
    s.startLogicX = pt.x;
    s.startLogicY = pt.y;
    s.currentLogicX = pt.x;
    s.currentLogicY = pt.y;
    s.activeDragEntity = findHitEntity(viewEntities.value, pt.x, pt.y);
    syncTouchingItem(s.activeDragEntity?.id ?? null);
    s.hoveredTargetEntity = null;
    const engine = getEngine();
    const openSession = engine ? getActiveSession(engine) : null;
    s.dragEnabled = sessionAcceptsDrag(engine?.activeSession);
    if (
      openSession &&
      s.dragEnabled &&
      s.activeDragEntity?.role === "source" &&
      s.activeDragEntity.state !== "correct"
    ) {
      playWoodPickupCue(engine);
    }
    s.trailPoints = [{ x: pt.x, y: pt.y }];
    s.lastMazeCellId = s.activeDragEntity?.id.startsWith("cell_")
      ? s.activeDragEntity.id
      : null;
    s.didLiveMazeStep = false;

    if (canvasRef.value) {
      canvasRef.value.setPointerCapture?.(e.pointerId);
    }
  }

  function updateDragHoverFeedback(pt: { x: number; y: number }): void {
    const candidates = findDropTargetsFor(s.activeDragEntity);
    const prevHoveredId = s.hoveredTargetEntity?.id ?? null;
    s.hoveredTargetEntity = findHitEntity(candidates, pt.x, pt.y);
    const inputOpen = Boolean(getEngine()?.acceptingInput);
    if (
      inputOpen &&
      s.hoveredTargetEntity &&
      s.hoveredTargetEntity.id !== prevHoveredId
    ) {
      playWoodClackHoverCue(getEngine());
    }

    if (viewEntities.value.some((ent) => ent.id.startsWith("cell_"))) {
      stepLiveMazeCellIfLegal(pt);
    }

    const engine = getEngine();
    const session = engine ? getActiveSession(engine) : null;
    if (!session) {
      return;
    }
    if (acceptsPointerOver(session)) {
      session.setPointerOver(pt.x, pt.y);
    }
    session.onPointerMove(pt, { x: s.startLogicX, y: s.startLogicY });
  }

  /** Chọn trạng thái của ngón `pointerId`; `false` nếu ngón không được theo dõi. */
  function selectTrack(pointerId: number): boolean {
    const track = tracks.get(pointerId);
    if (!track) {
      return false;
    }
    s = track.state;
    currentPlayerId = track.playerId;
    return true;
  }

  function handlePointerMove(e: PointerEvent): void {
    if (!selectTrack(e.pointerId)) {
      return;
    }
    const pt = getLogicPoint(e);
    s.currentLogicX = pt.x;
    s.currentLogicY = pt.y;
    if (
      touchingEntityId !== null &&
      findHitEntity(viewEntities.value, pt.x, pt.y)?.id !== touchingEntityId
    ) {
      syncTouchingItem(null);
    }
    const dist = Math.hypot(
      e.clientX - s.startClientX,
      e.clientY - s.startClientY
    );
    if (s.dragEnabled && dist > currentSlop()) {
      s.isDragging = true;
    }
    if (!s.isDragging) {
      return;
    }

    appendTrailPoint(pt);
    updateDragHoverFeedback(pt);
  }

  /** Nhả hoặc huỷ: báo session dọn phản hồi theo tay, sau khi gesture đã dispatch. */
  function releasePointerFeedback(): void {
    syncTouchingItem(null);
    const session = getEngine()?.activeSession;
    if (session instanceof TemplateGameSession) {
      session.onPointerRelease();
    }
  }

  function triggerPostReleaseFlight(
    wasTap: boolean,
    prevSelected: ViewEntity | null,
    dragged: ViewEntity | null,
    endPt: { x: number; y: number }
  ): void {
    const nextFlight = computePostReleaseFlight({
      wasTap,
      state: s,
      entities: viewEntities.value,
      prevSelected,
      dragged,
      endPt,
      valid: lastVerdictValid,
      startMs: nowClockMs(),
    });
    if (nextFlight) {
      activeFlight = nextFlight;
    }
  }

  /** Xoá ngón đang xử lý; hết ngón thì bỏ luôn rect canvas đã cache. */
  function resetPointerTracking(): void {
    if (s.activePointerId !== null) {
      tracks.delete(s.activePointerId);
    }
    if (tracks.size === 0) {
      cachedCanvasRect = null;
    }
    s = newPointerState();
  }

  function buildDragGesture(
    from: { x: number; y: number },
    to: { x: number; y: number },
    timeMs: number
  ): Gesture | null {
    const engine = getEngine();
    const session = engine ? getActiveSession(engine) : null;
    return buildDragGestureForSession({
      state: s,
      session,
      entities: viewEntities.value,
      from,
      to,
      timeMs,
    });
  }

  function releaseAsTap(
    to: { x: number; y: number },
    timeMs: number
  ): Gesture | null {
    return resolveReleaseTapGesture(
      s,
      getEngine()?.activeSession,
      viewEntities.value,
      to,
      timeMs
    );
  }

  function handlePointerUp(e: PointerEvent): void {
    if (!selectTrack(e.pointerId)) {
      return;
    }

    const endPt = getLogicPoint(e);
    const timeMs = Date.now();
    const dist = Math.hypot(
      e.clientX - s.startClientX,
      e.clientY - s.startClientY
    );
    const prevSelected =
      viewEntities.value.find(
        (ent) => ent.role === "source" && ent.state === "selected"
      ) ?? stagedSourceEntity.value;
    const dragged = s.activeDragEntity;
    lastVerdictValid = false;

    if (!s.isDragging && dist <= currentSlop()) {
      dispatchGesture({
        type: "tap",
        x: s.startLogicX,
        y: s.startLogicY,
        timeMs,
      });
      triggerPostReleaseFlight(true, prevSelected, dragged, endPt);
    } else if (!s.dragEnabled) {
      const tap = releaseAsTap(endPt, timeMs);
      if (tap) {
        dispatchGesture(tap);
        triggerPostReleaseFlight(true, prevSelected, dragged, endPt);
      }
    } else if (!s.didLiveMazeStep && (s.isDragging || dist > currentSlop())) {
      const gesture = buildDragGesture(
        { x: s.startLogicX, y: s.startLogicY },
        endPt,
        timeMs
      );
      if (gesture) {
        dispatchGesture(gesture);
        triggerPostReleaseFlight(
          gesture.type === "tap",
          prevSelected,
          dragged,
          endPt
        );
      }
    }

    releasePointerFeedback();
    resetPointerTracking();
  }

  function handlePointerCancel(e: PointerEvent): void {
    if (selectTrack(e.pointerId)) {
      releasePointerFeedback();
      resetPointerTracking();
    }
  }

  /** Ngón vẽ bóng bay/vệt: ngón đầu tiên còn chạm, không có thì trạng thái rỗng. */
  function visualPointerState(): PointerState {
    for (const track of tracks.values()) {
      return track.state;
    }
    return s;
  }

  function getGestureVisualState(nowMs: number): ActiveGestureVisualState {
    if (
      activeFlight &&
      nowMs - activeFlight.startMs >= activeFlight.durationMs
    ) {
      activeFlight = null;
    }
    const v = visualPointerState();
    const acceptsDrop = sessionVerbs(getEngine()?.activeSession).includes(
      "drop"
    );
    const staged = acceptsDrop
      ? (viewEntities.value.find(
          (ent) => ent.role === "source" && ent.state === "selected"
        ) ?? stagedSourceEntity.value)
      : null;
    const targetEntities = findDropTargetsFor(v.activeDragEntity ?? staged);

    return {
      activeEntity: v.activeDragEntity,
      stagedEntity: staged,
      targetEntities,
      hoveredTarget: v.hoveredTargetEntity,
      startX: v.startLogicX,
      startY: v.startLogicY,
      currentX: v.currentLogicX,
      currentY: v.currentLogicY,
      isPointerDown: v.activePointerId !== null,
      isDragging: v.isDragging,
      trailPoints: v.trailPoints,
      flight: activeFlight,
    };
  }

  function handleTapWithStagedSource(
    staged: ViewEntity,
    entity: ViewEntity,
    twoStep: boolean,
    timeMs: number
  ): void {
    if (entity.role === "target") {
      dispatchGesture({
        type: "drop",
        fromX: staged.x,
        fromY: staged.y,
        toX: entity.x,
        toY: entity.y,
        timeMs,
      });
      stagedSourceEntity.value = null;
      return;
    }

    if (entity.role === "source") {
      if (!twoStep) {
        stagedSourceEntity.value = null;
        dispatchGesture({ type: "tap", x: entity.x, y: entity.y, timeMs });
        return;
      }
      stagedSourceEntity.value = entity.id === staged.id ? null : entity;
      return;
    }

    stagedSourceEntity.value = null;
    dispatchGesture({ type: "tap", x: entity.x, y: entity.y, timeMs });
  }

  function handleAccessibleEntityTap(entity: ViewEntity): void {
    currentPlayerId = defaultPlayerId();
    const timeMs = Date.now();
    const staged = stagedSourceEntity.value;
    const twoStep = isTwoStepSurface();

    if (staged) {
      handleTapWithStagedSource(staged, entity, twoStep, timeMs);
      return;
    }

    if (entity.role === "source" && twoStep) {
      stagedSourceEntity.value = entity;
      return;
    }

    dispatchGesture({ type: "tap", x: entity.x, y: entity.y, timeMs });
  }

  function pressActionButton(): void {
    currentPlayerId = defaultPlayerId();
    const timeMs = Date.now();
    const zones = options.getStageZones?.();
    if (zones) {
      dispatchGesture({
        type: "tap",
        x: zones.action.x + zones.action.w / 2,
        y: zones.action.y + zones.action.h / 2,
        timeMs,
      });
      return;
    }
    const engine = getEngine();
    const session = engine ? getActiveSession(engine) : null;
    if (!session?.needsCommit || session.canCommit?.() === false) {
      return;
    }
    dispatchGesture({ type: "commit", timeMs });
  }

  function destroy(): void {
    syncTouchingItem(null);
    tracks.clear();
    cachedCanvasRect = null;
    s = newPointerState();
    activeFlight = null;
  }

  return {
    viewEntities,
    actionButton,
    pressActionButton,
    stagedEntityId,
    syncView,
    dispatchGesture,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handleAccessibleEntityTap,
    getGestureVisualState,
    cancelPendingVoice,
    destroy,
  };
}
