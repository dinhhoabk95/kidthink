/**
 * Đồng ý dùng cảm biến (change `child-safety-privacy`, `BR-CDC-16` điều kiện (a)/(d)).
 *
 * Camera và micro **mặc định tắt**. Trạng thái bật nằm trên **thiết bị này**
 * (`localStorage`), không gửi lên máy chủ: đây là quyền theo trình duyệt/thiết bị nên
 * một thiết bị khác của gia đình vẫn tắt cho tới khi phụ huynh bật ở đó. Module thuần,
 * không đụng mạng; `storage` được tiêm vào để kiểm thử.
 */

export const SENSOR_KINDS = ["camera", "microphone"] as const;
export type SensorKind = (typeof SENSOR_KINDS)[number];

export const SENSOR_CONSENT_STORAGE_KEY = "mindkid.sensor-consent.v1";

export interface SensorConsent {
  readonly camera: boolean;
  readonly microphone: boolean;
}

export const DEFAULT_SENSOR_CONSENT: SensorConsent = {
  camera: false,
  microphone: false,
};

export interface SensorConsentStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface StoredConsent {
  readonly camera?: boolean;
  readonly microphone?: boolean;
}

function isStoredConsent(value: object | null): value is StoredConsent {
  return value !== null && !Array.isArray(value);
}

/** Dữ liệu hỏng hoặc thiếu thì coi là tắt: không bao giờ mặc định bật. */
export function readSensorConsent(
  storage: SensorConsentStorage | null
): SensorConsent {
  if (!storage) {
    return DEFAULT_SENSOR_CONSENT;
  }
  try {
    const raw = storage.getItem(SENSOR_CONSENT_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_SENSOR_CONSENT;
    }
    const parsed: object | null = JSON.parse(raw);
    if (!isStoredConsent(parsed)) {
      return DEFAULT_SENSOR_CONSENT;
    }
    return {
      camera: parsed.camera === true,
      microphone: parsed.microphone === true,
    };
  } catch {
    return DEFAULT_SENSOR_CONSENT;
  }
}

/** Trả về trạng thái sau khi ghi; ghi lỗi (đầy bộ nhớ, chế độ riêng tư) coi như tắt. */
export function writeSensorConsent(
  storage: SensorConsentStorage | null,
  consent: SensorConsent
): SensorConsent {
  if (!storage) {
    return DEFAULT_SENSOR_CONSENT;
  }
  try {
    if (consent.camera || consent.microphone) {
      storage.setItem(SENSOR_CONSENT_STORAGE_KEY, JSON.stringify(consent));
    } else {
      storage.removeItem(SENSOR_CONSENT_STORAGE_KEY);
    }
    return consent;
  } catch {
    return DEFAULT_SENSOR_CONSENT;
  }
}

export function withSensor(
  consent: SensorConsent,
  kind: SensorKind,
  enabled: boolean
): SensorConsent {
  return { ...consent, [kind]: enabled };
}

export const SENSOR_LABELS: Readonly<
  Record<SensorKind, { readonly title: string; readonly description: string }>
> = {
  camera: {
    title: "Camera",
    description:
      "Cho bé chơi trò vận động (giơ tay, ngồi xuống, bước tại chỗ). Hình ảnh chỉ được xử lý ngay trên thiết bị này rồi bỏ đi, không gửi đi đâu và không lưu lại.",
  },
  microphone: {
    title: "Micro",
    description:
      "Cho bé luyện nghe và nói theo. Âm thanh chỉ dùng để biết bé đang nói, không ghi âm, không gửi đi và không lưu lại.",
  },
};
