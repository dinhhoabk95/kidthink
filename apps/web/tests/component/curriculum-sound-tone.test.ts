// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  pentatonicFrequencyHz,
  playActivityAudioWithFallback,
  playCurriculumCue,
  playCurriculumTone,
  playSpokenText,
  preloadSpeechVoices,
  resetCurriculumAudioContext,
} from "~/utils/curriculum-sound";

const frequencies: number[] = [];

class MockOscillator {
  type: OscillatorType = "sine";
  frequency = {
    setValueAtTime: (value: number): void => {
      frequencies.push(value);
    },
  };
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
    return new MockOscillator();
  }
  createGain(): MockGain {
    return new MockGain();
  }
}

describe("pentatonicFrequencyHz", () => {
  it("trả tần số đúng cho ngũ cung đô-rê-mi-sol-la ở quãng 4 và 5", () => {
    expect(pentatonicFrequencyHz("do", 4)).toBeCloseTo(261.63, 1);
    expect(pentatonicFrequencyHz("re", 4)).toBeCloseTo(293.66, 1);
    expect(pentatonicFrequencyHz("mi", 4)).toBeCloseTo(329.63, 1);
    expect(pentatonicFrequencyHz("sol", 4)).toBeCloseTo(392, 1);
    expect(pentatonicFrequencyHz("la", 4)).toBeCloseTo(440, 1);
    expect(pentatonicFrequencyHz("do", 5)).toBeCloseTo(523.25, 1);
  });
});

describe("playCurriculumTone / playSpokenText", () => {
  beforeEach(() => {
    frequencies.length = 0;
    resetCurriculumAudioContext();
    vi.stubGlobal("AudioContext", MockAudioContext);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetCurriculumAudioContext();
  });

  it("playCurriculumTone phát đúng tần số bằng WebAudio", () => {
    expect(playCurriculumTone(440)).toBe(true);
    expect(frequencies).toEqual([440]);
  });

  it("playCurriculumTone trả false khi không có WebAudio", () => {
    vi.unstubAllGlobals();
    resetCurriculumAudioContext();
    expect(playCurriculumTone(440)).toBe(false);
  });

  function stubSpeech(voices: { lang: string }[]): {
    speak: ReturnType<typeof vi.fn>;
    utterances: { lang: string; voice: { lang: string } | null }[];
  } {
    const speak = vi.fn();
    const utterances: { lang: string; voice: { lang: string } | null }[] = [];
    vi.stubGlobal("speechSynthesis", {
      speak,
      cancel: vi.fn(),
      getVoices: () => voices,
    });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        voice: { lang: string } | null = null;
        text: string;
        constructor(text: string) {
          this.text = text;
          utterances.push(this);
        }
      }
    );
    return { speak, utterances };
  }

  it("playSpokenText dùng speechSynthesis khi có giọng vi-* (không phân biệt hoa thường)", () => {
    const { speak, utterances } = stubSpeech([
      { lang: "en-US" },
      { lang: "VI-VN" },
    ]);
    expect(playSpokenText("má", undefined, "chime-soft")).toBe("speech");
    expect(speak).toHaveBeenCalledTimes(1);
    expect(utterances[0]?.voice?.lang).toBe("VI-VN");
    expect(frequencies).toEqual([]);
  });

  it("playSpokenText không đọc bằng giọng không phải tiếng Việt: rơi về WebAudio", () => {
    const { speak } = stubSpeech([{ lang: "en-US" }]);
    expect(playSpokenText("má", undefined, "chime-soft")).toBe("synth");
    expect(speak).not.toHaveBeenCalled();
    expect(frequencies.length).toBeGreaterThan(0);
  });

  it("playSpokenText coi getVoices() rỗng như chưa có giọng Việt", () => {
    const { speak } = stubSpeech([]);
    expect(playSpokenText("má", undefined, "chime-soft")).toBe("synth");
    expect(speak).not.toHaveBeenCalled();
  });

  it("playSpokenText rơi về âm WebAudio khi thiếu speechSynthesis", () => {
    expect(playSpokenText("má", undefined, "chime-soft")).toBe("synth");
    expect(frequencies.length).toBeGreaterThan(0);
  });

  it("cueFallback=false: không có giọng vi thì im lặng, không phát âm thay thế", () => {
    expect(
      playSpokenText("má", undefined, "chime-soft", { cueFallback: false })
    ).toBe("silent");
    expect(frequencies).toEqual([]);
  });

  it("đọc bằng speech dừng file audio đang phát (không chồng hai giọng)", () => {
    const pauses: ReturnType<typeof vi.fn>[] = [];
    vi.stubGlobal(
      "Audio",
      class {
        addEventListener = vi.fn();
        pause = vi.fn();
        play = (): Promise<void> => Promise.resolve();
        constructor() {
          pauses.push(this.pause);
        }
      }
    );
    stubSpeech([{ lang: "vi-VN" }]);
    playActivityAudioWithFallback("curriculum/a.mp3", "chime-soft");
    playSpokenText("má", undefined, "chime-soft");
    expect(pauses[0]).toHaveBeenCalledTimes(1);
  });

  it("phát file audio huỷ speech đang đọc", () => {
    const cancel = vi.fn();
    vi.stubGlobal("speechSynthesis", {
      speak: vi.fn(),
      cancel,
      getVoices: () => [],
    });
    vi.stubGlobal(
      "Audio",
      class {
        addEventListener = vi.fn();
        pause = vi.fn();
        play = (): Promise<void> => Promise.resolve();
      }
    );
    playActivityAudioWithFallback("curriculum/a.mp3", "chime-soft");
    expect(cancel).toHaveBeenCalled();
  });

  it("preloadSpeechVoices gọi getVoices, nghe voiceschanged và gỡ listener khi dọn", () => {
    const getVoices = vi.fn(() => []);
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    vi.stubGlobal("speechSynthesis", {
      getVoices,
      addEventListener,
      removeEventListener,
    });
    const dispose = preloadSpeechVoices();
    expect(getVoices).toHaveBeenCalledTimes(1);
    expect(addEventListener).toHaveBeenCalledWith(
      "voiceschanged",
      expect.any(Function)
    );
    dispose();
    expect(removeEventListener).toHaveBeenCalledWith(
      "voiceschanged",
      addEventListener.mock.calls[0]?.[1]
    );
  });

  it("cue drum-warm nghe được trên loa nhỏ (thân >= 180 Hz) và trầm hơn tap-wood", () => {
    playCurriculumCue("drum-warm");
    const drumFreqs = [...frequencies];
    frequencies.length = 0;
    playCurriculumCue("tap-wood");
    const woodFreqs = [...frequencies];
    const drumBody = Math.min(...drumFreqs);
    const woodBody = Math.min(...woodFreqs);
    expect(drumBody).toBeGreaterThanOrEqual(180);
    expect(drumBody).toBeLessThan(woodBody);
    expect(woodBody).toBeGreaterThanOrEqual(900);
    expect(woodBody).toBeLessThanOrEqual(1200);
  });
});
