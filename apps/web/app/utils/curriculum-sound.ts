import type { FallbackAudioCue, PentatonicPitch } from "@mindkid/curriculum";

export type CurriculumSoundKind =
  | "tap"
  | "complete"
  | "gentle-chime"
  | "drum"
  | "wood";

export interface CurriculumNote {
  readonly frequencyHz: number;
  readonly delaySeconds: number;
  readonly durationSeconds: number;
  readonly gain: number;
  readonly waveform: OscillatorType;
}

export type AudioPlaybackMode = "audio" | "speech" | "synth" | "silent";

const SOUND_PATTERNS: Record<CurriculumSoundKind, readonly CurriculumNote[]> = {
  tap: [
    {
      frequencyHz: 523.25,
      delaySeconds: 0,
      durationSeconds: 0.14,
      gain: 0.12,
      waveform: "sine",
    },
  ],
  // Trống: thân ~208 Hz (nghe được trên loa điện thoại) + tiếng "cạch" ngắn ở cao độ cao.
  drum: [
    {
      frequencyHz: 208,
      delaySeconds: 0,
      durationSeconds: 0.22,
      gain: 0.22,
      waveform: "triangle",
    },
    {
      frequencyHz: 800,
      delaySeconds: 0,
      durationSeconds: 0.03,
      gain: 0.06,
      waveform: "triangle",
    },
  ],
  wood: [
    {
      frequencyHz: 1000,
      delaySeconds: 0,
      durationSeconds: 0.06,
      gain: 0.14,
      waveform: "triangle",
    },
  ],
  "gentle-chime": [
    {
      frequencyHz: 523.25,
      delaySeconds: 0,
      durationSeconds: 0.18,
      gain: 0.11,
      waveform: "triangle",
    },
    {
      frequencyHz: 659.25,
      delaySeconds: 0.1,
      durationSeconds: 0.24,
      gain: 0.12,
      waveform: "sine",
    },
  ],
  complete: [
    {
      frequencyHz: 523.25,
      delaySeconds: 0,
      durationSeconds: 0.16,
      gain: 0.11,
      waveform: "triangle",
    },
    {
      frequencyHz: 659.25,
      delaySeconds: 0.11,
      durationSeconds: 0.18,
      gain: 0.12,
      waveform: "triangle",
    },
    {
      frequencyHz: 783.99,
      delaySeconds: 0.22,
      durationSeconds: 0.3,
      gain: 0.13,
      waveform: "sine",
    },
  ],
};

const FALLBACK_CUE_MAP: Readonly<Record<string, CurriculumSoundKind>> = {
  "chime-soft": "gentle-chime",
  "tap-wood": "wood",
  "bell-happy": "complete",
  "marimba-up": "complete",
  "breeze-gentle": "gentle-chime",
  "drum-warm": "drum",
};

let sharedAudioContext: AudioContext | null = null;

function resolveAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (typeof window.AudioContext === "function") {
    return window.AudioContext;
  }
  const webkitWindow: Window & { webkitAudioContext?: typeof AudioContext } =
    window;
  if (typeof webkitWindow.webkitAudioContext === "function") {
    return webkitWindow.webkitAudioContext;
  }
  return null;
}

function getAudioContext(): AudioContext | null {
  if (sharedAudioContext && sharedAudioContext.state !== "closed") {
    return sharedAudioContext;
  }
  const Ctor = resolveAudioContextCtor();
  if (!Ctor) {
    return null;
  }
  try {
    sharedAudioContext = new Ctor();
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export function normalizeSoundKind(
  cue?: FallbackAudioCue | CurriculumSoundKind | string
): CurriculumSoundKind {
  if (!cue) {
    return "gentle-chime";
  }
  if (
    cue === "tap" ||
    cue === "complete" ||
    cue === "gentle-chime" ||
    cue === "drum" ||
    cue === "wood"
  ) {
    return cue;
  }
  const mapped = FALLBACK_CUE_MAP[cue];
  if (mapped) {
    return mapped;
  }
  const lowered = cue.toLowerCase();
  if (
    lowered.includes("complete") ||
    lowered.includes("bell") ||
    lowered.includes("marimba")
  ) {
    return "complete";
  }
  if (lowered.includes("tap") || lowered.includes("pop")) {
    return "tap";
  }
  if (lowered.includes("drum")) {
    return "drum";
  }
  if (lowered.includes("wood")) {
    return "wood";
  }
  return "gentle-chime";
}

export function playCurriculumSound(
  kind: CurriculumSoundKind = "tap"
): boolean {
  const ctx = getAudioContext();
  if (!ctx) {
    return false;
  }

  try {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {
        // Autoplay restriction — fail silently without disturbing kid surface.
      });
    }

    const baseTime = ctx.currentTime;
    const notes = SOUND_PATTERNS[kind];

    for (const note of notes) {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.type = note.waveform;
      oscillator.frequency.setValueAtTime(
        note.frequencyHz,
        baseTime + note.delaySeconds
      );

      const startAt = baseTime + note.delaySeconds;
      const endAt = startAt + note.durationSeconds;

      gainNode.gain.setValueAtTime(0.0001, startAt);
      gainNode.gain.linearRampToValueAtTime(note.gain, startAt + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, endAt);

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.start(startAt);
      oscillator.stop(endAt + 0.02);
    }

    return true;
  } catch {
    return false;
  }
}

const PENTATONIC_OCTAVE_4_HZ: Readonly<Record<PentatonicPitch, number>> = {
  do: 261.63,
  re: 293.66,
  mi: 329.63,
  sol: 392,
  la: 440,
};

/** Tần số (Hz) của nốt ngũ cung; quãng 5 gấp đôi quãng 4. */
export function pentatonicFrequencyHz(
  pitch: PentatonicPitch,
  octave: 4 | 5
): number {
  return PENTATONIC_OCTAVE_4_HZ[pitch] * (octave === 5 ? 2 : 1);
}

/** Phát một nốt đơn bằng WebAudio (bàn nhạc); trả false nếu không phát được. */
export function playCurriculumTone(
  frequencyHz: number,
  durationSeconds = 0.5
): boolean {
  const ctx = getAudioContext();
  if (!ctx) {
    return false;
  }
  try {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {
        // Autoplay restriction — fail silently without disturbing kid surface.
      });
    }
    const startAt = ctx.currentTime;
    const endAt = startAt + durationSeconds;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(frequencyHz, startAt);
    gainNode.gain.setValueAtTime(0.0001, startAt);
    gainNode.gain.linearRampToValueAtTime(0.16, startAt + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, endAt);
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.start(startAt);
    oscillator.stop(endAt + 0.02);
    return true;
  } catch {
    return false;
  }
}

export function playCurriculumCue(
  cue?: FallbackAudioCue | CurriculumSoundKind | string
): boolean {
  return playCurriculumSound(normalizeSoundKind(cue));
}

export function resolveStaticAudioUrl(assetKey: string): string {
  if (assetKey.startsWith("/") || assetKey.startsWith("https://")) {
    return assetKey;
  }
  return `/audio/curriculum/${assetKey}`;
}

let currentNarrationAudio: HTMLAudioElement | null = null;

/** Dừng giọng đọc đang phát (file audio và speechSynthesis); an toàn khi chạy SSR. */
export function stopActivityAudio(): void {
  if (currentNarrationAudio) {
    currentNarrationAudio.pause();
    currentNarrationAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis?.cancel();
  }
}

export function playActivityAudioWithFallback(
  audioAssetKey: string | undefined,
  fallbackCue?: FallbackAudioCue | CurriculumSoundKind | string
): AudioPlaybackMode {
  if (typeof window === "undefined") {
    return "silent";
  }

  if (audioAssetKey && typeof Audio === "function") {
    try {
      // Dừng mọi giọng đang đọc (file và speech) trước khi gán clip mới.
      stopActivityAudio();
      const audio = new Audio(resolveStaticAudioUrl(audioAssetKey));
      currentNarrationAudio = audio;
      // Chỉ fallback khi clip vẫn là giọng đọc hiện tại; dừng chủ động
      // (stopActivityAudio / clip mới thay thế) không được phát chuông thừa.
      const isCurrentNarration = (): boolean => currentNarrationAudio === audio;
      audio.addEventListener(
        "error",
        () => {
          if (isCurrentNarration()) {
            playCurriculumCue(fallbackCue);
          }
        },
        { once: true }
      );
      const playback = audio.play();
      if (playback && typeof playback.catch === "function") {
        void playback.catch((error: Error | DOMException) => {
          const isIntentionalStop =
            error instanceof DOMException && error.name === "AbortError";
          if (isCurrentNarration() && !isIntentionalStop) {
            playCurriculumCue(fallbackCue);
          }
        });
      }
      return "audio";
    } catch {
      return playCurriculumCue(fallbackCue) ? "synth" : "silent";
    }
  }

  return playCurriculumCue(fallbackCue) ? "synth" : "silent";
}

/**
 * Giọng đọc dùng chung: file thu sẵn -> speechSynthesis (chỉ khi có giọng vi-*) -> âm WebAudio dịu.
 * Story-rhyme và literacy-trace cùng dùng cơ chế này.
 */
function findVietnameseVoice(): SpeechSynthesisVoice | null {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    typeof SpeechSynthesisUtterance !== "function" ||
    typeof window.speechSynthesis?.getVoices !== "function"
  ) {
    return null;
  }
  // getVoices() có thể trả [] khi trình duyệt chưa nạp xong: coi như chưa có giọng Việt.
  return (
    window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith("vi")) ?? null
  );
}

export interface PlaySpokenTextOptions {
  /** false: không có giọng/audio thì im lặng thay vì phát cue WebAudio (bên gọi tự sở hữu cue). */
  readonly cueFallback?: boolean;
}

export function playSpokenText(
  text: string,
  audioAssetKey: string | undefined,
  fallbackCue?: FallbackAudioCue | CurriculumSoundKind | string,
  options: PlaySpokenTextOptions = {}
): AudioPlaybackMode {
  const voice = audioAssetKey ? null : findVietnameseVoice();
  if (voice) {
    // Dừng clip/speech đang đọc để không chồng hai giọng.
    stopActivityAudio();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
    return "speech";
  }
  if (!audioAssetKey && options.cueFallback === false) {
    return "silent";
  }
  return playActivityAudioWithFallback(audioAssetKey, fallbackCue);
}

/**
 * Danh sách giọng thường rỗng ở lần getVoices() đầu (Chrome/Android):
 * gọi sớm và nghe voiceschanged để lần chạm đầu tiên đã thấy giọng vi.
 * Trả hàm dọn listener.
 */
export function preloadSpeechVoices(): () => void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return () => undefined;
  }
  const synth = window.speechSynthesis;
  if (!synth || typeof synth.getVoices !== "function") {
    return () => undefined;
  }
  const refresh = (): void => {
    synth.getVoices();
  };
  refresh();
  if (typeof synth.addEventListener !== "function") {
    return () => undefined;
  }
  synth.addEventListener("voiceschanged", refresh);
  return () => {
    synth.removeEventListener("voiceschanged", refresh);
  };
}

export function resetCurriculumAudioContext(): void {
  if (sharedAudioContext && sharedAudioContext.state !== "closed") {
    try {
      void sharedAudioContext.close();
    } catch {
      // Ignore teardown errors in test environments.
    }
  }
  sharedAudioContext = null;
}
