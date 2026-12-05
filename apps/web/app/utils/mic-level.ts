import type { MediaDevicesLike, MediaStreamLike } from "./sensor-permission";

/**
 * Phát hiện bé đang nói bằng **mức âm lượng** (`input-voice-pronunciation`, "Không lưu
 * âm thanh"). Mỗi nhịp đọc một đệm mẫu ngắn, tính căn bậc hai trung bình bình phương
 * (RMS) rồi bỏ đệm: không ghi âm, không giữ mẫu, không gửi đi. Chỉ con số mức và cờ
 * "bé đã nói xong" ra khỏi module này.
 */

export interface AnalyserLike {
  fftSize: number;
  getFloatTimeDomainData(buffer: Float32Array): void;
}

/** Nút âm thanh bất kỳ; `AnalyserNode` thật và bản giả đều thoả. */
export type AudioNodeLike = object;

export interface MediaSourceLike {
  connect(destination: AudioNodeLike): void;
  disconnect(): void;
}

export interface AudioContextLike {
  createMediaStreamSource(stream: MediaStreamLike): MediaSourceLike;
  createAnalyser(): AnalyserLike;
  close(): Promise<void>;
}

export interface MicLevelDeps {
  readonly mediaDevices: MediaDevicesLike;
  readonly createAudioContext: () => AudioContextLike;
  readonly setInterval: (callback: () => void, ms: number) => number;
  readonly clearInterval: (handle: number) => void;
}

export interface MicLevelOptions {
  /** RMS tối thiểu để tính là có tiếng (0..1). */
  readonly speechThreshold?: number;
  /** Tiếng liên tục tối thiểu để tính là bé đang nói, mili giây. */
  readonly minSpeechMs?: number;
  /** Im lặng liên tục sau tiếng để tính là bé nói xong, mili giây. */
  readonly endSilenceMs?: number;
  readonly pollMs?: number;
  readonly onUtteranceEnd: () => void;
  readonly onLevel?: (level: number) => void;
}

export interface MicLevelMonitor {
  stop(): void;
}

export const DEFAULT_SPEECH_THRESHOLD = 0.04;
export const DEFAULT_MIN_SPEECH_MS = 250;
export const DEFAULT_END_SILENCE_MS = 700;
export const DEFAULT_POLL_MS = 50;
const ANALYSER_FFT_SIZE = 1024;

export function rmsLevel(samples: Float32Array): number {
  if (samples.length === 0) {
    return 0;
  }
  let sum = 0;
  for (const sample of samples) {
    sum += sample * sample;
  }
  return Math.sqrt(sum / samples.length);
}

/**
 * Bộ phát hiện kết thúc lượt nói theo mức, tách riêng để kiểm thử không cần micro:
 * đưa dần mức và thời lượng mỗi nhịp, nhận về `true` khi bé vừa nói xong.
 */
export function createUtteranceDetector(
  options: Pick<
    MicLevelOptions,
    "speechThreshold" | "minSpeechMs" | "endSilenceMs"
  > = {}
): (level: number, elapsedMs: number) => boolean {
  const threshold = options.speechThreshold ?? DEFAULT_SPEECH_THRESHOLD;
  const minSpeechMs = options.minSpeechMs ?? DEFAULT_MIN_SPEECH_MS;
  const endSilenceMs = options.endSilenceMs ?? DEFAULT_END_SILENCE_MS;
  let speechMs = 0;
  let silenceMs = 0;
  return (level, elapsedMs) => {
    if (level >= threshold) {
      speechMs += elapsedMs;
      silenceMs = 0;
      return false;
    }
    if (speechMs < minSpeechMs) {
      // Tiếng động ngắn (ho, gõ bàn) không tính là một lượt nói.
      speechMs = 0;
      return false;
    }
    silenceMs += elapsedMs;
    if (silenceMs >= endSilenceMs) {
      speechMs = 0;
      silenceMs = 0;
      return true;
    }
    return false;
  };
}

export async function startMicLevelMonitor(
  deps: MicLevelDeps,
  options: MicLevelOptions
): Promise<MicLevelMonitor> {
  const stream = await deps.mediaDevices.getUserMedia({ audio: true });
  const context = deps.createAudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = ANALYSER_FFT_SIZE;
  const source = context.createMediaStreamSource(stream);
  source.connect(analyser);

  const pollMs = options.pollMs ?? DEFAULT_POLL_MS;
  const detect = createUtteranceDetector(options);
  // Một đệm dùng lại cho mọi nhịp: mẫu bị ghi đè, không bao giờ tích luỹ.
  const buffer = new Float32Array(analyser.fftSize);
  let stopped = false;

  const handle = deps.setInterval(() => {
    if (stopped) {
      return;
    }
    analyser.getFloatTimeDomainData(buffer);
    const level = rmsLevel(buffer);
    options.onLevel?.(level);
    if (detect(level, pollMs)) {
      options.onUtteranceEnd();
    }
  }, pollMs);

  return {
    stop() {
      if (stopped) {
        return;
      }
      stopped = true;
      deps.clearInterval(handle);
      source.disconnect();
      for (const track of stream.getTracks()) {
        track.stop();
      }
      buffer.fill(0);
      context.close().catch(() => undefined);
    },
  };
}

export function browserMicLevelDeps(): MicLevelDeps | null {
  if (
    typeof window === "undefined" ||
    typeof navigator === "undefined" ||
    !navigator.mediaDevices ||
    typeof AudioContext === "undefined"
  ) {
    return null;
  }
  return {
    mediaDevices: navigator.mediaDevices,
    createAudioContext: () => new AudioContext(),
    setInterval: (callback, ms) => window.setInterval(callback, ms),
    clearInterval: (handle) => window.clearInterval(handle),
  };
}
