import {
  findHitEntity,
  type GameEngine,
  type GameSession,
  type Gesture,
  type GestureTransitionFlight,
  isPointInZone,
  type PlayVerb,
  type StageZones,
  TemplateGameSession,
  toLogicPoint,
  type ViewEntity,
} from "@mindkid/game-engine";
import {
  adjustDeltaOf,
  buildDragFlight,
  buildTapFlight,
  sessionVerbs,
} from "~/composables/play/play-gesture-helpers";

/** Trạng thái theo dõi của một ngón. */
export interface PointerState {
  activePointerId: number | null;
  startClientX: number;
  startClientY: number;
  startLogicX: number;
  startLogicY: number;
  currentLogicX: number;
  currentLogicY: number;
  isDragging: boolean;
  dragEnabled: boolean;
  activeDragEntity: ViewEntity | null;
  hoveredTargetEntity: ViewEntity | null;
  trailPoints: { readonly x: number; readonly y: number }[];
  lastMazeCellId: string | null;
  didLiveMazeStep: boolean;
}

export interface PointerTrack {
  readonly state: PointerState;
  readonly playerId: string;
}

export function newPointerState(): PointerState {
  return {
    activePointerId: null,
    startClientX: 0,
    startClientY: 0,
    startLogicX: 0,
    startLogicY: 0,
    currentLogicX: 0,
    currentLogicY: 0,
    isDragging: false,
    dragEnabled: true,
    activeDragEntity: null,
    hoveredTargetEntity: null,
    trailPoints: [],
    lastMazeCellId: null,
    didLiveMazeStep: false,
  };
}

export interface TouchingAwareSession {
  setTouchingItem(itemId: string | null): void;
}

export function acceptsTouchingItem(
  candidate: GameSession
): candidate is GameSession & TouchingAwareSession {
  if (!("setTouchingItem" in candidate)) {
    return false;
  }
  const fn = (candidate as Partial<TouchingAwareSession>).setTouchingItem;
  return typeof fn === "function" && fn.length <= 1;
}

export function resolvePointerLogicPoint(
  e: PointerEvent,
  rect: DOMRect | null,
  engine: GameEngine | null
): { x: number; y: number } {
  if (!rect) {
    return { x: e.clientX, y: e.clientY };
  }
  if (
    engine?.renderSystem?.viewport &&
    engine.renderSystem.viewport.scale > 0
  ) {
    return engine.renderSystem.toLogicPoint(
      e.clientX - rect.left,
      e.clientY - rect.top
    );
  }
  const lw = engine?.renderSystem?.LOGIC_WIDTH ?? 960;
  const lh = engine?.renderSystem?.LOGIC_HEIGHT ?? 540;
  return toLogicPoint(
    { x: e.clientX, y: e.clientY },
    {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    },
    lw,
    lh
  );
}

export function resolveReleaseTapGesture(
  state: PointerState,
  session: GameSession | null | undefined,
  entities: readonly ViewEntity[],
  to: { x: number; y: number },
  timeMs: number,
  zones?: StageZones | null
): Gesture | null {
  if (zones) {
    const start = { x: state.startLogicX, y: state.startLogicY };
    const hitSpeaker =
      isPointInZone(start.x, start.y, zones.promptSpeaker) &&
      isPointInZone(to.x, to.y, zones.promptSpeaker);
    const hitAction =
      session instanceof TemplateGameSession &&
      session.needsCommit &&
      isPointInZone(start.x, start.y, zones.action) &&
      isPointInZone(to.x, to.y, zones.action);
    if (hitSpeaker || hitAction) {
      return { type: "tap", x: start.x, y: start.y, timeMs };
    }
  }
  const pressed = state.activeDragEntity;
  if (!pressed) {
    return null;
  }
  if (!sessionVerbs(session).includes("tap")) {
    return null;
  }
  const released = findHitEntity(entities, to.x, to.y);
  if (released?.id !== pressed.id) {
    return null;
  }
  return { type: "tap", x: state.startLogicX, y: state.startLogicY, timeMs };
}

export function acceptedDragGestureForState(
  state: PointerState,
  session: TemplateGameSession,
  verbs: readonly PlayVerb[],
  drop: Extract<Gesture, { type: "drop" }>
): Gesture | null {
  const to = { x: drop.toX, y: drop.toY };
  const candidates: Gesture[] = [];
  if (verbs.includes("stroke") && state.trailPoints.length >= 2) {
    candidates.push({
      type: "stroke",
      points: [...state.trailPoints, to],
      timeMs: drop.timeMs,
    });
  }
  if (verbs.includes("drop")) {
    candidates.push(drop);
  }
  if (verbs.includes("adjust") && state.activeDragEntity?.role !== "source") {
    candidates.push({
      type: "adjust",
      delta: adjustDeltaOf({ x: drop.fromX, y: drop.fromY }, to),
      timeMs: drop.timeMs,
    });
  }
  return candidates.find((g) => session.toAction?.(g)) ?? null;
}

export function buildDragGestureForSession(input: {
  readonly state: PointerState;
  readonly session: TemplateGameSession | null;
  readonly entities: readonly ViewEntity[];
  readonly from: { x: number; y: number };
  readonly to: { x: number; y: number };
  readonly timeMs: number;
}): Gesture | null {
  const { state, session, entities, from, to, timeMs } = input;
  const drop: Extract<Gesture, { type: "drop" }> = {
    type: "drop",
    fromX: from.x,
    fromY: from.y,
    toX: to.x,
    toY: to.y,
    timeMs,
  };
  if (!session?.toAction) {
    return drop;
  }
  const verbs = sessionVerbs(session);
  const accepted = acceptedDragGestureForState(state, session, verbs, drop);
  if (accepted) {
    return accepted;
  }
  const tap = resolveReleaseTapGesture(state, session, entities, to, timeMs);
  if (tap) {
    return tap;
  }
  if (
    verbs.includes("drop") &&
    (state.activeDragEntity?.role === "source" ||
      state.activeDragEntity?.draggable === true)
  ) {
    return drop;
  }
  return null;
}

export function computePostReleaseFlight(input: {
  readonly wasTap: boolean;
  readonly state: PointerState;
  readonly entities: readonly ViewEntity[];
  readonly prevSelected: ViewEntity | null;
  readonly dragged: ViewEntity | null;
  readonly endPt: { x: number; y: number };
  readonly valid: boolean;
  readonly startMs: number;
  readonly acceptsDrop?: boolean;
}): GestureTransitionFlight | null {
  const {
    wasTap,
    state,
    entities,
    prevSelected,
    dragged,
    endPt,
    valid,
    startMs,
    acceptsDrop = true,
  } = input;
  return wasTap
    ? buildTapFlight(
        entities,
        prevSelected,
        { x: state.startLogicX, y: state.startLogicY },
        valid,
        startMs
      )
    : buildDragFlight(
        dragged,
        state.hoveredTargetEntity,
        endPt,
        valid,
        startMs,
        acceptsDrop
      );
}
