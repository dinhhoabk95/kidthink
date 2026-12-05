import type { Clock } from "@mindkid/kernel";

/**
 * Đồng hồ hệ thống của game-engine — chỗ DUY NHẤT của lớp engine nối kernel với
 * `Date.now`/`performance.now`. Kernel nhận đồng hồ qua cổng `Clock` và không
 * tự đọc giờ. Đọc `Date.now` ở mỗi lời gọi (không chụp hàm) để test dùng
 * `vi.useFakeTimers()` vẫn điều khiển được.
 */
export const systemClock: Clock = {
  nowMs: () => Date.now(),
  monotonicMs: () =>
    typeof performance === "undefined" ? Date.now() : performance.now(),
};
