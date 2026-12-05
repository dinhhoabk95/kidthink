/**
 * Hợp đồng phiên rút gọn của kernel — không có `render`, không dính Canvas/DOM.
 * Kiểu cấu trúc: session legacy của game-engine thoả hợp đồng này mà không đổi.
 */

export type FeedbackKind =
  | "none"
  | "amber_soft"
  | "pop_celebrate"
  | "level_celebrate";

export type GameActionValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | object;

export type TelemetryEventData = Record<string, GameActionValue>;

/** Một tương tác của người chơi đã đổi sang dạng logic, đưa vào `validateAction`. */
export interface GameAction {
  type: string;
  data: GameActionValue;
}

/** Phán quyết của `validateAction` — thuần, không tác dụng phụ. */
export interface ActionResult {
  valid: boolean;
  feedback: FeedbackKind;
}

/** Hành động phiên không xử lý — không nợ phản hồi. */
export const ACTION_IGNORED: ActionResult = Object.freeze({
  valid: false,
  feedback: "none",
});

/** Đáp án đúng. */
export const ACTION_CORRECT: ActionResult = Object.freeze({
  valid: true,
  feedback: "pop_celebrate",
});

/** Hợp lệ nhưng không phải câu trả lời (nghe mẫu, bước sắp xếp trước khi nộp). */
export const ACTION_QUIET_OK: ActionResult = Object.freeze({
  valid: true,
  feedback: "none",
});

/** Đáp án sai — nhắc nhẹ, không phạt. */
export const ACTION_RETRY: ActionResult = Object.freeze({
  valid: false,
  feedback: "amber_soft",
});

export interface TelemetryEvent {
  event_name: string;
  timestamp_ms: number;
  data?: TelemetryEventData;
  /** Mã phiên — chỉ có khi runner được cấp `sessionId`. */
  session_id?: string;
  /** Số thứ tự tăng dần trong phiên, bắt đầu từ 1 — chỉ có khi có `sessionId`. */
  seq?: number;
  /** Người chơi sinh sự kiện — chỉ có khi có `sessionId`. */
  player_id?: string;
}

export interface SessionTelemetry {
  events: TelemetryEvent[];
  start_time_ms: number;
  end_time_ms?: number;
}

/**
 * Phiên của kernel. `TInput` là kiểu input thô của lớp trên (legacy: `Gesture`;
 * sau này: `InputEvent`) — kernel không biết hình dạng của nó.
 */
export interface KernelSession<TInput = never> {
  /** Vòng nhiều lượt độc lập (BR-SCO-09). Thiếu thì coi là sai. */
  isTrialBased?(): boolean;
  setupEntities(): void;
  validateAction(a: GameAction): ActionResult;
  checkWinCondition(): boolean;
  // biome-ignore lint/suspicious/noConfusingVoidType: void để tương thích session trả void
  update?(deltaMs: number): ActionResult | void | null;
  getTelemetry(): SessionTelemetry;
  completeSession(): void;
  destroy(): void;
  dispatch?(input: TInput): ActionResult | undefined;
}
