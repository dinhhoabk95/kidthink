import {
  type CameraPermissionState,
  type MotionModeDecision,
  resolveMotionMode,
} from "@mindkid/game-engine/input";
import { type ComputedRef, computed, ref } from "vue";
import {
  DEFAULT_SENSOR_CONSENT,
  readSensorConsent,
  SENSOR_CONSENT_STORAGE_KEY,
  SENSOR_KINDS,
  type SensorConsent,
  type SensorConsentStorage,
  type SensorKind,
  withSensor,
  writeSensorConsent,
} from "~/utils/sensor-consent";
import {
  type MediaDevicesLike,
  probeSensorPermission,
  type SensorPermissionResult,
} from "~/utils/sensor-permission";

/**
 * Kho trạng thái cảm biến của thiết bị (child-safety-privacy): đồng ý của phụ huynh,
 * cảm biến nào đang chạy và cách dừng nó. Mọi thứ nằm trong bộ nhớ trình duyệt; không
 * có đường mạng (cổng `sensor-upload` quét file này).
 *
 * Module-level vì đồng ý là trạng thái của **thiết bị**, dùng chung giữa trang cài đặt,
 * dấu hiệu "đang dùng cảm biến" và hoạt động chơi. Máy chủ chỉ thấy giá trị mặc định
 * (tắt), không bao giờ ghi vào đây.
 */

const consentState = ref<SensorConsent>(DEFAULT_SENSOR_CONSENT);
const permissionState = ref<Record<SensorKind, CameraPermissionState>>({
  camera: "prompt",
  microphone: "prompt",
});
const activeStops = ref<Record<SensorKind, readonly (() => void)[]>>({
  camera: [],
  microphone: [],
});
const forceOffscreen = ref(false);
let storageListenerAttached = false;

function browserStorage(): SensorConsentStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function browserMediaDevices(): MediaDevicesLike | null {
  if (typeof navigator === "undefined") {
    return null;
  }
  return navigator.mediaDevices ?? null;
}

function toMotionPermission(
  result: SensorPermissionResult
): CameraPermissionState {
  switch (result) {
    case "granted":
      return "granted";
    case "denied":
      return "denied";
    case "unavailable":
      return "unavailable";
    case "not-enabled":
      return "prompt";
    default: {
      const exhaustive: never = result;
      return exhaustive;
    }
  }
}

export interface SensorConsentApi {
  readonly consent: ComputedRef<SensorConsent>;
  readonly activeKinds: ComputedRef<readonly SensorKind[]>;
  readonly cameraChannel: ComputedRef<MotionModeDecision>;
  load(): void;
  /** Chỉ gọi sau khi phụ huynh đã qua cổng phụ huynh. */
  enable(kind: SensorKind): Promise<SensorPermissionResult>;
  /** Tắt ngay: dừng mọi luồng đang chạy của loại này trước, rồi mới ghi trạng thái. */
  disable(kind: SensorKind): void;
  disableAll(): void;
  /** Hoạt động đăng ký cách dừng cảm biến; trả về hàm huỷ đăng ký. */
  registerActive(kind: SensorKind, stop: () => void): () => void;
  setForceOffscreen(value: boolean): void;
}

function stopAll(kind: SensorKind): void {
  const stops = activeStops.value[kind];
  activeStops.value = { ...activeStops.value, [kind]: [] };
  for (const stop of stops) {
    stop();
  }
}

/**
 * Phụ huynh tắt ở tab khác (cùng thiết bị): đọc lại đồng ý và dừng ngay cảm biến vừa
 * bị tắt ở tab này. Sự kiện `storage` chỉ bắn ở các tab **khác** tab đã ghi.
 */
function syncFromOtherTab(event: StorageEvent): void {
  if (event.key !== null && event.key !== SENSOR_CONSENT_STORAGE_KEY) {
    return;
  }
  const next = readSensorConsent(browserStorage());
  for (const kind of SENSOR_KINDS) {
    if (!next[kind]) {
      stopAll(kind);
    }
  }
  consentState.value = next;
}

function attachStorageListener(): void {
  if (storageListenerAttached || typeof window === "undefined") {
    return;
  }
  window.addEventListener("storage", syncFromOtherTab);
  storageListenerAttached = true;
}

export function useSensorConsent(): SensorConsentApi {
  function persist(next: SensorConsent): void {
    consentState.value = writeSensorConsent(browserStorage(), next);
  }

  const activeKinds = computed<readonly SensorKind[]>(() =>
    SENSOR_KINDS.filter((kind) => activeStops.value[kind].length > 0)
  );

  const cameraChannel = computed<MotionModeDecision>(() =>
    resolveMotionMode({
      parentEnabled: consentState.value.camera,
      permission: permissionState.value.camera,
      forceOffscreen: forceOffscreen.value,
    })
  );

  return {
    consent: computed(() => consentState.value),
    activeKinds,
    cameraChannel,
    load() {
      consentState.value = readSensorConsent(browserStorage());
      attachStorageListener();
    },
    async enable(kind) {
      persist(withSensor(consentState.value, kind, true));
      const result = await probeSensorPermission(
        kind,
        consentState.value[kind],
        browserMediaDevices()
      );
      permissionState.value = {
        ...permissionState.value,
        [kind]: toMotionPermission(result),
      };
      return result;
    },
    disable(kind) {
      stopAll(kind);
      persist(withSensor(consentState.value, kind, false));
    },
    disableAll() {
      for (const kind of SENSOR_KINDS) {
        stopAll(kind);
      }
      persist(DEFAULT_SENSOR_CONSENT);
    },
    registerActive(kind, stop) {
      activeStops.value = {
        ...activeStops.value,
        [kind]: [...activeStops.value[kind], stop],
      };
      return () => {
        activeStops.value = {
          ...activeStops.value,
          [kind]: activeStops.value[kind].filter((entry) => entry !== stop),
        };
      };
    },
    setForceOffscreen(value) {
      forceOffscreen.value = value;
    },
  };
}

/** Chỉ dùng trong kiểm thử: trả kho về trạng thái ban đầu. */
export function resetSensorConsentForTests(): void {
  consentState.value = DEFAULT_SENSOR_CONSENT;
  permissionState.value = { camera: "prompt", microphone: "prompt" };
  activeStops.value = { camera: [], microphone: [] };
  forceOffscreen.value = false;
  if (storageListenerAttached && typeof window !== "undefined") {
    window.removeEventListener("storage", syncFromOtherTab);
  }
  storageListenerAttached = false;
}
