import type { AgeProfile } from "@mindkid/shared/age-bands";

/**
 * Kiểu dùng chung cho input vận động (change `child-safety-privacy`, capability
 * `input-motion`). Mọi thứ ở thư mục này là **hàm thuần chạy trong bộ nhớ**: không
 * có mạng, không ghi đĩa, không giữ khung hình. Landmark chỉ sống trong cửa sổ ngắn
 * để nhận ra cử chỉ có chuyển động rồi bị bỏ (`BR-CDC-16`).
 */

/** Chỉ số landmark của MediaPipe Pose (33 điểm), chỉ liệt kê điểm cần dùng. */
export const POSE_LANDMARK = {
  nose: 0,
  leftShoulder: 11,
  rightShoulder: 12,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const;

/** Toạ độ chuẩn hoá theo ảnh: x sang phải, y xuống dưới, cùng thang 0..1. */
export interface PoseLandmark {
  readonly x: number;
  readonly y: number;
  /** 0..1; thiếu coi như tin cậy hoàn toàn (fixture, nguồn không báo). */
  readonly visibility?: number;
}

export interface PoseFrame {
  /** Mốc thời gian đơn điệu, mili giây. */
  readonly timestampMs: number;
  readonly landmarks: readonly PoseLandmark[];
}

/** Ba verb của kênh camera (`input-motion`). */
export const MOTION_VERBS = ["pose", "gesture", "step"] as const;
export type MotionVerb = (typeof MOTION_VERBS)[number];

export const POSE_NAMES = ["arms-up", "sit-down", "stand-still"] as const;
export type PoseName = (typeof POSE_NAMES)[number];

export const GESTURE_NAMES = ["hand-raise", "wave"] as const;
export type GestureName = (typeof GESTURE_NAMES)[number];

export const STEP_NAMES = ["in-place"] as const;
export type StepName = (typeof STEP_NAMES)[number];

export type MotionEvent =
  | {
      readonly verb: "pose";
      readonly name: PoseName;
      readonly confidence: number;
    }
  | {
      readonly verb: "gesture";
      readonly name: GestureName;
      readonly confidence: number;
    }
  | {
      readonly verb: "step";
      readonly name: StepName;
      readonly confidence: number;
    };

/** Dung sai nhận dạng; tất cả khoảng cách chia cho độ dài thân để không phụ thuộc xa/gần. */
export interface GestureTolerance {
  readonly profile: AgeProfile;
  /** Landmark dưới ngưỡng này bị coi là không thấy. */
  readonly minVisibility: number;
  /** Cổ tay phải cao hơn vai ít nhất bấy nhiêu thân người để tính là giơ. */
  readonly raiseMargin: number;
  /** (đầu gối - hông) / thân tối đa để tính là ngồi xuống. */
  readonly sitMaxKneeHipRatio: number;
  /** (đầu gối - hông) / thân tối thiểu để tính là đứng. */
  readonly standMinKneeHipRatio: number;
  /** Hông và cổ chân lệch tối đa bấy nhiêu thân người trong cửa sổ để tính là đứng yên. */
  readonly stillMaxDrift: number;
  /** Chênh lệch cao độ hai cổ chân tối thiểu để tính một nhịp bước. */
  readonly stepMinAmplitude: number;
  readonly stepMinAlternations: number;
  /** Hông trôi ngang tối đa khi bước tại chỗ. */
  readonly stepMaxHipDrift: number;
  readonly waveMinSwings: number;
  readonly waveMinAmplitude: number;
  /** Độ dài cửa sổ chuyển động và số khung tối thiểu trong đó. */
  readonly windowMs: number;
  readonly minWindowFrames: number;
}
