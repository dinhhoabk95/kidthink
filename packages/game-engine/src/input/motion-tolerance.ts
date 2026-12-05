import type { AgeProfile } from "@mindkid/shared/age-bands";
import type { GestureTolerance } from "./motion-types.js";

/**
 * Dung sai theo hồ sơ tuổi (`age-profiles`): bé càng nhỏ càng rộng, vì mô hình pose
 * huấn luyện chủ yếu trên người lớn và trẻ 2-3 tuổi vận động kém dứt khoát. Các hằng
 * số này là **giá trị khởi điểm chưa đo trên thiết bị thật** (task 4.1 còn mở); khi có
 * số đo thì chỉnh ở đây và ghi vào spec `input-motion`.
 */
export const GESTURE_TOLERANCE_BY_PROFILE: Readonly<
  Record<AgeProfile, GestureTolerance>
> = {
  toddler: {
    profile: "toddler",
    minVisibility: 0.4,
    raiseMargin: 0.1,
    sitMaxKneeHipRatio: 0.6,
    standMinKneeHipRatio: 0.6,
    stillMaxDrift: 0.3,
    stepMinAmplitude: 0.1,
    stepMinAlternations: 2,
    stepMaxHipDrift: 0.6,
    waveMinSwings: 2,
    waveMinAmplitude: 0.1,
    windowMs: 2000,
    minWindowFrames: 6,
  },
  "young-preschool": {
    profile: "young-preschool",
    minVisibility: 0.45,
    raiseMargin: 0.15,
    sitMaxKneeHipRatio: 0.55,
    standMinKneeHipRatio: 0.65,
    stillMaxDrift: 0.25,
    stepMinAmplitude: 0.12,
    stepMinAlternations: 3,
    stepMaxHipDrift: 0.5,
    waveMinSwings: 3,
    waveMinAmplitude: 0.12,
    windowMs: 1800,
    minWindowFrames: 6,
  },
  "middle-preschool": {
    profile: "middle-preschool",
    minVisibility: 0.5,
    raiseMargin: 0.2,
    sitMaxKneeHipRatio: 0.5,
    standMinKneeHipRatio: 0.7,
    stillMaxDrift: 0.2,
    stepMinAmplitude: 0.15,
    stepMinAlternations: 3,
    stepMaxHipDrift: 0.4,
    waveMinSwings: 3,
    waveMinAmplitude: 0.15,
    windowMs: 1600,
    minWindowFrames: 6,
  },
  "pre-k": {
    profile: "pre-k",
    minVisibility: 0.5,
    raiseMargin: 0.25,
    sitMaxKneeHipRatio: 0.45,
    standMinKneeHipRatio: 0.75,
    stillMaxDrift: 0.15,
    stepMinAmplitude: 0.18,
    stepMinAlternations: 4,
    stepMaxHipDrift: 0.35,
    waveMinSwings: 4,
    waveMinAmplitude: 0.18,
    windowMs: 1500,
    minWindowFrames: 6,
  },
};

export function toleranceForProfile(profile: AgeProfile): GestureTolerance {
  return GESTURE_TOLERANCE_BY_PROFILE[profile];
}

/**
 * Nới dung sai một bậc (`input-motion`, "Ngưỡng và thích ứng"): hạ yêu cầu biên độ,
 * hạ ngưỡng thấy và mở rộng độ lệch cho phép. Không bao giờ vượt giới hạn cứng để
 * cử chỉ không bị nhận bừa.
 */
export function relaxTolerance(tolerance: GestureTolerance): GestureTolerance {
  return {
    ...tolerance,
    minVisibility: Math.max(0.3, tolerance.minVisibility - 0.1),
    raiseMargin: Math.max(0.05, tolerance.raiseMargin * 0.7),
    sitMaxKneeHipRatio: Math.min(0.75, tolerance.sitMaxKneeHipRatio + 0.1),
    stillMaxDrift: Math.min(0.45, tolerance.stillMaxDrift * 1.3),
    stepMinAmplitude: Math.max(0.06, tolerance.stepMinAmplitude * 0.7),
    stepMinAlternations: Math.max(2, tolerance.stepMinAlternations - 1),
    waveMinSwings: Math.max(2, tolerance.waveMinSwings - 1),
    waveMinAmplitude: Math.max(0.06, tolerance.waveMinAmplitude * 0.7),
  };
}
