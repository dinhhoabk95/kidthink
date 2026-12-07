import {
  type AdaptationAdvice,
  type CameraPermissionState,
  createMotionSession,
  type GestureTolerance,
  type MotionChannelMode,
  type MotionEvent,
  type MotionModeDecision,
  type PoseFrame,
  resolveMotionMode,
  toleranceForProfile,
} from "@mindkid/game-engine/input";
import type { SensorKind } from "~/utils/sensor-consent";
import type {
  MediaDevicesLike,
  MediaStreamLike,
} from "~/utils/sensor-permission";

/**
 * Client quản lý luồng camera + Worker ước lượng tư thế trên thiết bị
 * (`child-safety-privacy` 4.3). Không gửi khung hình, không lưu landmark,
 * chỉ phát `MotionEvent` qua callback.
 */

export interface SensorActiveRegistry {
  registerActive(kind: SensorKind, stop: () => void): () => void;
}

export interface PoseWorkerLike {
  onPoseFrame(listener: (frame: PoseFrame) => void): void;
  onError(listener: () => void): void;
  start(stream: MediaStreamLike): void | Promise<void>;
  terminate(): void;
}

export interface MotionWorkerClientOptions {
  readonly parentEnabled: boolean;
  readonly permission?: CameraPermissionState;
  readonly forceOffscreen?: boolean;
  readonly mediaDevices?: MediaDevicesLike | null;
  readonly registry?: SensorActiveRegistry;
  readonly createWorker: () => PoseWorkerLike;
  readonly tolerance?: GestureTolerance;
  readonly onEvent: (event: MotionEvent) => void;
  readonly onAdvice?: (advice: AdaptationAdvice) => void;
  readonly onModeChange?: (decision: MotionModeDecision) => void;
}

export interface MotionWorkerClient {
  readonly mode: MotionChannelMode;
  readonly decision: MotionModeDecision;
  readonly stop: () => void;
  readonly bufferedFrameCount: () => number;
}

const DENIED_ERROR_NAMES: readonly string[] = [
  "NotAllowedError",
  "PermissionDeniedError",
  "SecurityError",
];

function isDeniedError(
  error: Error | object | string | number | boolean | null | undefined
): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  return DENIED_ERROR_NAMES.includes(error.name);
}

function stopMediaStream(stream: MediaStreamLike): void {
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export function browserMediaDevices(): MediaDevicesLike | null {
  if (typeof navigator === "undefined") {
    return null;
  }
  return navigator.mediaDevices ?? null;
}

function offscreenClient(
  decision: MotionModeDecision,
  stop: () => void = () => undefined,
  bufferedFrameCount: () => number = () => 0
): MotionWorkerClient {
  return {
    mode: "offscreen",
    decision,
    stop,
    bufferedFrameCount,
  };
}

export async function startMotionWorkerClient(
  options: MotionWorkerClientOptions
): Promise<MotionWorkerClient> {
  const initialDecision = resolveMotionMode({
    parentEnabled: options.parentEnabled,
    permission: options.permission ?? "prompt",
    forceOffscreen: options.forceOffscreen,
  });

  if (initialDecision.mode === "offscreen") {
    options.onModeChange?.(initialDecision);
    return offscreenClient(initialDecision);
  }

  const mediaDevices =
    options.mediaDevices === undefined
      ? browserMediaDevices()
      : options.mediaDevices;

  if (!mediaDevices) {
    const unavailableDecision = resolveMotionMode({
      parentEnabled: options.parentEnabled,
      permission: "unavailable",
      forceOffscreen: options.forceOffscreen,
    });
    options.onModeChange?.(unavailableDecision);
    return offscreenClient(unavailableDecision);
  }

  const tolerance = options.tolerance ?? toleranceForProfile("young-preschool");
  const session = createMotionSession(tolerance, {
    onEvent: options.onEvent,
    onAdvice: options.onAdvice,
  });

  let stopped = false;
  let activeStream: MediaStreamLike | null = null;
  let worker: PoseWorkerLike | null = null;
  let unregister: (() => void) | null = null;

  function stop(): void {
    if (stopped) {
      return;
    }
    stopped = true;
    unregister?.();
    unregister = null;
    session.stop();
    if (worker) {
      try {
        worker.terminate();
      } catch {
        // Bỏ qua lỗi dọn worker khi tắt.
      }
      worker = null;
    }
    if (activeStream) {
      stopMediaStream(activeStream);
      activeStream = null;
    }
  }

  unregister = options.registry?.registerActive("camera", stop) ?? null;

  let stream: MediaStreamLike;
  try {
    stream = await mediaDevices.getUserMedia({ video: true });
  } catch (error) {
    const permission: CameraPermissionState = isDeniedError(
      error instanceof Error ? error : null
    )
      ? "denied"
      : "unavailable";
    const fallbackDecision = resolveMotionMode({
      parentEnabled: options.parentEnabled,
      permission,
      forceOffscreen: options.forceOffscreen,
    });
    stop();
    options.onModeChange?.(fallbackDecision);
    return offscreenClient(fallbackDecision, stop, () =>
      session.bufferedFrameCount()
    );
  }

  // Luồng mở muộn sau khi đã dừng (ví dụ phụ huynh vừa tắt cảm biến): đóng ngay.
  if (stopped) {
    stopMediaStream(stream);
    const revokedDecision = resolveMotionMode({
      parentEnabled: false,
      permission: "prompt",
      forceOffscreen: options.forceOffscreen,
    });
    return offscreenClient(revokedDecision, stop, () =>
      session.bufferedFrameCount()
    );
  }

  activeStream = stream;

  try {
    const createdWorker = options.createWorker();
    worker = createdWorker;
    createdWorker.onPoseFrame((frame) => {
      if (stopped) {
        return;
      }
      session.feed(frame);
    });
    createdWorker.onError(() => {
      if (stopped) {
        return;
      }
      const errorDecision = resolveMotionMode({
        parentEnabled: options.parentEnabled,
        permission: "unavailable",
        forceOffscreen: options.forceOffscreen,
      });
      stop();
      options.onModeChange?.(errorDecision);
    });
    await createdWorker.start(stream);
  } catch {
    const errorDecision = resolveMotionMode({
      parentEnabled: options.parentEnabled,
      permission: "unavailable",
      forceOffscreen: options.forceOffscreen,
    });
    stop();
    options.onModeChange?.(errorDecision);
    return offscreenClient(errorDecision, stop, () =>
      session.bufferedFrameCount()
    );
  }

  if (stopped) {
    stopMediaStream(stream);
    const revokedDecision = resolveMotionMode({
      parentEnabled: false,
      permission: "prompt",
      forceOffscreen: options.forceOffscreen,
    });
    return offscreenClient(revokedDecision, stop, () =>
      session.bufferedFrameCount()
    );
  }

  const cameraDecision = resolveMotionMode({
    parentEnabled: options.parentEnabled,
    permission: "granted",
    forceOffscreen: options.forceOffscreen,
  });
  options.onModeChange?.(cameraDecision);

  return {
    mode: "camera",
    decision: cameraDecision,
    stop,
    bufferedFrameCount: () => session.bufferedFrameCount(),
  };
}
