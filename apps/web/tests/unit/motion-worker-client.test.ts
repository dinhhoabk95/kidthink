import {
  type MotionEvent,
  POSE_LANDMARK,
  type PoseFrame,
  type PoseLandmark,
} from "@mindkid/game-engine/input";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetSensorConsentForTests,
  useSensorConsent,
} from "~/composables/use-sensor-consent";
import {
  type PoseWorkerLike,
  startMotionWorkerClient,
} from "~/utils/motion-worker-client";
import type {
  MediaDevicesLike,
  MediaStreamLike,
} from "~/utils/sensor-permission";

function armsUpLandmarks(): readonly PoseLandmark[] {
  const points: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 0.95,
  }));
  points[POSE_LANDMARK.leftShoulder] = { x: 0.4, y: 0.4, visibility: 0.95 };
  points[POSE_LANDMARK.rightShoulder] = { x: 0.6, y: 0.4, visibility: 0.95 };
  points[POSE_LANDMARK.leftHip] = { x: 0.4, y: 0.7, visibility: 0.95 };
  points[POSE_LANDMARK.rightHip] = { x: 0.6, y: 0.7, visibility: 0.95 };
  points[POSE_LANDMARK.leftKnee] = { x: 0.4, y: 0.95, visibility: 0.95 };
  points[POSE_LANDMARK.rightKnee] = { x: 0.6, y: 0.95, visibility: 0.95 };
  points[POSE_LANDMARK.leftWrist] = { x: 0.35, y: 0.1, visibility: 0.95 };
  points[POSE_LANDMARK.rightWrist] = { x: 0.65, y: 0.1, visibility: 0.95 };
  return points;
}

interface FakeWorkerHarness {
  readonly worker: PoseWorkerLike;
  readonly emitFrame: (frame: PoseFrame) => void;
  readonly emitError: () => void;
  readonly terminate: ReturnType<typeof vi.fn>;
  readonly start: ReturnType<typeof vi.fn>;
}

function createFakeWorker(): FakeWorkerHarness {
  let frameListener: ((frame: PoseFrame) => void) | null = null;
  let errorListener: (() => void) | null = null;
  const terminate = vi.fn();
  const start = vi.fn();

  const worker: PoseWorkerLike = {
    onPoseFrame(listener) {
      frameListener = listener;
    },
    onError(listener) {
      errorListener = listener;
    },
    start,
    terminate,
  };

  return {
    worker,
    emitFrame: (frame) => frameListener?.(frame),
    emitError: () => errorListener?.(),
    terminate,
    start,
  };
}

describe("motion-worker-client (child-safety-privacy 4.3)", () => {
  beforeEach(() => {
    resetSensorConsentForTests();
  });

  it("(a) từ chối camera -> chuyển êm sang chế độ offscreen, không ném lỗi", async () => {
    const onModeChange = vi.fn();
    const createWorker = vi.fn(() => createFakeWorker().worker);
    const mediaDevices: MediaDevicesLike = {
      getUserMedia: vi
        .fn()
        .mockRejectedValue(
          Object.assign(new Error("denied"), { name: "NotAllowedError" })
        ),
    };

    const client = await startMotionWorkerClient({
      parentEnabled: true,
      mediaDevices,
      createWorker,
      onEvent: vi.fn(),
      onModeChange,
    });

    expect(client.mode).toBe("offscreen");
    expect(client.decision).toEqual({
      mode: "offscreen",
      reason: "permission-denied",
      mayRequestPermission: false,
    });
    expect(createWorker).not.toHaveBeenCalled();
    expect(onModeChange).toHaveBeenCalledWith(client.decision);
  });

  it("(a2) lỗi khởi tạo worker -> dừng track và chuyển êm sang offscreen", async () => {
    const trackStop = vi.fn();
    const mediaDevices: MediaDevicesLike = {
      getUserMedia: vi.fn().mockResolvedValue({
        getTracks: () => [{ stop: trackStop }],
      }),
    };

    const client = await startMotionWorkerClient({
      parentEnabled: true,
      mediaDevices,
      createWorker: () => {
        throw new Error("wasm load failed");
      },
      onEvent: vi.fn(),
    });

    expect(client.mode).toBe("offscreen");
    expect(client.decision.reason).toBe("no-camera");
    expect(trackStop).toHaveBeenCalledTimes(1);
  });

  it("(b) phụ huynh thu hồi consent -> mọi track dừng ngay, worker tắt và bộ đệm bị xoá", async () => {
    const consentApi = useSensorConsent();
    const trackStopA = vi.fn();
    const trackStopB = vi.fn();
    const fake = createFakeWorker();
    const events: MotionEvent[] = [];

    const mediaDevices: MediaDevicesLike = {
      getUserMedia: vi.fn().mockResolvedValue({
        getTracks: () => [{ stop: trackStopA }, { stop: trackStopB }],
      }),
    };

    const client = await startMotionWorkerClient({
      parentEnabled: true,
      mediaDevices,
      registry: consentApi,
      createWorker: () => fake.worker,
      onEvent: (event) => events.push(event),
    });

    expect(client.mode).toBe("camera");
    expect(consentApi.activeKinds.value).toContain("camera");

    fake.emitFrame({ timestampMs: 100, landmarks: armsUpLandmarks() });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ verb: "pose", name: "arms-up" });
    expect(client.bufferedFrameCount()).toBe(1);

    // Phụ huynh tắt cảm biến -> track.stop() chạy NGAY LẬP TỨC và bộ đệm bị xoá.
    consentApi.disable("camera");

    expect(trackStopA).toHaveBeenCalledTimes(1);
    expect(trackStopB).toHaveBeenCalledTimes(1);
    expect(fake.terminate).toHaveBeenCalledTimes(1);
    expect(client.bufferedFrameCount()).toBe(0);
    expect(consentApi.activeKinds.value).not.toContain("camera");

    // Khung hình gửi thêm sau khi thu hồi không phát sự kiện.
    fake.emitFrame({ timestampMs: 1200, landmarks: armsUpLandmarks() });
    expect(events).toHaveLength(1);
  });

  it("(c) luồng mở muộn sau khi đã dừng -> tự đóng ngay mọi track", async () => {
    const consentApi = useSensorConsent();
    const lateTrackStop = vi.fn();
    let resolveStream!: (stream: MediaStreamLike) => void;
    const pendingStream = new Promise<MediaStreamLike>((resolve) => {
      resolveStream = resolve;
    });

    const mediaDevices: MediaDevicesLike = {
      getUserMedia: vi.fn().mockReturnValue(pendingStream),
    };
    const createWorker = vi.fn(() => createFakeWorker().worker);

    const clientPromise = startMotionWorkerClient({
      parentEnabled: true,
      mediaDevices,
      registry: consentApi,
      createWorker,
      onEvent: vi.fn(),
    });

    // Phụ huynh tắt cảm biến trước khi getUserMedia kịp resolve.
    consentApi.disable("camera");

    // Sau đó getUserMedia mới resolve.
    resolveStream({
      getTracks: () => [{ stop: lateTrackStop }],
    });

    const client = await clientPromise;
    expect(lateTrackStop).toHaveBeenCalledTimes(1);
    expect(createWorker).not.toHaveBeenCalled();
    expect(client.mode).toBe("offscreen");
    expect(client.bufferedFrameCount()).toBe(0);
  });
});
