import type { Clock } from "../ports/clock.js";
import {
  ACTION_QUIET_OK,
  type ActionResult,
  type GameAction,
  type KernelSession,
  type SessionTelemetry,
  type TelemetryEvent,
} from "../session/contract.js";

export const SANDBOX_ACTION_EVENT = "sandbox_action";
export const SANDBOX_END_EVENT = "sandbox_end";
/** Tiền tố của mọi sự kiện sử dụng ẩn danh; runner sandbox chỉ giữ sự kiện mang tiền tố này. */
export const SANDBOX_EVENT_PREFIX = "sandbox_";

/** Sự kiện có phải sự kiện sử dụng ẩn danh của phiên sandbox không. */
export function isSandboxEvent(eventName: string): boolean {
  return eventName.startsWith(SANDBOX_EVENT_PREFIX);
}

export interface SandboxSessionOptions {
  readonly clock: Clock;
  /** Giới hạn thời lượng do phụ huynh đặt (ms); thiếu = không giới hạn. */
  readonly maxDurationMs?: number;
}

/** Báo cáo cho phụ huynh: thời lượng và loại hoạt động, không đúng/sai. */
export interface SandboxUsageReport {
  readonly durationMs: number;
  readonly actionCount: number;
  readonly toolCounts: Readonly<Record<string, number>>;
}

/**
 * Phiên sandbox / free-play (spec `sandbox-free-play`): không điều kiện thắng,
 * không điểm, không phản hồi đúng/sai, không kết thúc cưỡng bức. Chỉ phát sự
 * kiện sử dụng ẩn danh (loại công cụ, thời lượng, số thao tác) — không có
 * `player_id`/`session_id`. Hết giới hạn thời lượng phụ huynh đặt thì
 * `isTimeLimitReached()` thành đúng; việc đóng phiên là của lớp nhúng.
 */
export class SandboxSession implements KernelSession<never> {
  readonly sandbox = true as const;
  private readonly clock: Clock;
  private readonly maxDurationMs: number | null;
  private readonly startMs: number;
  private endMs: number | null = null;
  private events: TelemetryEvent[] = [];
  private actions = 0;
  private readonly tools = new Map<string, number>();

  constructor(options: SandboxSessionOptions) {
    const limit = options.maxDurationMs;
    if (limit !== undefined && !(Number.isFinite(limit) && limit > 0)) {
      // Fail closed: giới hạn phụ huynh hỏng không được âm thầm thành "không giới hạn".
      throw new RangeError(
        `maxDurationMs phải là số hữu hạn > 0, nhận ${String(limit)}`
      );
    }
    this.clock = options.clock;
    this.maxDurationMs = limit ?? null;
    this.startMs = options.clock.nowMs();
  }

  setupEntities(): void {
    // Không có thực thể chấm điểm.
  }

  /** Mọi thao tác đều hợp lệ và yên lặng: không bao giờ báo sai. */
  validateAction(_action: GameAction): ActionResult {
    return ACTION_QUIET_OK;
  }

  /** Sandbox không bao giờ thắng. */
  checkWinCondition(): boolean {
    return false;
  }

  /** Ghi một thao tác với công cụ `toolKind` (vd. `brush`, `stamp`). */
  recordAction(toolKind: string): void {
    if (this.endMs !== null || this.isTimeLimitReached()) {
      // Phiên đã chốt (`sandbox_end` là sự kiện cuối) hoặc đã hết giới hạn phụ huynh đặt mà lớp
      // nhúng chưa kịp chốt (vd. chưa có khung hình nào): thao tác muộn bị bỏ, không đếm.
      return;
    }
    this.actions += 1;
    this.tools.set(toolKind, (this.tools.get(toolKind) ?? 0) + 1);
    this.events.push({
      event_name: SANDBOX_ACTION_EVENT,
      timestamp_ms: this.clock.nowMs(),
      data: { tool_kind: toolKind },
    });
  }

  elapsedMs(): number {
    return (this.endMs ?? this.clock.nowMs()) - this.startMs;
  }

  /** Phiên đã chốt (người dùng thoát hoặc hết giờ), `sandbox_end` đã phát. */
  isEnded(): boolean {
    return this.endMs !== null;
  }

  isTimeLimitReached(): boolean {
    return (
      this.maxDurationMs !== null && this.elapsedMs() >= this.maxDurationMs
    );
  }

  getUsageReport(): SandboxUsageReport {
    return {
      durationMs: this.elapsedMs(),
      actionCount: this.actions,
      toolCounts: Object.fromEntries(this.tools),
    };
  }

  getTelemetry(): SessionTelemetry {
    return {
      events: [...this.events],
      start_time_ms: this.startMs,
      end_time_ms: this.endMs ?? undefined,
    };
  }

  /** Người dùng thoát hoặc hết giờ: chốt một lần, phát `sandbox_end`. */
  completeSession(): void {
    if (this.endMs !== null) {
      return;
    }
    this.endMs = this.clock.nowMs();
    this.events.push({
      event_name: SANDBOX_END_EVENT,
      timestamp_ms: this.endMs,
      data: {
        duration_ms: this.endMs - this.startMs,
        action_count: this.actions,
        tool_kinds: [...this.tools.keys()].sort().join(","),
      },
    });
  }

  destroy(): void {
    this.events = [];
  }
}
