import type { SensorKind } from "./sensor-consent";

/**
 * Xin quyền của trình duyệt **chỉ sau khi** phụ huynh đã bật cảm biến
 * (`child-safety-privacy`, "Bật lần đầu"). Hàm chỉ kiểm tra quyền: luồng lấy được mở rồi
 * đóng ngay, không đọc khung hình hay mẫu âm thanh nào.
 */

export type SensorPermissionResult =
  | "granted"
  | "denied"
  | "unavailable"
  | "not-enabled";

export interface MediaTrackLike {
  stop(): void;
}

export interface MediaStreamLike {
  getTracks(): readonly MediaTrackLike[];
}

export interface MediaDevicesLike {
  getUserMedia(constraints: {
    readonly video?: boolean;
    readonly audio?: boolean;
  }): Promise<MediaStreamLike>;
}

const DENIED_ERROR_NAMES: readonly string[] = [
  "NotAllowedError",
  "PermissionDeniedError",
  "SecurityError",
];

export async function probeSensorPermission(
  kind: SensorKind,
  parentEnabled: boolean,
  mediaDevices: MediaDevicesLike | null
): Promise<SensorPermissionResult> {
  if (!parentEnabled) {
    return "not-enabled";
  }
  if (!mediaDevices) {
    return "unavailable";
  }
  try {
    const stream = await mediaDevices.getUserMedia(
      kind === "camera" ? { video: true } : { audio: true }
    );
    for (const track of stream.getTracks()) {
      track.stop();
    }
    return "granted";
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    return DENIED_ERROR_NAMES.includes(name) ? "denied" : "unavailable";
  }
}
