/**
 * Chọn kênh cho hoạt động có camera (`input-motion`, "Luôn có phương án không camera").
 * Mọi nhánh không phải `camera` đều rơi về `offscreen` **mà không có thông báo lỗi cho
 * trẻ**: lý do chỉ dành cho khu phụ huynh.
 */

export type CameraPermissionState =
  | "granted"
  | "prompt"
  | "denied"
  | "unavailable";

export type MotionChannelMode = "camera" | "offscreen";

export type MotionFallbackReason =
  | "parent-has-not-enabled"
  | "permission-denied"
  | "no-camera"
  | "low-confidence";

export interface MotionModeInput {
  /** Phụ huynh đã bật camera qua cổng phụ huynh (mặc định tắt). */
  readonly parentEnabled: boolean;
  /** Trạng thái quyền của trình duyệt; chỉ hỏi sau khi phụ huynh đồng ý. */
  readonly permission: CameraPermissionState;
  /** Chế độ giảm kích thích hoặc phụ huynh buộc offscreen cho phiên này. */
  readonly forceOffscreen?: boolean;
}

export interface MotionModeDecision {
  readonly mode: MotionChannelMode;
  readonly reason: MotionFallbackReason | null;
  /** Có được phép gọi hộp thoại xin quyền của trình duyệt ngay bây giờ hay không. */
  readonly mayRequestPermission: boolean;
}

export function resolveMotionMode(input: MotionModeInput): MotionModeDecision {
  if (input.forceOffscreen === true || !input.parentEnabled) {
    return {
      mode: "offscreen",
      reason: "parent-has-not-enabled",
      mayRequestPermission: false,
    };
  }
  switch (input.permission) {
    case "granted":
      return { mode: "camera", reason: null, mayRequestPermission: false };
    case "prompt":
      return { mode: "camera", reason: null, mayRequestPermission: true };
    case "denied":
      return {
        mode: "offscreen",
        reason: "permission-denied",
        mayRequestPermission: false,
      };
    case "unavailable":
      return {
        mode: "offscreen",
        reason: "no-camera",
        mayRequestPermission: false,
      };
    default: {
      const exhaustive: never = input.permission;
      return exhaustive;
    }
  }
}

/** Số cử chỉ liên tiếp bị loại vì tin cậy thấp thì đề nghị đổi kênh hoặc nới dung sai. */
export const LOW_CONFIDENCE_STREAK_LIMIT = 3;

export type AdaptationAdvice = "none" | "offer-offscreen-or-relax";

export interface RejectionStreak {
  readonly consecutiveRejections: number;
}

export const EMPTY_REJECTION_STREAK: RejectionStreak = {
  consecutiveRejections: 0,
};

/** Cập nhật chuỗi loại; một lần nhận được cử chỉ đạt ngưỡng thì xoá chuỗi. */
export function recordGestureOutcome(
  streak: RejectionStreak,
  accepted: boolean
): { readonly streak: RejectionStreak; readonly advice: AdaptationAdvice } {
  if (accepted) {
    return { streak: EMPTY_REJECTION_STREAK, advice: "none" };
  }
  const consecutiveRejections = streak.consecutiveRejections + 1;
  if (consecutiveRejections >= LOW_CONFIDENCE_STREAK_LIMIT) {
    // Đề nghị xong thì bắt đầu đếm lại để không đề nghị liên tục.
    return {
      streak: EMPTY_REJECTION_STREAK,
      advice: "offer-offscreen-or-relax",
    };
  }
  return { streak: { consecutiveRejections }, advice: "none" };
}
