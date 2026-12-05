import { describe, expect, it, vi } from "vitest";
import {
  type AnalyserLike,
  type AudioContextLike,
  createUtteranceDetector,
  type MediaSourceLike,
  type MicLevelDeps,
  rmsLevel,
  startMicLevelMonitor,
} from "~/utils/mic-level";

const POLL_MS = 50;

describe("mic-level: chỉ lấy mức âm lượng, không giữ âm thanh", () => {
  it("rmsLevel: im lặng = 0, sóng biên độ 0.5 ≈ 0.5", () => {
    expect(rmsLevel(new Float32Array(64))).toBe(0);
    expect(rmsLevel(new Float32Array(0))).toBe(0);
    expect(rmsLevel(new Float32Array(64).fill(0.5))).toBeCloseTo(0.5, 5);
  });

  it("bộ phát hiện: tiếng đủ dài rồi im đủ lâu mới là một lượt nói", () => {
    const detect = createUtteranceDetector({
      speechThreshold: 0.1,
      minSpeechMs: 200,
      endSilenceMs: 300,
    });
    const results: boolean[] = [];
    for (let i = 0; i < 6; i += 1) {
      results.push(detect(0.3, POLL_MS));
    }
    for (let i = 0; i < 6; i += 1) {
      results.push(detect(0, POLL_MS));
    }
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(results.indexOf(true)).toBe(11);
  });

  it("ca âm: tiếng động ngắn (ho, gõ bàn) không tính là lượt nói", () => {
    const detect = createUtteranceDetector({
      speechThreshold: 0.1,
      minSpeechMs: 200,
      endSilenceMs: 300,
    });
    const results = [0.3, 0, 0, 0, 0, 0, 0, 0].map((level) =>
      detect(level, POLL_MS)
    );
    expect(results.some(Boolean)).toBe(false);
  });

  it("ca âm: im lặng suốt thì không bao giờ phát hiện", () => {
    const detect = createUtteranceDetector();
    for (let i = 0; i < 200; i += 1) {
      expect(detect(0, POLL_MS)).toBe(false);
    }
  });
});

interface Harness {
  readonly deps: MicLevelDeps;
  readonly tick: () => void;
  readonly levels: { value: number };
  readonly trackStop: ReturnType<typeof vi.fn>;
  readonly contextClose: ReturnType<typeof vi.fn>;
  readonly disconnect: ReturnType<typeof vi.fn>;
  readonly getUserMedia: ReturnType<typeof vi.fn>;
  readonly bufferSeen: Float32Array[];
}

function harness(): Harness {
  const levels = { value: 0 };
  const trackStop = vi.fn();
  const contextClose = vi.fn().mockResolvedValue(undefined);
  const disconnect = vi.fn();
  const bufferSeen: Float32Array[] = [];
  const getUserMedia = vi.fn().mockResolvedValue({
    getTracks: () => [{ stop: trackStop }],
  });
  const analyser: AnalyserLike = {
    fftSize: 0,
    getFloatTimeDomainData(buffer) {
      bufferSeen.push(buffer);
      buffer.fill(levels.value);
    },
  };
  const source: MediaSourceLike = { connect: vi.fn(), disconnect };
  const context: AudioContextLike = {
    createAnalyser: () => analyser,
    createMediaStreamSource: () => source,
    close: contextClose,
  };
  let callback: (() => void) | null = null;
  const deps: MicLevelDeps = {
    mediaDevices: { getUserMedia },
    createAudioContext: () => context,
    setInterval: (cb) => {
      callback = cb;
      return 1;
    },
    clearInterval: () => {
      callback = null;
    },
  };
  return {
    deps,
    tick: () => callback?.(),
    levels,
    trackStop,
    contextClose,
    disconnect,
    getUserMedia,
    bufferSeen,
  };
}

describe("startMicLevelMonitor", () => {
  it("chỉ xin luồng âm thanh, không video", async () => {
    const h = harness();
    await startMicLevelMonitor(h.deps, { onUtteranceEnd: vi.fn() });
    expect(h.getUserMedia).toHaveBeenCalledWith({ audio: true });
  });

  it("bé nói rồi im thì báo đúng một lần, chỉ qua callback không kèm âm thanh", async () => {
    const h = harness();
    const onUtteranceEnd = vi.fn();
    const onLevel = vi.fn();
    await startMicLevelMonitor(h.deps, {
      onUtteranceEnd,
      onLevel,
      speechThreshold: 0.1,
      minSpeechMs: 100,
      endSilenceMs: 150,
      pollMs: POLL_MS,
    });
    h.levels.value = 0.4;
    for (let i = 0; i < 4; i += 1) {
      h.tick();
    }
    h.levels.value = 0;
    for (let i = 0; i < 6; i += 1) {
      h.tick();
    }
    expect(onUtteranceEnd).toHaveBeenCalledTimes(1);
    expect(onUtteranceEnd).toHaveBeenCalledWith();
    for (const call of onLevel.mock.calls) {
      expect(typeof call[0]).toBe("number");
    }
  });

  it("dùng lại đúng một đệm cho mọi nhịp (không tích luỹ mẫu) và xoá khi dừng", async () => {
    const h = harness();
    const monitor = await startMicLevelMonitor(h.deps, {
      onUtteranceEnd: vi.fn(),
    });
    h.levels.value = 0.3;
    for (let i = 0; i < 5; i += 1) {
      h.tick();
    }
    expect(new Set(h.bufferSeen).size).toBe(1);
    monitor.stop();
    expect(h.bufferSeen[0]?.every((sample) => sample === 0)).toBe(true);
  });

  it("dừng: ngắt nguồn, dừng mọi track, đóng ngữ cảnh và không phát thêm", async () => {
    const h = harness();
    const onUtteranceEnd = vi.fn();
    const monitor = await startMicLevelMonitor(h.deps, { onUtteranceEnd });
    monitor.stop();
    monitor.stop();
    expect(h.disconnect).toHaveBeenCalledTimes(1);
    expect(h.trackStop).toHaveBeenCalledTimes(1);
    expect(h.contextClose).toHaveBeenCalledTimes(1);
    h.levels.value = 1;
    h.tick();
    expect(onUtteranceEnd).not.toHaveBeenCalled();
  });

  it("micro bị từ chối thì ném lỗi để luồng chuyển sang người lớn xác nhận", async () => {
    const h = harness();
    h.getUserMedia.mockRejectedValue(
      Object.assign(new Error("denied"), { name: "NotAllowedError" })
    );
    await expect(
      startMicLevelMonitor(h.deps, { onUtteranceEnd: vi.fn() })
    ).rejects.toThrow("denied");
  });
});
