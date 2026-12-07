import type { AgeBand } from "@mindkid/shared/age-bands";
import { touchFloorOf } from "#src/layout/touch-floor";

const DEFAULT_LONG_PRESS_EXIT_MS = 800;

export const PLAY_VERBS = [
  "tap",
  "drop",
  "stroke",
  "adjust",
  "commit",
  "revert",
] as const;

export type PlayVerb = (typeof PLAY_VERBS)[number];

/** Verb của phiên chỉ chạm chọn (`BR-EIC-08`). */
export const TAP_ONLY_VERBS: readonly PlayVerb[] = Object.freeze(["tap"]);

/** Verb làm nét kéo có nghĩa: chỉ khi phiên nhận một trong số này shell mới bật kéo. */
export const DRAG_VERBS: readonly PlayVerb[] = Object.freeze([
  "drop",
  "stroke",
  "adjust",
]);

export function acceptsDragVerb(verbs: readonly PlayVerb[]): boolean {
  return verbs.some((verb) => DRAG_VERBS.includes(verb));
}

export const SYSTEM_BEATS = ["reveal", "hint", "timeout"] as const;

export type SystemBeat = (typeof SYSTEM_BEATS)[number];
export type Beat = SystemBeat;

export const INTERACTION_STATES = [
  "idle",
  "active",
  "selected",
  "locked",
  "rejected",
] as const;

export type InteractionState = (typeof INTERACTION_STATES)[number];

export const ENTITY_VISUALS = [
  "idle",
  "active",
  "selected",
  "correct",
  "incorrect",
] as const;

export type EntityVisual = (typeof ENTITY_VISUALS)[number];

export const INTERACTION_TO_ENTITY_VISUAL: Readonly<
  Record<InteractionState, EntityVisual>
> = {
  idle: "idle",
  active: "active",
  selected: "selected",
  locked: "correct",
  rejected: "incorrect",
};

export function mapInteractionStateToVisual(
  state: InteractionState
): EntityVisual {
  return INTERACTION_TO_ENTITY_VISUAL[state];
}

export type Gesture =
  | {
      readonly type: "tap";
      readonly x: number;
      readonly y: number;
      readonly timeMs: number;
    }
  | {
      readonly type: "drop";
      readonly fromX: number;
      readonly fromY: number;
      readonly toX: number;
      readonly toY: number;
      readonly timeMs: number;
    }
  | {
      readonly type: "stroke";
      readonly points: readonly { readonly x: number; readonly y: number }[];
      readonly timeMs: number;
    }
  | {
      readonly type: "adjust";
      readonly delta: number;
      readonly timeMs: number;
    }
  | {
      readonly type: "commit";
      readonly timeMs: number;
      readonly intent?: string;
    }
  | {
      readonly type: "revert";
      readonly timeMs: number;
    };

export interface ViewEntity {
  readonly id: string;
  readonly slotIndex: number;
  readonly role: "source" | "target" | "neutral";
  readonly state: EntityVisual;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly hitW?: number;
  readonly hitH?: number;
  readonly draggable?: boolean;
  readonly label?: string;
  /**
   * Hình vùng chạm của entity trên bề mặt — phải khớp hình đang vẽ. Mặc định
   * `circle` (token tròn). Khay/thẻ chữ nhật khai `square`, nếu không sẽ có
   * vành chạm được engine chấp nhận mà bề mặt không tìm ra entity để đọc tên
   * (Task #274, E5).
   */
  readonly hitShape?: "circle" | "square";
  readonly spokenLabel?: string;
  /** mp3 đọc `spokenLabel` — bề mặt chơi phát nó trước TTS (Task #274 S7b). */
  readonly spokenAudioPath?: string;
  readonly glyph?: string;
}

export interface EngineView {
  readonly entities: readonly ViewEntity[];
  readonly activePrompt?: string;
  readonly focusIndex?: number;
}

export interface EngineInput {
  readonly gesture: Gesture;
  readonly targetEntityId?: string;
}

export interface ClientPoint {
  readonly x: number;
  readonly y: number;
}

export interface ElementRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export function toLogicPoint(
  client: ClientPoint,
  rect: ElementRect,
  logicWidth = 960,
  logicHeight = 540
): { x: number; y: number } {
  const scaleX = rect.width > 0 ? logicWidth / rect.width : 1;
  const scaleY = rect.height > 0 ? logicHeight / rect.height : 1;
  return {
    x: Math.round((client.x - rect.left) * scaleX),
    y: Math.round((client.y - rect.top) * scaleY),
  };
}

export const LIFECYCLE = {
  tap: {
    toGesture(logicX: number, logicY: number, timeMs: number): Gesture {
      return { type: "tap", x: logicX, y: logicY, timeMs };
    },
  },
  drag: {
    toGesture(logicX: number, logicY: number, timeMs: number): Gesture {
      return { type: "tap", x: logicX, y: logicY, timeMs };
    },
    toDropGesture(
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      timeMs: number
    ): Gesture {
      return { type: "drop", fromX, fromY, toX, toY, timeMs };
    },
  },
} as const;

export interface TouchTarget {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  draggable?: boolean;
}

/** Sàn chạm theo band — cùng bảng với layout (`getTouchFloor`), không giữ bản riêng. */
export function getMinTouchTargetSize(ageBand: AgeBand): number {
  return touchFloorOf(ageBand);
}

export class InteractionManager {
  private selectedSourceId: string | null = null;
  private longPressTimer: ReturnType<typeof setTimeout> | null = null;

  getSelectedSourceId(): string | null {
    return this.selectedSourceId;
  }

  selectSource(id: string): void {
    this.selectedSourceId = id;
  }

  clearSelection(): void {
    this.selectedSourceId = null;
  }

  /**
   * Tap-tap drag fallback (BR-ENG-06): first tap arms the source, second tap
   * commits it to the target. Returns null while still awaiting the second tap.
   */
  handleTapTapFallback(
    sourceId: string,
    targetId: string
  ): { source_id: string; target_id: string } | null {
    if (!this.selectedSourceId) {
      this.selectedSourceId = sourceId;
      return null;
    }

    const result = {
      source_id: this.selectedSourceId,
      target_id: targetId,
    };
    this.selectedSourceId = null;
    return result;
  }

  startLongPressExit(
    onExitTriggered: () => void,
    durationMs = DEFAULT_LONG_PRESS_EXIT_MS
  ): void {
    this.cancelLongPressExit();
    this.longPressTimer = setTimeout(onExitTriggered, durationMs);
  }

  cancelLongPressExit(): void {
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
  }

  validateTouchTargetSize(target: TouchTarget, ageBand: AgeBand): boolean {
    const minSize = getMinTouchTargetSize(ageBand);
    return target.width >= minSize && target.height >= minSize;
  }
}
