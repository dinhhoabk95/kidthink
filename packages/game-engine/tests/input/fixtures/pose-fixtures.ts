import {
  POSE_LANDMARK,
  type PoseFrame,
  type PoseLandmark,
} from "#src/input/motion-types";

/**
 * Fixture landmark tổng hợp (không phải ảnh, không phải dữ liệu của trẻ thật): khung
 * xương chuẩn hoá, thân dài 0.2, y hướng xuống.
 */

const LANDMARK_COUNT = 33;

export interface SkeletonOptions {
  readonly leftWrist?: { readonly x: number; readonly y: number };
  readonly rightWrist?: { readonly x: number; readonly y: number };
  readonly kneeY?: number;
  readonly leftAnkleY?: number;
  readonly rightAnkleY?: number;
  readonly hipShiftX?: number;
  readonly visibility?: number;
  /** Hệ số thu nhỏ quanh tâm, mô phỏng bé đứng xa camera. */
  readonly scale?: number;
}

export function buildSkeleton(options: SkeletonOptions = {}): PoseLandmark[] {
  const visibility = options.visibility ?? 1;
  const scale = options.scale ?? 1;
  const shift = options.hipShiftX ?? 0;
  const landmarks: PoseLandmark[] = Array.from(
    { length: LANDMARK_COUNT },
    () => ({ x: 0.5, y: 0.5, visibility })
  );
  const place = (index: number, x: number, y: number): void => {
    landmarks[index] = {
      x: 0.5 + (x - 0.5) * scale + shift,
      y: 0.5 + (y - 0.5) * scale,
      visibility,
    };
  };
  place(POSE_LANDMARK.nose, 0.5, 0.1);
  place(POSE_LANDMARK.leftShoulder, 0.4, 0.2);
  place(POSE_LANDMARK.rightShoulder, 0.6, 0.2);
  place(POSE_LANDMARK.leftHip, 0.43, 0.4);
  place(POSE_LANDMARK.rightHip, 0.57, 0.4);
  const kneeY = options.kneeY ?? 0.6;
  place(POSE_LANDMARK.leftKnee, 0.43, kneeY);
  place(POSE_LANDMARK.rightKnee, 0.57, kneeY);
  place(POSE_LANDMARK.leftAnkle, 0.43, options.leftAnkleY ?? 0.8);
  place(POSE_LANDMARK.rightAnkle, 0.57, options.rightAnkleY ?? 0.8);
  const left = options.leftWrist ?? { x: 0.38, y: 0.45 };
  const right = options.rightWrist ?? { x: 0.62, y: 0.45 };
  place(POSE_LANDMARK.leftWrist, left.x, left.y);
  place(POSE_LANDMARK.rightWrist, right.x, right.y);
  return landmarks;
}

export const FRAME_INTERVAL_MS = 150;

export function framesOf(
  count: number,
  build: (index: number) => PoseLandmark[]
): PoseFrame[] {
  return Array.from({ length: count }, (_, index) => ({
    timestampMs: index * FRAME_INTERVAL_MS,
    landmarks: build(index),
  }));
}

/** Hai tay giơ cao. */
export function armsUp(): PoseLandmark[] {
  return buildSkeleton({
    leftWrist: { x: 0.38, y: 0.05 },
    rightWrist: { x: 0.62, y: 0.05 },
  });
}

/** Chỉ tay phải giơ. */
export function rightHandUp(): PoseLandmark[] {
  return buildSkeleton({ rightWrist: { x: 0.62, y: 0.05 } });
}

/** Ngồi xổm: đầu gối lên ngang hông. */
export function sitting(): PoseLandmark[] {
  return buildSkeleton({ kneeY: 0.45, leftAnkleY: 0.55, rightAnkleY: 0.55 });
}

/** Đứng yên với rung nhỏ do nhiễu của mô hình. */
export function standingStill(count = 14): PoseFrame[] {
  return framesOf(count, (index) =>
    buildSkeleton({ hipShiftX: (index % 2 === 0 ? 1 : -1) * 0.004 })
  );
}

/** Nhấc chân trái, phải luân phiên tại chỗ. */
export function steppingInPlace(count = 14): PoseFrame[] {
  return framesOf(count, (index) => {
    const leftUp = Math.floor(index / 2) % 2 === 0;
    return buildSkeleton({
      leftAnkleY: leftUp ? 0.7 : 0.8,
      rightAnkleY: leftUp ? 0.8 : 0.7,
    });
  });
}

/** Tay phải giơ cao và đưa qua đưa lại. */
export function waving(count = 14): PoseFrame[] {
  return framesOf(count, (index) =>
    buildSkeleton({
      rightWrist: {
        x: 0.62 + (Math.floor(index / 2) % 2 === 0 ? 0.08 : -0.08),
        y: 0.05,
      },
    })
  );
}

/** Tay phải giơ cao nhưng đứng im, chỉ rung nhỏ. */
export function raisedButSteady(count = 14): PoseFrame[] {
  return framesOf(count, (index) =>
    buildSkeleton({
      rightWrist: { x: 0.62 + (index % 2 === 0 ? 0.004 : -0.004), y: 0.05 },
    })
  );
}
