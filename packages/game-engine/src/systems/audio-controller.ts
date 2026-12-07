/**
 * AudioController — Master Web Audio API controller & teacher-voice mp3 player.
 * Enforces BR-ENG-16: Master ceiling -16 LUFS, true peak <= -1 dBTP, ramp-in >= 20ms, ramp-out >= 40ms.
 * Enforces BR-ENG-10: Visual demonstration fallback when voice audio is unavailable.
 * Giọng đọc chỉ từ kho mp3 cô giáo `teacher-v1` (`BR-PNR-05`, Task #316) —
 * không còn Web Speech API của trình duyệt.
 * Pure Vanilla TS — ZERO Vue / Pinia / Reactivity dependencies (BR-ENG-01).
 * Zero microphone / recording permissions (BR-CDC-04, BR-AST-04).
 */

import type { RetryEncouragementClip } from "./feedback-system";
import {
  type NoteRecipe,
  SFXEngine,
  type SFXType,
  TRUE_PEAK_CEILING_LINEAR,
} from "./sfx-engine";
import { type TeacherVoiceText, teacherVoiceClipPaths } from "./teacher-voice";

/**
 * Clip giọng chưa bắt đầu phát sau mốc này thì coi như hỏng và rơi xuống tín
 * hiệu thị giác (`BR-PNR-06`, `play-narration.md` §7.2: "quá hạn 3 giây").
 */
export const VOICE_CLIP_START_TIMEOUT_MS = 3000;

const PENTATONIC_NOTES: readonly SFXType[] = Object.freeze([
  "marimba_1",
  "marimba_2",
  "marimba_3",
  "marimba_4",
  "marimba_5",
]);

export class AudioController {
  private enabled: boolean;
  private readonly sfxEngine: SFXEngine;
  private readonly bufferCache: Map<string, AudioBuffer> = new Map();
  private readonly masterVolume = TRUE_PEAK_CEILING_LINEAR; // <= -1 dBTP ceiling (BR-ENG-16)
  private currentAudio: HTMLAudioElement | null = null;
  private activeStartTimer: ReturnType<typeof setTimeout> | null = null;
  private voiceGeneration = 0;
  /**
   * Kết thúc lượt giọng đang phát khi bị cắt ngang. Lượt bị cắt báo `onEnd`,
   * không báo lỗi — như giọng đọc cũ — để bên chờ settle không treo
   * (`BR-PNR-11`).
   */
  private interruptVoice: (() => void) | null = null;
  private pentatonicStep = 0;

  constructor(enabled = true) {
    this.enabled = enabled;
    this.sfxEngine = new SFXEngine();
  }

  /** Enable or disable all audio output */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    const shouldMute = !enabled;
    if (shouldMute !== this.sfxEngine.muted) {
      this.sfxEngine.toggleMute();
    }
    if (!enabled) {
      this.stopAll();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /** Giọng cô giáo là mp3 tĩnh: luôn sẵn khi âm thanh đang bật. */
  isVoiceAvailable(): boolean {
    return this.enabled;
  }

  /**
   * Đọc câu dẫn bằng mp3 giọng cô `teacher-v1` (`BR-PNR-05`). `text` là một câu
   * hoặc các đoạn phát nối tiếp. Đoạn lỗi (thiếu file, giải mã hỏng, bị chặn
   * tự phát) thì bỏ qua và phát đoạn kế; đoạn cuối là câu dẫn mang nội dung
   * bắt buộc nên chỉ khi nó lỗi (kể cả khi mọi đoạn lỗi) mới rơi xuống tín
   * hiệu thị giác `fallbackVisualCue` (`BR-PNR-06`). Tín hiệu thị giác và
   * `onEnd` mỗi cái gọi đúng một lần (Task #274 S8). Trả `false` khi rơi
   * xuống dự phòng ngay (chưa phát được gì).
   */
  speakPrompt(
    text: TeacherVoiceText,
    onEnd?: () => void,
    fallbackVisualCue?: () => void
  ): boolean {
    let cued = false;
    const cueOnce = () => {
      if (!cued) {
        cued = true;
        fallbackVisualCue?.();
      }
    };
    let ended = false;
    const endOnce = () => {
      if (!ended) {
        ended = true;
        onEnd?.();
      }
    };

    const clips = teacherVoiceClipPaths(text);
    if (!this.enabled || clips.length === 0 || typeof Audio === "undefined") {
      cueOnce();
      endOnce();
      return false;
    }

    const prevInterrupted = this.interruptVoice;
    const gen = ++this.voiceGeneration;
    this.stopCurrentClip();
    const finish = () => {
      if (this.interruptVoice === finish) {
        this.interruptVoice = null;
      }
      endOnce();
    };
    this.interruptVoice = finish;
    prevInterrupted?.();
    if (gen !== this.voiceGeneration) {
      return !cued;
    }

    const playAt = (index: number): void => {
      if (gen !== this.voiceGeneration) {
        return;
      }
      const ref = clips[index];
      if (ref === undefined) {
        finish();
        return;
      }
      const isLast = index === clips.length - 1;
      this.startClip(
        ref,
        () => {
          if (gen !== this.voiceGeneration) {
            return;
          }
          playAt(index + 1);
        },
        () => {
          if (gen !== this.voiceGeneration) {
            return;
          }
          if (isLast) {
            cueOnce();
          }
        },
        gen
      );
    };
    playAt(0);
    return !cued;
  }

  /**
   * Câu khích lệ khi chưa đúng (`BR-FBK-13`): mp3 giọng cô đọc `clip.text`.
   * Thiếu file thì im (một giọng duy nhất, `BR-PNR-05`). `onEnd` gọi đúng một
   * lần khi xong (kể cả khi im).
   */
  speakEncouragement(clip: RetryEncouragementClip, onEnd?: () => void): void {
    if (!this.enabled) {
      onEnd?.();
      return;
    }
    this.speakPrompt(clip.text, onEnd);
  }

  /** Tạm dừng clip giọng đang phát (Task #313 B5). */
  pauseVoice(): void {
    this.clearActiveStartTimer();
    try {
      this.currentAudio?.pause();
    } catch {
      // Safe ignore
    }
  }

  /** Phát tiếp clip giọng đã tạm dừng. */
  resumeVoice(): void {
    this.currentAudio?.play().catch(() => undefined);
  }

  /** Dừng mọi âm thanh và giải phóng `AudioContext`. */
  dispose(): void {
    this.stopAll();
    this.sfxEngine.dispose();
    this.bufferCache.clear();
  }

  /** Cancel any ongoing voice narration without stopping SFX. */
  stopVoice(): void {
    this.voiceGeneration++;
    this.stopCurrentClip();
    const interrupted = this.interruptVoice;
    this.interruptVoice = null;
    interrupted?.();
  }

  /** Cancel any ongoing speech or sounds */
  stopAll(): void {
    this.stopVoice();
  }

  private clearActiveStartTimer(): void {
    if (this.activeStartTimer !== null) {
      clearTimeout(this.activeStartTimer);
      this.activeStartTimer = null;
    }
  }

  private stopCurrentClip(): void {
    this.clearActiveStartTimer();
    if (this.currentAudio) {
      const audio = this.currentAudio;
      this.currentAudio = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Safe ignore
      }
    }
  }

  /** Cache an AudioBuffer for fast offline playback */
  cacheAudioBuffer(key: string, buffer: AudioBuffer): void {
    this.bufferCache.set(key, buffer);
  }

  getAudioBuffer(key: string): AudioBuffer | undefined {
    return this.bufferCache.get(key);
  }

  hasAudioBuffer(key: string): boolean {
    return this.bufferCache.has(key);
  }

  clearBufferCache(): void {
    this.bufferCache.clear();
  }

  /** Play a synthesized sound effect */
  play(type: SFXType): void {
    if (!this.enabled) {
      return;
    }
    this.sfxEngine.play(type);
  }

  /** Play a sequence of synthesized notes through the shared SFXEngine ceiling bus. */
  playSequence(recipes: readonly NoteRecipe[]): void {
    if (!this.enabled) {
      return;
    }
    this.sfxEngine.playSequence(recipes);
  }

  /**
   * Play recorded MP3 prompt audio if available.
   *
   * `onError` is the escape hatch for BR-PNR-06: the caller cannot otherwise tell
   * a finished clip from a clip that never played, so a missing file, a decode
   * error or a blocked autoplay would end in silence. Every failing branch calls
   * `onError` first so the caller can descend to the next fallback tier, then
   * `onEnd` so existing callers keep their completion signal.
   */
  playPromptAudio(
    ref?: string,
    onEnd?: () => void,
    onError?: () => void
  ): void {
    if (!(this.enabled && ref)) {
      onError?.();
      onEnd?.();
      return;
    }
    let ended = false;
    const endOnce = () => {
      if (!ended) {
        ended = true;
        onEnd?.();
      }
    };
    const prevInterrupted = this.interruptVoice;
    const gen = ++this.voiceGeneration;
    this.stopCurrentClip();
    const finish = () => {
      if (this.interruptVoice === finish) {
        this.interruptVoice = null;
      }
      endOnce();
    };
    this.interruptVoice = finish;
    prevInterrupted?.();
    if (gen !== this.voiceGeneration) {
      return;
    }
    this.startClip(ref, finish, onError, gen);
  }

  /**
   * Play `primaryRef` first; on load/decode/autoplay/timeout error, fall back
   * to `speakPrompt(fallbackText)` or `onVisualFallback()`, sharing one
   * `AudioController` and `voiceGeneration` (`BR-PNR-13`).
   */
  playPromptAudioWithFallback(
    primaryRef: string | null | undefined,
    fallbackText: TeacherVoiceText | undefined,
    onEnd?: () => void,
    onVisualFallback?: () => void
  ): boolean {
    if (!this.enabled) {
      onVisualFallback?.();
      onEnd?.();
      return false;
    }
    if (primaryRef) {
      let fellBack = false;
      this.playPromptAudio(
        primaryRef,
        () => {
          if (!fellBack) {
            onEnd?.();
          }
        },
        () => {
          fellBack = true;
          if (fallbackText && teacherVoiceClipPaths(fallbackText).length > 0) {
            this.speakPrompt(fallbackText, onEnd, onVisualFallback);
            return;
          }
          onVisualFallback?.();
          onEnd?.();
        }
      );
      return !fellBack;
    }
    if (fallbackText) {
      return this.speakPrompt(fallbackText, onEnd, onVisualFallback);
    }
    onVisualFallback?.();
    onEnd?.();
    return false;
  }

  /** Phát một clip mp3, thay clip đang phát mà không kết thúc lượt giọng. */
  private startClip(
    ref: string | undefined,
    onEnd?: () => void,
    onError?: () => void,
    expectedGen?: number
  ): void {
    const gen = expectedGen ?? this.voiceGeneration;
    if (!(this.enabled && ref)) {
      onError?.();
      if (gen === this.voiceGeneration) {
        onEnd?.();
      }
      return;
    }

    this.stopCurrentClip();

    if (typeof Audio !== "undefined") {
      try {
        const audio = new Audio(ref);
        audio.volume = this.masterVolume;
        this.currentAudio = audio;

        const failAndRelease = () => {
          this.clearActiveStartTimer();
          if (gen !== this.voiceGeneration || this.currentAudio !== audio) {
            return;
          }
          audio.onended = null;
          audio.onerror = null;
          this.currentAudio = null;
          onError?.();
          if (gen !== this.voiceGeneration) {
            return;
          }
          onEnd?.();
        };

        audio.onended = () => {
          this.clearActiveStartTimer();
          if (gen !== this.voiceGeneration) {
            return;
          }
          audio.onended = null;
          audio.onerror = null;
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          onEnd?.();
        };

        audio.onerror = failAndRelease;

        // Mạng chậm hoặc file treo: quá hạn thì dừng clip và rơi xuống dự
        // phòng, Cấm — NEVER treo lượt giọng (`BR-PNR-06`, `BR-PNR-09`).
        this.activeStartTimer = setTimeout(() => {
          this.activeStartTimer = null;
          if (gen !== this.voiceGeneration || this.currentAudio !== audio) {
            return;
          }
          try {
            audio.pause();
          } catch {
            // Safe ignore
          }
          failAndRelease();
        }, VOICE_CLIP_START_TIMEOUT_MS);

        audio.play().then(
          () => {
            if (gen !== this.voiceGeneration) {
              return;
            }
            this.clearActiveStartTimer();
          },
          () => {
            if (gen !== this.voiceGeneration) {
              return;
            }
            failAndRelease();
          }
        );
        return;
      } catch {
        this.currentAudio = null;
      }
    }

    this.play("tap");
    onError?.();
    if (gen === this.voiceGeneration) {
      onEnd?.();
    }
  }

  /** Soft amber chime on retry (BR-ENG-07 non-punitive) */
  playSoftFeedbackSound(): void {
    this.play("amber_soft");
  }

  /** Pop celebration at touch point (BR-ENG-08) */
  playPopCelebrateSound(): void {
    this.play("pop_celebrate");
  }

  /** Grand fanfare + Đàn Tranh harmonic pluck on level completion */
  playLevelCelebrateSound(): void {
    this.play("level_celebrate");
    this.playPluckedZither();
  }

  /** Warm T'rưng bamboo chime when completing an individual round */
  playRoundCompleteSound(): void {
    this.playFolkChime();
  }

  /** Tap sound on interaction */
  playTapSound(): void {
    this.play("tap");
  }

  /** Start chime sound on starting a round or session (resets pentatonic progression) */
  playStartSound(): void {
    this.pentatonicStep = 0;
    this.play("start_chime");
  }

  /** Tactile bamboo clack + ascending pentatonic marimba note when item locks into place */
  playSnapSound(): void {
    this.play("snap_item");
    this.playBambooClack();
    this.playMarimbaNote(this.pentatonicStep);
    this.pentatonicStep = (this.pentatonicStep + 1) % PENTATONIC_NOTES.length;
  }

  /** Current step (0..4) in Vietnamese pentatonic progression (Hò-Xự-Xang-Xê-Cống) */
  getPentatonicStep(): number {
    return this.pentatonicStep;
  }

  /** Reset pentatonic progression to Hò (step 0) */
  resetPentatonicStep(): void {
    this.pentatonicStep = 0;
  }

  /** Tactile wooden pickup sound on drag start */
  playWoodPickup(): void {
    this.play("wood_pickup");
  }

  /** Tactile wooden clack on magnetic target hover */
  playWoodClackSnap(): void {
    this.play("wood_clack_snap");
  }

  /** Whoosh return sound when item floats back to origin */
  playWhooshSound(): void {
    this.play("whoosh_return");
  }

  /** Sound on holding exit button */
  playExitSound(): void {
    this.play("longpress_exit");
  }

  /** Play ascending Vietnamese pentatonic T'rưng / mộc cầm note (Hò-Xự-Xang-Xê-Cống, 0..4) */
  playMarimbaNote(stepIndex: number): void {
    const safeIdx = Math.max(
      0,
      Math.min(PENTATONIC_NOTES.length - 1, Math.floor(stepIndex))
    );
    const cue = PENTATONIC_NOTES[safeIdx];
    if (cue) {
      this.play(cue);
    }
  }

  /** Play warm T'rưng bamboo chime arpeggio */
  playFolkChime(): void {
    this.play("trung_chime");
  }

  /** Play gentle plucked Đàn Tranh harmonic chime */
  playPluckedZither(): void {
    this.play("dan_tranh_pluck");
  }

  /** Play folk Trống Bỏi rattle drum cue */
  playRattleDrum(): void {
    this.play("trong_boi_rattle");
  }

  /** Play crisp Bamboo Clack (phách tre) rhythm cue */
  playBambooClack(): void {
    this.play("bamboo_clack");
  }
}
