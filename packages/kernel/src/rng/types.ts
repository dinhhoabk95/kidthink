/**
 * Generator có seed. Cài đặt trong repo, không lấy từ thư viện ngoài (BR-RNG-03).
 *
 * Thuần TS, không DOM: kernel chạy được trong Node, Worker lẫn trình duyệt.
 */
export interface Rng {
  /** Số thực trong nửa khoảng [0, 1). */
  next(): number;
  /** Số nguyên trong [0, maxExclusive). */
  nextInt(maxExclusive: number): number;
  /** Chụp trạng thái nội tại (số nguyên 32 bit không dấu) để khôi phục sau. */
  snapshot(): number;
  /** Đặt lại trạng thái từ một `snapshot()`; dãy số sau đó phát lại đúng như lúc chụp. */
  restore(state: number): void;
}

/**
 * Tên luồng con. Là `string` tùy ý: template/primitive tự đặt tên luồng của mình,
 * thêm luồng mới không dịch luồng đã có (BR-RNG-04).
 */
export type RngStreamName = string;
