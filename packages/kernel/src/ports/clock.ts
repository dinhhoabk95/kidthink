/**
 * Cổng đồng hồ. Kernel KHÔNG gọi `Date.now`/`performance.now` trực tiếp:
 * nơi nhúng (trình duyệt, Worker, test) cấp đồng hồ thật hoặc đồng hồ giả.
 */
export interface Clock {
  /** Mốc thời gian tường (ms epoch) — dùng cho `timestamp_ms` của telemetry. */
  nowMs(): number;
  /** Mốc đơn điệu (ms) — dùng đo khoảng; mặc định trùng `nowMs`. */
  monotonicMs(): number;
}

/** Đồng hồ giả điều khiển bằng tay, dùng cho test phát lại tất định. */
export interface ManualClock extends Clock {
  /** Tiến đồng hồ `deltaMs` (>= 0). */
  advance(deltaMs: number): void;
  /** Đặt tuyệt đối. */
  set(nowMs: number): void;
}

export function createManualClock(startMs = 0): ManualClock {
  let current = startMs;
  return {
    nowMs: () => current,
    monotonicMs: () => current,
    advance(deltaMs: number): void {
      current += Math.max(0, deltaMs);
    },
    set(nowMs: number): void {
      current = nowMs;
    },
  };
}
