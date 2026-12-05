import { describe, expect, it } from "vitest";
import {
  classifyMotionWindow,
  classifyStaticPose,
} from "#src/input/motion-gestures";
import {
  GESTURE_TOLERANCE_BY_PROFILE,
  relaxTolerance,
  toleranceForProfile,
} from "#src/input/motion-tolerance";
import type { MotionEvent } from "#src/input/motion-types";
import {
  armsUp,
  buildSkeleton,
  framesOf,
  raisedButSteady,
  rightHandUp,
  sitting,
  standingStill,
  steppingInPlace,
  waving,
} from "./fixtures/pose-fixtures";

const TOLERANCE = toleranceForProfile("young-preschool");

function names(events: readonly MotionEvent[]): string[] {
  return events.map((event) => `${event.verb}:${event.name}`).sort();
}

function lastOf<T>(items: readonly T[]): T {
  const item = items.at(-1);
  if (item === undefined) {
    throw new Error("danh sách rỗng");
  }
  return item;
}

describe("input-motion: bộ phân loại cử chỉ thô", () => {
  it("giơ hai tay -> pose arms-up kèm confidence trong (0,1]", () => {
    const events = classifyStaticPose(armsUp(), TOLERANCE);
    expect(names(events)).toEqual(["pose:arms-up"]);
    const [event] = events;
    expect(event?.confidence).toBeGreaterThan(0.5);
    expect(event?.confidence).toBeLessThanOrEqual(1);
  });

  it("giơ một tay -> gesture hand-raise, không phải arms-up", () => {
    expect(names(classifyStaticPose(rightHandUp(), TOLERANCE))).toEqual([
      "gesture:hand-raise",
    ]);
  });

  it("ngồi xuống -> pose sit-down", () => {
    expect(names(classifyStaticPose(sitting(), TOLERANCE))).toEqual([
      "pose:sit-down",
    ]);
  });

  it("đứng bình thường, tay buông -> không có sự kiện tĩnh nào", () => {
    expect(classifyStaticPose(buildSkeleton(), TOLERANCE)).toEqual([]);
  });

  it("đứng yên trong cửa sổ -> pose stand-still", () => {
    const events = classifyMotionWindow(standingStill(), TOLERANCE);
    expect(names(events)).toEqual(["pose:stand-still"]);
  });

  it("bước tại chỗ -> step in-place, và không bị coi là đứng yên", () => {
    const events = classifyMotionWindow(steppingInPlace(), TOLERANCE);
    expect(names(events)).toEqual(["step:in-place"]);
  });

  it("vẫy tay -> gesture wave, không kèm hand-raise", () => {
    const events = classifyMotionWindow(waving(), TOLERANCE);
    expect(names(events)).toEqual(["gesture:wave"]);
  });

  it("ca âm: giơ tay nhưng đứng im không phải vẫy", () => {
    const events = classifyMotionWindow(raisedButSteady(), TOLERANCE);
    expect(names(events)).toEqual(["gesture:hand-raise", "pose:stand-still"]);
    expect(names(events)).not.toContain("gesture:wave");
  });

  it("ca âm: ngồi xuống không bị nhận là đứng yên", () => {
    const frames = framesOf(14, () => sitting());
    expect(names(classifyMotionWindow(frames, TOLERANCE))).toEqual([
      "pose:sit-down",
    ]);
  });

  it("ca âm: chưa đủ khung trong cửa sổ thì không kết luận chuyển động", () => {
    const events = classifyMotionWindow(steppingInPlace(3), TOLERANCE);
    expect(events).toEqual([]);
  });

  it("ca âm: landmark kém tin cậy hoặc bé đứng quá xa bị bỏ qua", () => {
    const faint = buildSkeleton({ visibility: 0.1 });
    expect(classifyStaticPose(faint, TOLERANCE)).toEqual([]);
    const far = armsUp().map((point) => ({
      ...point,
      x: 0.5 + (point.x - 0.5) * 0.1,
      y: 0.5 + (point.y - 0.5) * 0.1,
    }));
    expect(classifyStaticPose(far, TOLERANCE)).toEqual([]);
    expect(classifyStaticPose([], TOLERANCE)).toEqual([]);
    expect(classifyMotionWindow([], TOLERANCE)).toEqual([]);
  });

  it("dung sai rộng dần theo hồ sơ tuổi: bé nhỏ nhận được cử chỉ nhỏ hơn", () => {
    const smallRaise = buildSkeleton({
      leftWrist: { x: 0.38, y: 0.17 },
      rightWrist: { x: 0.62, y: 0.17 },
    });
    expect(
      names(classifyStaticPose(smallRaise, toleranceForProfile("toddler")))
    ).toEqual(["pose:arms-up"]);
    expect(
      classifyStaticPose(smallRaise, toleranceForProfile("pre-k"))
    ).toEqual([]);
    const profiles = Object.values(GESTURE_TOLERANCE_BY_PROFILE);
    const margins = profiles.map((profile) => profile.raiseMargin);
    expect([...margins].sort((a, b) => a - b)).toEqual(margins);
  });

  it("relaxTolerance nới nhưng không vượt giới hạn cứng", () => {
    let tolerance = toleranceForProfile("pre-k");
    for (let i = 0; i < 20; i += 1) {
      tolerance = relaxTolerance(tolerance);
    }
    expect(tolerance.minVisibility).toBeGreaterThanOrEqual(0.3);
    expect(tolerance.raiseMargin).toBeGreaterThanOrEqual(0.05);
    expect(tolerance.sitMaxKneeHipRatio).toBeLessThanOrEqual(0.75);
    expect(tolerance.stepMinAlternations).toBeGreaterThanOrEqual(2);
  });

  it("ca âm: dung sai đã nới không cho một khung vừa ngồi vừa đứng yên", () => {
    const relaxed = relaxTolerance(toleranceForProfile("toddler"));
    expect(relaxed.sitMaxKneeHipRatio).toBeGreaterThan(
      relaxed.standMinKneeHipRatio
    );
    // Đầu gối thấp hơn hông 0.65 thân: nằm giữa ngưỡng đứng (0.6) và ngưỡng ngồi đã nới (0.7).
    const halfCrouch = framesOf(14, () => buildSkeleton({ kneeY: 0.53 }));
    const result = names(classifyMotionWindow(halfCrouch, relaxed));
    expect(result).toContain("pose:sit-down");
    expect(result).not.toContain("pose:stand-still");
  });

  it("khung cuối quyết định tư thế tĩnh của cửa sổ", () => {
    const frames = [...standingStill(8), ...framesOf(1, () => armsUp())];
    const shifted = frames.map((frame, index) => ({
      ...frame,
      timestampMs: index * 150,
    }));
    expect(
      names(classifyMotionWindow(shifted, TOLERANCE)).includes("pose:arms-up")
    ).toBe(true);
    expect(lastOf(shifted).landmarks.length).toBe(33);
  });
});
