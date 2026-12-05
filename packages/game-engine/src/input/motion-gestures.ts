import {
  type GestureTolerance,
  type MotionEvent,
  POSE_LANDMARK,
  type PoseFrame,
  type PoseLandmark,
} from "./motion-types.js";

/**
 * Bộ phân loại cử chỉ thô (`input-motion`, "Cử chỉ thô, không đo khớp tinh"): hàm thuần
 * trên landmark. Không đọc khung hình, không gọi mạng, không giữ trạng thái ngoài đối số.
 */

/** Thân quá nhỏ trong khung (bé đứng quá xa) thì không phân loại, tránh nhận bừa. */
const MIN_TORSO_LENGTH = 0.08;

interface Point {
  readonly x: number;
  readonly y: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function visibleLandmark(
  landmarks: readonly PoseLandmark[],
  index: number,
  tolerance: GestureTolerance
): PoseLandmark | null {
  const landmark = landmarks[index];
  if (!landmark) {
    return null;
  }
  const visibility = landmark.visibility ?? 1;
  return visibility >= tolerance.minVisibility ? landmark : null;
}

function visibilityOf(landmark: PoseLandmark): number {
  return landmark.visibility ?? 1;
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

interface Body {
  readonly torso: number;
  readonly shoulderY: number;
  readonly hip: Point;
  readonly leftWrist: PoseLandmark | null;
  readonly rightWrist: PoseLandmark | null;
  readonly knee: Point | null;
  readonly leftAnkle: PoseLandmark | null;
  readonly rightAnkle: PoseLandmark | null;
  /** Tin cậy thấp nhất trong số điểm thân (vai, hông) dùng làm trần cho mọi kết luận. */
  readonly trunkVisibility: number;
}

function readBody(
  landmarks: readonly PoseLandmark[],
  tolerance: GestureTolerance
): Body | null {
  const leftShoulder = visibleLandmark(
    landmarks,
    POSE_LANDMARK.leftShoulder,
    tolerance
  );
  const rightShoulder = visibleLandmark(
    landmarks,
    POSE_LANDMARK.rightShoulder,
    tolerance
  );
  const leftHip = visibleLandmark(landmarks, POSE_LANDMARK.leftHip, tolerance);
  const rightHip = visibleLandmark(
    landmarks,
    POSE_LANDMARK.rightHip,
    tolerance
  );
  if (!(leftShoulder && rightShoulder && leftHip && rightHip)) {
    return null;
  }
  const shoulder = midpoint(leftShoulder, rightShoulder);
  const hip = midpoint(leftHip, rightHip);
  const torso = Math.hypot(shoulder.x - hip.x, shoulder.y - hip.y);
  if (torso < MIN_TORSO_LENGTH) {
    return null;
  }
  const leftKnee = visibleLandmark(
    landmarks,
    POSE_LANDMARK.leftKnee,
    tolerance
  );
  const rightKnee = visibleLandmark(
    landmarks,
    POSE_LANDMARK.rightKnee,
    tolerance
  );
  let knee: Point | null = null;
  if (leftKnee && rightKnee) {
    knee = midpoint(leftKnee, rightKnee);
  }
  return {
    torso,
    shoulderY: shoulder.y,
    hip,
    leftWrist: visibleLandmark(landmarks, POSE_LANDMARK.leftWrist, tolerance),
    rightWrist: visibleLandmark(landmarks, POSE_LANDMARK.rightWrist, tolerance),
    knee,
    leftAnkle: visibleLandmark(landmarks, POSE_LANDMARK.leftAnkle, tolerance),
    rightAnkle: visibleLandmark(landmarks, POSE_LANDMARK.rightAnkle, tolerance),
    trunkVisibility: Math.min(
      visibilityOf(leftShoulder),
      visibilityOf(rightShoulder),
      visibilityOf(leftHip),
      visibilityOf(rightHip)
    ),
  };
}

/** Độ cao cổ tay so với vai theo thân người; dương là cao hơn vai. */
function wristRise(body: Body, wrist: PoseLandmark | null): number | null {
  return wrist ? (body.shoulderY - wrist.y) / body.torso : null;
}

function kneeHipRatio(body: Body): number | null {
  return body.knee ? (body.knee.y - body.hip.y) / body.torso : null;
}

function confidenceFromMargin(
  margin: number,
  required: number,
  visibility: number
): number {
  // Vừa đủ ngưỡng ~0.5, gấp đôi ngưỡng ~1.0.
  return clamp01(0.5 + (margin - required) / (2 * required)) * visibility;
}

/** Tư thế tĩnh trong một khung: `arms-up`, `hand-raise`, `sit-down`. */
export function classifyStaticPose(
  landmarks: readonly PoseLandmark[],
  tolerance: GestureTolerance
): readonly MotionEvent[] {
  const body = readBody(landmarks, tolerance);
  if (!body) {
    return [];
  }
  const events: MotionEvent[] = [];
  const left = wristRise(body, body.leftWrist);
  const right = wristRise(body, body.rightWrist);
  const leftUp = left !== null && left >= tolerance.raiseMargin;
  const rightUp = right !== null && right >= tolerance.raiseMargin;
  if (leftUp && rightUp && left !== null && right !== null) {
    events.push({
      verb: "pose",
      name: "arms-up",
      confidence: confidenceFromMargin(
        Math.min(left, right),
        tolerance.raiseMargin,
        body.trunkVisibility
      ),
    });
  } else if (leftUp !== rightUp) {
    const rise = leftUp ? left : right;
    if (rise !== null) {
      events.push({
        verb: "gesture",
        name: "hand-raise",
        confidence: confidenceFromMargin(
          rise,
          tolerance.raiseMargin,
          body.trunkVisibility
        ),
      });
    }
  }
  const ratio = kneeHipRatio(body);
  if (ratio !== null && ratio <= tolerance.sitMaxKneeHipRatio) {
    events.push({
      verb: "pose",
      name: "sit-down",
      confidence:
        clamp01(
          0.5 +
            (tolerance.sitMaxKneeHipRatio - ratio) /
              tolerance.sitMaxKneeHipRatio /
              2
        ) * body.trunkVisibility,
    });
  }
  return events;
}

interface Series {
  readonly body: Body;
  readonly frame: PoseFrame;
}

function bodiesInWindow(
  frames: readonly PoseFrame[],
  tolerance: GestureTolerance
): readonly Series[] {
  const last = frames.at(-1);
  if (!last) {
    return [];
  }
  const series: Series[] = [];
  for (const frame of frames) {
    if (last.timestampMs - frame.timestampMs > tolerance.windowMs) {
      continue;
    }
    const body = readBody(frame.landmarks, tolerance);
    if (body) {
      series.push({ body, frame });
    }
  }
  return series;
}

function spanMs(series: readonly Series[]): number {
  const first = series[0];
  const last = series.at(-1);
  return first && last ? last.frame.timestampMs - first.frame.timestampMs : 0;
}

/** Số lần đổi chiều có biên độ ≥ `minAmplitude` (lọc rung nhỏ bằng ngưỡng trễ). */
function countSwings(values: readonly number[], minAmplitude: number): number {
  let swings = 0;
  let extreme = values[0];
  let direction = 0;
  if (extreme === undefined) {
    return 0;
  }
  for (const value of values) {
    if (direction >= 0 && value - extreme <= -minAmplitude) {
      if (direction !== 0) {
        swings += 1;
      }
      direction = -1;
      extreme = value;
    } else if (direction <= 0 && value - extreme >= minAmplitude) {
      if (direction !== 0) {
        swings += 1;
      }
      direction = 1;
      extreme = value;
    } else if (
      (direction >= 0 && value > extreme) ||
      (direction <= 0 && value < extreme)
    ) {
      extreme = value;
    }
  }
  return swings;
}

function range(values: readonly number[]): number {
  return values.length === 0 ? 0 : Math.max(...values) - Math.min(...values);
}

function detectStill(
  series: readonly Series[],
  tolerance: GestureTolerance
): MotionEvent | null {
  if (
    series.length < tolerance.minWindowFrames ||
    spanMs(series) < tolerance.windowMs * 0.6
  ) {
    return null;
  }
  const torso = series[0]?.body.torso ?? 1;
  // Đứng phải loại trừ ngồi: sau `relaxTolerance` ngưỡng ngồi có thể vượt ngưỡng đứng,
  // nên khung nào đã tính là ngồi thì không bao giờ tính là đứng yên.
  const standing = series.every((entry) => {
    const ratio = kneeHipRatio(entry.body);
    return (
      ratio === null ||
      (ratio >= tolerance.standMinKneeHipRatio &&
        ratio > tolerance.sitMaxKneeHipRatio)
    );
  });
  if (!standing) {
    return null;
  }
  const hipX = series.map((entry) => entry.body.hip.x);
  const hipY = series.map((entry) => entry.body.hip.y);
  const drift = Math.max(range(hipX), range(hipY)) / torso;
  if (drift > tolerance.stillMaxDrift) {
    return null;
  }
  const visibility = Math.min(
    ...series.map((entry) => entry.body.trunkVisibility)
  );
  return {
    verb: "pose",
    name: "stand-still",
    confidence:
      clamp01(1 - (drift / tolerance.stillMaxDrift) * 0.5) * visibility,
  };
}

function detectStep(
  series: readonly Series[],
  tolerance: GestureTolerance
): MotionEvent | null {
  if (series.length < tolerance.minWindowFrames) {
    return null;
  }
  const torso = series[0]?.body.torso ?? 1;
  const diffs: number[] = [];
  for (const entry of series) {
    const { leftAnkle, rightAnkle } = entry.body;
    if (leftAnkle && rightAnkle) {
      diffs.push((leftAnkle.y - rightAnkle.y) / torso);
    }
  }
  if (diffs.length < tolerance.minWindowFrames) {
    return null;
  }
  const alternations = countSwings(diffs, tolerance.stepMinAmplitude);
  const hipDrift = range(series.map((entry) => entry.body.hip.x)) / torso;
  if (
    alternations < tolerance.stepMinAlternations ||
    hipDrift > tolerance.stepMaxHipDrift
  ) {
    return null;
  }
  const visibility = Math.min(
    ...series.map((entry) => entry.body.trunkVisibility)
  );
  return {
    verb: "step",
    name: "in-place",
    confidence:
      clamp01(0.5 + (alternations - tolerance.stepMinAlternations) * 0.15) *
      visibility,
  };
}

function detectWave(
  series: readonly Series[],
  tolerance: GestureTolerance
): MotionEvent | null {
  if (series.length < tolerance.minWindowFrames) {
    return null;
  }
  let bestSwings = 0;
  let bestVisibility = 0;
  for (const side of ["leftWrist", "rightWrist"] as const) {
    const xs: number[] = [];
    let raisedThroughout = true;
    for (const entry of series) {
      const wrist = entry.body[side];
      const rise = wristRise(entry.body, wrist);
      if (!wrist || rise === null || rise < tolerance.raiseMargin) {
        raisedThroughout = false;
        break;
      }
      xs.push(wrist.x / entry.body.torso);
    }
    if (!raisedThroughout) {
      continue;
    }
    const swings = countSwings(xs, tolerance.waveMinAmplitude);
    if (swings > bestSwings) {
      bestSwings = swings;
      bestVisibility = Math.min(
        ...series.map((entry) => entry.body.trunkVisibility)
      );
    }
  }
  if (bestSwings < tolerance.waveMinSwings) {
    return null;
  }
  return {
    verb: "gesture",
    name: "wave",
    confidence:
      clamp01(0.5 + (bestSwings - tolerance.waveMinSwings) * 0.15) *
      bestVisibility,
  };
}

/**
 * Phân loại trên cửa sổ khung gần nhất: tư thế tĩnh của khung cuối cộng cử chỉ có
 * chuyển động (`stand-still`, `step`, `wave`). `hand-raise` bị bỏ khi đang `wave` để
 * một lần vẫy không phát hai cử chỉ.
 */
export function classifyMotionWindow(
  frames: readonly PoseFrame[],
  tolerance: GestureTolerance
): readonly MotionEvent[] {
  const last = frames.at(-1);
  if (!last) {
    return [];
  }
  const series = bodiesInWindow(frames, tolerance);
  const events: MotionEvent[] = [
    ...classifyStaticPose(last.landmarks, tolerance),
  ];
  const wave = detectWave(series, tolerance);
  const step = detectStep(series, tolerance);
  const still = detectStill(series, tolerance);
  if (wave) {
    return [
      ...events.filter(
        (event) => !(event.verb === "gesture" && event.name === "hand-raise")
      ),
      wave,
    ];
  }
  if (step) {
    events.push(step);
  } else if (still) {
    events.push(still);
  }
  return events;
}
