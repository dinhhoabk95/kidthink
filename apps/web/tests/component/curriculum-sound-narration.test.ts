// @vitest-environment happy-dom
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  playActivityAudioWithFallback,
  resetCurriculumAudioContext,
  stopActivityAudio,
} from "~/utils/curriculum-sound";

let oscillatorCount = 0;

class MockOscillator {
  type: OscillatorType = "sine";
  frequency = { setValueAtTime: vi.fn() };
  connect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
}

class MockGain {
  gain = {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
  connect = vi.fn();
}

class MockAudioContext {
  state: AudioContextState = "running";
  currentTime = 0;
  destination = {};
  resume = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);
  createOscillator(): MockOscillator {
    oscillatorCount += 1;
    return new MockOscillator();
  }
  createGain(): MockGain {
    return new MockGain();
  }
}

interface PendingPlay {
  readonly reject: (reason: Error) => void;
}

function stubAudio(): PendingPlay[] {
  const pending: PendingPlay[] = [];
  vi.stubGlobal(
    "Audio",
    class {
      addEventListener = vi.fn();
      pause = vi.fn();
      play = (): Promise<void> =>
        new Promise<void>((_resolve, reject) => {
          pending.push({ reject });
        });
    }
  );
  return pending;
}

describe("Giọng đọc: dừng chủ động không phát chuông fallback", () => {
  beforeEach(() => {
    oscillatorCount = 0;
    resetCurriculumAudioContext();
    vi.stubGlobal("AudioContext", MockAudioContext);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetCurriculumAudioContext();
  });

  it("play() bị AbortError sau stopActivityAudio() thì không phát fallback", async () => {
    const pending = stubAudio();
    playActivityAudioWithFallback("curriculum/story/a.mp3", "chime-soft");
    stopActivityAudio();
    pending[0]?.reject(new DOMException("interrupted", "AbortError"));
    await flushPromises();
    expect(oscillatorCount).toBe(0);
  });

  it("clip cũ bị clip mới thay thế rồi bị từ chối thì không phát fallback", async () => {
    const pending = stubAudio();
    playActivityAudioWithFallback("curriculum/story/a.mp3", "chime-soft");
    playActivityAudioWithFallback("curriculum/story/b.mp3", "chime-soft");
    pending[0]?.reject(new Error("interrupted by new clip"));
    await flushPromises();
    expect(oscillatorCount).toBe(0);
  });

  it("lỗi thật trên clip hiện tại (NotAllowedError) vẫn phát fallback", async () => {
    const pending = stubAudio();
    playActivityAudioWithFallback("curriculum/story/a.mp3", "chime-soft");
    pending[0]?.reject(new DOMException("blocked", "NotAllowedError"));
    await flushPromises();
    expect(oscillatorCount).toBeGreaterThan(0);
  });
});
