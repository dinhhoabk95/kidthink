// @vitest-environment happy-dom
import type { VoicePracticeStep } from "@mindkid/game-engine/input";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetSensorConsentForTests,
  useSensorConsent,
} from "~/composables/use-sensor-consent";
import { SENSOR_CONSENT_STORAGE_KEY } from "~/utils/sensor-consent";

const speakMock = vi.fn();
vi.mock("~/composables/play/use-speech", () => ({
  useSpeech: () => ({ speak: speakMock, cancel: vi.fn() }),
}));

import VoicePracticeCard from "~/components/voice-practice-card.vue";

const STEPS: readonly VoicePracticeStep[] = [
  { id: "ba", text: "ba" },
  { id: "bà", text: "bà" },
];

const ERROR_WORDS = /lỗi|error|thất bại/i;
const SCORE_WORDS = /điểm|score|%/i;
const getUserMedia = vi.fn();
const fetchSpy = vi.fn();
const beaconSpy = vi.fn();
const trackStop = vi.fn();
let wrapper: VueWrapper | null = null;

class FakeAudioContext {
  createAnalyser() {
    return {
      fftSize: 0,
      getFloatTimeDomainData: (buffer: Float32Array) => buffer.fill(0),
    };
  }
  createMediaStreamSource() {
    return { connect: vi.fn(), disconnect: vi.fn() };
  }
  close() {
    return Promise.resolve();
  }
}

function mountCard(): VueWrapper {
  wrapper = mount(VoicePracticeCard, {
    props: { steps: STEPS, listenDelayMs: 0 },
  });
  return wrapper;
}

async function settle(): Promise<void> {
  await flushPromises();
  await new Promise((resolve) => setTimeout(resolve, 5));
  await flushPromises();
}

function enableMicrophoneConsent(): void {
  localStorage.setItem(
    SENSOR_CONSENT_STORAGE_KEY,
    JSON.stringify({ camera: false, microphone: true })
  );
}

describe("Luyện nghe - nói theo (child-safety-privacy 5.1)", () => {
  beforeEach(() => {
    localStorage.clear();
    resetSensorConsentForTests();
    for (const mock of [
      speakMock,
      getUserMedia,
      fetchSpy,
      beaconSpy,
      trackStop,
    ]) {
      mock.mockReset();
    }
    getUserMedia.mockResolvedValue({
      getTracks: () => [{ stop: trackStop }],
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: beaconSpy,
    });
    vi.stubGlobal("AudioContext", FakeAudioContext);
    vi.stubGlobal("fetch", fetchSpy);
    vi.stubGlobal("$fetch", fetchSpy);
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    vi.unstubAllGlobals();
  });

  it("chưa bật micro: không đụng micro, chạy trọn kịch bản nhờ người lớn xác nhận", async () => {
    const card = mountCard();
    await settle();
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(
      card.get('[data-testid="voice-practice"]').attributes("data-mode")
    ).toBe("adult-only");
    expect(speakMock).toHaveBeenCalledWith("ba");
    expect(
      card.get('[data-testid="voice-practice"]').attributes("data-phase")
    ).toBe("confirm");

    await card.get('[data-testid="voice-confirm"]').trigger("click");
    await settle();
    expect(speakMock).toHaveBeenCalledWith("bà");
    await card.get('[data-testid="voice-confirm"]').trigger("click");
    await settle();

    expect(card.find('[data-testid="voice-finished"]').exists()).toBe(true);
    expect(card.emitted("finished")?.[0]).toEqual([["ba", "bà"]]);
  });

  it("micro bị từ chối: chuyển sang người lớn xác nhận mà không báo lỗi cho bé", async () => {
    enableMicrophoneConsent();
    getUserMedia.mockRejectedValue(
      Object.assign(new Error("denied"), { name: "NotAllowedError" })
    );
    const card = mountCard();
    await settle();
    expect(
      card.get('[data-testid="voice-practice"]').attributes("data-mode")
    ).toBe("adult-only");
    expect(card.text()).not.toMatch(ERROR_WORDS);
    await card.get('[data-testid="voice-confirm"]').trigger("click");
    await settle();
    await card.get('[data-testid="voice-confirm"]').trigger("click");
    await settle();
    expect(card.find('[data-testid="voice-finished"]').exists()).toBe(true);
  });

  it("có micro: chạy ở chế độ mức âm lượng, đăng ký dấu hiệu đang dùng micro, không video", async () => {
    enableMicrophoneConsent();
    const card = mountCard();
    await settle();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(
      card.get('[data-testid="voice-practice"]').attributes("data-mode")
    ).toBe("mic-level");
    expect(useSensorConsent().activeKinds.value).toEqual(["microphone"]);
  });

  it("nút tắt ngay dừng micro và luồng vẫn chạy được bằng xác nhận của người lớn", async () => {
    enableMicrophoneConsent();
    const card = mountCard();
    await settle();
    useSensorConsent().disable("microphone");
    await settle();
    expect(trackStop).toHaveBeenCalled();
    expect(useSensorConsent().activeKinds.value).toEqual([]);
    expect(
      card.get('[data-testid="voice-practice"]').attributes("data-mode")
    ).toBe("adult-only");
    await card.get('[data-testid="voice-confirm"]').trigger("click");
    await settle();
    expect(speakMock).toHaveBeenCalledWith("bà");
  });

  it("không hiển thị điểm cho bé, không có yêu cầu mạng, giải phóng micro khi xong", async () => {
    enableMicrophoneConsent();
    const card = mountCard();
    await settle();
    expect(card.text()).not.toMatch(SCORE_WORDS);
    for (const _step of STEPS) {
      await card.get('[data-testid="voice-confirm"]').trigger("click");
      await settle();
    }
    expect(card.find('[data-testid="voice-finished"]').exists()).toBe(true);
    expect(trackStop).toHaveBeenCalled();
    expect(useSensorConsent().activeKinds.value).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(beaconSpy).not.toHaveBeenCalled();
  });

  it("gỡ thẻ khi đang chờ quyền micro: luồng mở muộn bị đóng ngay, không còn dấu hiệu micro", async () => {
    enableMicrophoneConsent();
    let grant: (stream: {
      getTracks: () => { stop: typeof trackStop }[];
    }) => void = () => undefined;
    getUserMedia.mockReturnValue(
      new Promise((resolve) => {
        grant = resolve;
      })
    );
    const card = mountCard();
    await flushPromises();
    card.unmount();
    wrapper = null;
    grant({ getTracks: () => [{ stop: trackStop }] });
    await settle();
    expect(trackStop).toHaveBeenCalled();
    expect(useSensorConsent().activeKinds.value).toEqual([]);
  });

  it("phụ huynh tắt micro khi đang chờ quyền: luồng mở muộn bị đóng, chạy bằng người lớn xác nhận", async () => {
    enableMicrophoneConsent();
    let grant: (stream: {
      getTracks: () => { stop: typeof trackStop }[];
    }) => void = () => undefined;
    getUserMedia.mockReturnValue(
      new Promise((resolve) => {
        grant = resolve;
      })
    );
    const card = mountCard();
    await flushPromises();
    useSensorConsent().disable("microphone");
    grant({ getTracks: () => [{ stop: trackStop }] });
    await settle();
    expect(trackStop).toHaveBeenCalled();
    expect(useSensorConsent().activeKinds.value).toEqual([]);
    expect(
      card.get('[data-testid="voice-practice"]').attributes("data-mode")
    ).toBe("adult-only");
  });

  it("nói lại phát lại giọng mẫu và không ghi nhận bước", async () => {
    const card = mountCard();
    await settle();
    speakMock.mockClear();
    await card.get('[data-testid="voice-retry"]').trigger("click");
    await settle();
    expect(speakMock).toHaveBeenCalledWith("ba");
    expect(card.emitted("finished")).toBeUndefined();
    expect(card.get('[data-testid="voice-progress"]').text()).toContain(
      "Bước 1 / 2"
    );
  });
});
