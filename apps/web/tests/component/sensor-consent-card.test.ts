// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SensorActiveIndicator from "~/components/sensor-active-indicator.vue";
import SensorConsentCard from "~/components/sensor-consent-card.vue";
import { resetActiveParentGateModal } from "~/composables/play/parent-gate-state";
import {
  resetSensorConsentForTests,
  useSensorConsent,
} from "~/composables/use-sensor-consent";
import { SENSOR_CONSENT_STORAGE_KEY } from "~/utils/sensor-consent";

vi.mock("~/composables/use-csrf-fetch", () => ({
  useCsrfHeaders: () => ({ headers: () => ({ "x-csrf-token": "t" }) }),
}));

const CHALLENGE_REGEX = /(\d+)\s*[x×*]\s*(\d+)/;
const WHITESPACE_REGEX = /\s+/g;

interface FakeTrack {
  stop: ReturnType<typeof vi.fn>;
}

const trackStop = vi.fn();
const getUserMedia = vi.fn();
const fetchSpy = vi.fn();
const beaconSpy = vi.fn();

const stubs = { UIcon: true };
let wrapper: VueWrapper | null = null;

function mountCard(): VueWrapper {
  wrapper = mount(SensorConsentCard, {
    attachTo: document.body,
    global: { stubs },
  });
  return wrapper;
}

async function passParentGate(card: VueWrapper): Promise<void> {
  await flushPromises();
  const text = document.body.textContent?.replace(WHITESPACE_REGEX, " ") ?? "";
  const match = CHALLENGE_REGEX.exec(text);
  expect(match, `không thấy đố toán: ${text}`).not.toBeNull();
  const answer = Number(match?.[1]) * Number(match?.[2]);
  const input = document.body.querySelector<HTMLInputElement>(
    "#parent-gate-answer"
  );
  expect(input).not.toBeNull();
  if (input) {
    input.value = String(answer);
    input.dispatchEvent(new Event("input"));
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter" }));
  }
  await flushPromises();
  await card.vm.$nextTick();
}

describe("Đồng ý camera/micro (child-safety-privacy 3.1)", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetActiveParentGateModal();
    resetSensorConsentForTests();
    trackStop.mockReset();
    getUserMedia.mockReset();
    fetchSpy.mockReset();
    beaconSpy.mockReset();
    getUserMedia.mockResolvedValue({
      getTracks: (): FakeTrack[] => [{ stop: trackStop }],
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: beaconSpy,
    });
    vi.stubGlobal("fetch", fetchSpy);
    vi.stubGlobal("$fetch", fetchSpy);
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("mặc định cả camera và micro tắt, chưa hỏi quyền trình duyệt", async () => {
    const card = mountCard();
    await flushPromises();
    expect(card.get('[data-testid="sensor-status-camera"]').text()).toBe(
      "Đang tắt"
    );
    expect(card.get('[data-testid="sensor-status-microphone"]').text()).toBe(
      "Đang tắt"
    );
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(localStorage.getItem(SENSOR_CONSENT_STORAGE_KEY)).toBeNull();
  });

  it("bấm bật chỉ mở cổng phụ huynh; chưa qua cổng thì không bật và không xin quyền", async () => {
    const card = mountCard();
    await card.get('[data-testid="sensor-toggle-camera"]').trigger("click");
    await flushPromises();
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
    expect(card.get('[data-testid="sensor-status-camera"]').text()).toBe(
      "Đang tắt"
    );
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("huỷ cổng phụ huynh thì vẫn tắt", async () => {
    const card = mountCard();
    await card.get('[data-testid="sensor-toggle-camera"]').trigger("click");
    await flushPromises();
    const cancel = [...document.body.querySelectorAll("button")].find(
      (button) =>
        button.textContent?.includes("Hủy") ||
        button.textContent?.includes("Huỷ")
    );
    cancel?.click();
    await flushPromises();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    expect(card.get('[data-testid="sensor-status-camera"]').text()).toBe(
      "Đang tắt"
    );
  });

  it("qua cổng phụ huynh mới bật, ghi trên thiết bị và chỉ khi đó xin quyền trình duyệt", async () => {
    const card = mountCard();
    await card.get('[data-testid="sensor-toggle-camera"]').trigger("click");
    await passParentGate(card);
    expect(card.get('[data-testid="sensor-status-camera"]').text()).toBe(
      "Đang bật"
    );
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(getUserMedia).toHaveBeenCalledWith({ video: true });
    expect(trackStop).toHaveBeenCalled();
    expect(
      JSON.parse(localStorage.getItem(SENSOR_CONSENT_STORAGE_KEY) ?? "{}")
    ).toEqual({ camera: true, microphone: false });
    expect(useSensorConsent().cameraChannel.value.mode).toBe("camera");
  });

  it("trình duyệt từ chối: giữ đồng ý nhưng chuyển sang kênh thay thế, không báo lỗi cho bé", async () => {
    getUserMedia.mockRejectedValue(
      Object.assign(new Error("denied"), { name: "NotAllowedError" })
    );
    const card = mountCard();
    await card.get('[data-testid="sensor-toggle-camera"]').trigger("click");
    await passParentGate(card);
    expect(card.find('[data-testid="sensor-denied-camera"]').exists()).toBe(
      true
    );
    const channel = useSensorConsent().cameraChannel.value;
    expect(channel.mode).toBe("offscreen");
    expect(channel.reason).toBe("permission-denied");
  });

  it("tắt trong cài đặt: không cần cổng, dừng luồng đang chạy ngay và chuyển sang offscreen", async () => {
    const card = mountCard();
    await card.get('[data-testid="sensor-toggle-camera"]').trigger("click");
    await passParentGate(card);
    const stopCamera = vi.fn();
    useSensorConsent().registerActive("camera", stopCamera);

    await card.get('[data-testid="sensor-toggle-camera"]').trigger("click");
    await flushPromises();

    expect(stopCamera).toHaveBeenCalledTimes(1);
    expect(card.get('[data-testid="sensor-status-camera"]').text()).toBe(
      "Đang tắt"
    );
    expect(localStorage.getItem(SENSOR_CONSENT_STORAGE_KEY)).toBeNull();
    const channel = useSensorConsent().cameraChannel.value;
    expect(channel.mode).toBe("offscreen");
    expect(channel.reason).toBe("parent-has-not-enabled");
  });

  it("không có yêu cầu mạng nào trong cả luồng bật rồi tắt", async () => {
    const card = mountCard();
    await card.get('[data-testid="sensor-toggle-microphone"]').trigger("click");
    await passParentGate(card);
    await card.get('[data-testid="sensor-toggle-microphone"]').trigger("click");
    await flushPromises();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(beaconSpy).not.toHaveBeenCalled();
  });

  it("tải lại trang giữ nguyên trạng thái đã bật trên thiết bị", async () => {
    localStorage.setItem(
      SENSOR_CONSENT_STORAGE_KEY,
      JSON.stringify({ camera: true, microphone: false })
    );
    const card = mountCard();
    await flushPromises();
    expect(card.get('[data-testid="sensor-status-camera"]').text()).toBe(
      "Đang bật"
    );
    expect(card.get('[data-testid="sensor-status-microphone"]').text()).toBe(
      "Đang tắt"
    );
  });

  it("dữ liệu lưu hỏng thì coi là tắt", async () => {
    localStorage.setItem(SENSOR_CONSENT_STORAGE_KEY, "{không-phải-json");
    const card = mountCard();
    await flushPromises();
    expect(card.get('[data-testid="sensor-status-camera"]').text()).toBe(
      "Đang tắt"
    );
  });

  it("dù vừa qua cổng phụ huynh khác (< 5 phút), bật camera vẫn bắt giải câu đố mới (requireFresh)", async () => {
    sessionStorage.setItem(
      "pg_client_trusted_until",
      String(Date.now() + 5 * 60 * 1000)
    );

    const card = mountCard();
    await card.get('[data-testid="sensor-toggle-camera"]').trigger("click");
    await flushPromises();

    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
    expect(card.get('[data-testid="sensor-status-camera"]').text()).toBe(
      "Đang tắt"
    );
    expect(getUserMedia).not.toHaveBeenCalled();

    await passParentGate(card);
    expect(card.get('[data-testid="sensor-status-camera"]').text()).toBe(
      "Đang bật"
    );
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });
});

describe("Dấu hiệu đang dùng cảm biến", () => {
  beforeEach(() => {
    localStorage.clear();
    resetSensorConsentForTests();
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
  });

  it("không hiện khi không có cảm biến nào chạy", () => {
    wrapper = mount(SensorActiveIndicator, { global: { stubs } });
    expect(
      wrapper.find('[data-testid="sensor-active-indicator"]').exists()
    ).toBe(false);
  });

  it("hiện tên cảm biến đang chạy kèm nút tắt ngay; bấm là dừng và tắt đồng ý", async () => {
    const sensors = useSensorConsent();
    localStorage.setItem(
      SENSOR_CONSENT_STORAGE_KEY,
      JSON.stringify({ camera: true, microphone: false })
    );
    sensors.load();
    const stop = vi.fn();
    sensors.registerActive("camera", stop);
    wrapper = mount(SensorActiveIndicator, { global: { stubs } });
    expect(
      wrapper.get('[data-testid="sensor-active-indicator"]').text()
    ).toContain("Camera đang bật");
    await wrapper.get('[data-testid="sensor-indicator-stop"]').trigger("click");
    expect(stop).toHaveBeenCalledTimes(1);
    expect(sensors.consent.value.camera).toBe(false);
    expect(sensors.cameraChannel.value.mode).toBe("offscreen");
    expect(
      wrapper.find('[data-testid="sensor-active-indicator"]').exists()
    ).toBe(false);
  });

  it("phụ huynh tắt ở tab khác: tab đang chơi dừng micro ngay và đồng ý về tắt", () => {
    const sensors = useSensorConsent();
    localStorage.setItem(
      SENSOR_CONSENT_STORAGE_KEY,
      JSON.stringify({ camera: false, microphone: true })
    );
    sensors.load();
    const stop = vi.fn();
    sensors.registerActive("microphone", stop);

    localStorage.removeItem(SENSOR_CONSENT_STORAGE_KEY);
    window.dispatchEvent(
      new StorageEvent("storage", { key: SENSOR_CONSENT_STORAGE_KEY })
    );

    expect(stop).toHaveBeenCalledTimes(1);
    expect(sensors.consent.value.microphone).toBe(false);
    expect(sensors.activeKinds.value).toEqual([]);
  });

  it("ca âm: khoá localStorage khác không dừng cảm biến", () => {
    const sensors = useSensorConsent();
    localStorage.setItem(
      SENSOR_CONSENT_STORAGE_KEY,
      JSON.stringify({ camera: false, microphone: true })
    );
    sensors.load();
    const stop = vi.fn();
    sensors.registerActive("microphone", stop);
    window.dispatchEvent(new StorageEvent("storage", { key: "other-key" }));
    expect(stop).not.toHaveBeenCalled();
    expect(sensors.consent.value.microphone).toBe(true);
  });

  it("hàm huỷ đăng ký gỡ dấu hiệu khi hoạt động tự dừng", () => {
    const sensors = useSensorConsent();
    const unregister = sensors.registerActive("microphone", vi.fn());
    expect(sensors.activeKinds.value).toEqual(["microphone"]);
    unregister();
    expect(sensors.activeKinds.value).toEqual([]);
  });
});
