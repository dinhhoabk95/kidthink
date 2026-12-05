import type { Clock } from "../ports/clock.js";
import type {
  SessionTelemetry,
  TelemetryEvent,
  TelemetryEventData,
} from "./contract.js";

export interface TelemetryRecorderOptions {
  readonly sessionId: string;
  readonly playerId: string;
  readonly clock: Clock;
}

/**
 * Ghi telemetry có định danh: mã phiên, `seq` tăng dần từ 1, mốc từ đồng hồ
 * inject và `playerId`. Cùng chuỗi lời gọi + cùng đồng hồ → cùng chuỗi sự kiện.
 */
export class TelemetryRecorder {
  private readonly sessionId: string;
  private readonly playerId: string;
  private readonly clock: Clock;
  private events: TelemetryEvent[] = [];
  private seq = 0;
  private readonly startTimeMs: number;
  private endTimeMs?: number;

  constructor(options: TelemetryRecorderOptions) {
    this.sessionId = options.sessionId;
    this.playerId = options.playerId;
    this.clock = options.clock;
    this.startTimeMs = this.clock.nowMs();
  }

  record(
    eventName: string,
    data?: TelemetryEventData,
    playerId: string = this.playerId
  ): TelemetryEvent {
    this.seq += 1;
    const event: TelemetryEvent = {
      event_name: eventName,
      timestamp_ms: this.clock.nowMs(),
      data,
      session_id: this.sessionId,
      seq: this.seq,
      player_id: playerId,
    };
    this.events.push(event);
    return event;
  }

  markEnded(): void {
    this.endTimeMs = this.clock.nowMs();
  }

  snapshot(): SessionTelemetry {
    return {
      events: [...this.events],
      start_time_ms: this.startTimeMs,
      end_time_ms: this.endTimeMs,
    };
  }

  clear(): void {
    this.events = [];
  }
}
