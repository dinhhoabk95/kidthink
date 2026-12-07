import type { GameEngine, TeacherVoiceText } from "@mindkid/game-engine";
import { stopTeacherVoice } from "~/composables/play/teacher-voice-player";

export interface PlayAudioOptions {
  readonly getEngine: () => GameEngine | null;
  readonly onFallbackCue: () => void;
  /**
   * Lời dẫn sắp phát: giọng tên vật / khích lệ đang chờ phải huỷ trước khi
   * kênh giọng của engine bị dừng, để chuỗi nối của nó không bật lại đè lên
   * lời dẫn (`BR-PNR-13`).
   */
  readonly onNarrationStart?: () => void;
}

/**
 * Trần dự phòng của cả chuỗi phát câu dẫn (`BR-PNR-09`): mp3 + TTS cộng lại
 * không được vượt mốc này trước khi `onSettled` buộc phải gọi. Không bậc nào
 * — kể cả khi cả mp3 và TTS đều không bao giờ báo xong — được phép treo vô
 * hạn, vì `onSettled` là tín hiệu bề mặt chơi dùng để mở lại cử chỉ
 * (`BR-PNR-11`).
 */
const NARRATION_SETTLE_TIMEOUT_MS = 12_000;

export function usePlayAudio(options: PlayAudioOptions) {
  const { getEngine, onFallbackCue } = options;
  let currentInstructionAudio: string | null = null;
  let pendingSettleTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * Settle của lượt đang chờ (nếu có) — `stopNarrationAudio` phải gọi nó
   * trước khi dừng/thay câu dẫn, không chỉ hủy timer. `<audio>.pause()`
   * Cấm — NEVER tự phát `onended`, nên nếu không gọi tay ở đây, lượt bị cắt
   * ngang (ví dụ trẻ bấm "Nghe lại" giữa lúc câu dẫn mở vòng còn đang phát)
   * sẽ không bao giờ báo xong — `engine.acceptingInput` kẹt `false` mãi
   * (`BR-PNR-11`).
   */
  let pendingSettleCallback: (() => void) | null = null;

  function setInstructionAudio(audioPath: string | null | undefined): void {
    currentInstructionAudio = audioPath || null;
  }

  function clearPendingSettleTimer(): void {
    if (pendingSettleTimer !== null) {
      clearTimeout(pendingSettleTimer);
      pendingSettleTimer = null;
    }
  }

  function stopNarrationAudio(): void {
    clearPendingSettleTimer();
    const previousSettle = pendingSettleCallback;
    pendingSettleCallback = null;
    previousSettle?.();
    stopTeacherVoice();
    getEngine()?.audio.stopVoice?.();
  }

  /**
   * Phát câu dẫn vòng qua duy nhất `AudioController` (`BR-PNR-13`).
   *
   * `onSettled` — nếu có — gọi ĐÚNG MỘT LẦN khi chuỗi phát đã tới điểm cuối:
   * mp3 phát xong, fallback text đọc xong, tín hiệu thị giác đã kích hoạt,
   * hoặc quá hạn `NARRATION_SETTLE_TIMEOUT_MS` (`BR-PNR-09`).
   */
  function playInstructionNarration(
    promptText?: TeacherVoiceText,
    onSettled?: () => void
  ): void {
    stopNarrationAudio();
    const engine = getEngine();
    // Một kênh giọng (`BR-PNR-13`): lời dẫn cắt tên vật / khích lệ đang đọc.
    options.onNarrationStart?.();

    let settled = false;
    const settleOnce = () => {
      if (settled) {
        return;
      }
      settled = true;
      clearPendingSettleTimer();
      if (pendingSettleCallback === settleOnce) {
        pendingSettleCallback = null;
      }
      onSettled?.();
    };
    if (onSettled) {
      pendingSettleCallback = settleOnce;
      pendingSettleTimer = setTimeout(settleOnce, NARRATION_SETTLE_TIMEOUT_MS);
    }

    if (!engine) {
      settleOnce();
      return;
    }

    if (typeof engine.audio.playPromptAudioWithFallback === "function") {
      engine.audio.playPromptAudioWithFallback(
        currentInstructionAudio,
        promptText,
        settleOnce,
        onFallbackCue
      );
      return;
    }

    let fellBack = false;
    const speakOrSettle = () => {
      if (fellBack) {
        return;
      }
      fellBack = true;
      if (promptText) {
        engine.audio.speakPrompt(promptText, settleOnce, () => {
          onFallbackCue();
          settleOnce();
        });
        return;
      }
      settleOnce();
    };
    if (currentInstructionAudio) {
      let mp3Failed = false;
      engine.audio.playPromptAudio(
        currentInstructionAudio,
        () => {
          if (!mp3Failed) {
            settleOnce();
          }
        },
        () => {
          mp3Failed = true;
          speakOrSettle();
        }
      );
      return;
    }
    speakOrSettle();
  }

  /**
   * Giọng khác (tên vật, khích lệ) sắp phát: dừng mp3 "Nghe lại" đang đọc để
   * hai giọng Cấm chồng nhau (`BR-PNR-13`). Lời dẫn mở vòng còn chờ settle thì
   * không đụng — lúc đó cổng cử chỉ đang đóng (`BR-PNR-11`).
   */
  function yieldNarrationToVoice(): void {
    if (pendingSettleCallback) {
      return;
    }
    getEngine()?.audio.stopVoice?.();
  }

  /** Dừng lời dẫn đang phát (mp3 giọng cô) và đồng hồ chờ settle (Task #313 B5). */
  function pauseNarration(): void {
    clearPendingSettleTimer();
    getEngine()?.audio.pauseVoice();
  }

  /** Phát tiếp lời dẫn; settle còn chờ thì hẹn lại hạn dự phòng đầy đủ. */
  function resumeNarration(): void {
    getEngine()?.audio.resumeVoice();
    const settle = pendingSettleCallback;
    if (settle) {
      pendingSettleTimer = setTimeout(settle, NARRATION_SETTLE_TIMEOUT_MS);
    }
  }

  function speakErrorPrompt(): void {
    const engine = getEngine();
    if (engine) {
      engine.audio.speakPrompt(
        "Bé ơi, chưa tải được trò chơi. Bé bấm nút màu vàng để thử lại nhé!",
        undefined,
        onFallbackCue
      );
    }
  }

  return {
    setInstructionAudio,
    stopNarrationAudio,
    yieldNarrationToVoice,
    playInstructionNarration,
    pauseNarration,
    resumeNarration,
    speakErrorPrompt,
  };
}

const ASSET_TIMEOUT_MS = 3000;
const OVERALL_TIMEOUT_MS = 5000;

export async function preloadPlayAssets(
  assets: ReadonlyArray<{
    ref: string;
    kind: string;
    url?: string;
    glyph?: string;
  }>
): Promise<void> {
  const promises: Promise<void>[] = [];
  for (const asset of assets) {
    if (asset.kind === "image" && asset.url) {
      const srcUrl = asset.url;
      promises.push(
        new Promise<void>((resolve) => {
          const img = new Image();
          // Cấm — NEVER resolve im lặng: asset treo (không load, không error)
          // là ca thường gặp nhất và trước đây không để lại dấu nào.
          const timer = setTimeout(() => {
            console.warn(`[preload] Hết hạn chờ hình ảnh: ${srcUrl}`);
            resolve();
          }, ASSET_TIMEOUT_MS);
          img.onload = () => {
            clearTimeout(timer);
            resolve();
          };
          img.onerror = () => {
            console.warn(`[preload] Không tải được hình ảnh: ${srcUrl}`);
            clearTimeout(timer);
            resolve();
          };
          img.src = srcUrl;
        })
      );
    } else if (asset.kind === "audio" && asset.url) {
      const srcUrl = asset.url;
      promises.push(
        new Promise<void>((resolve) => {
          const aud = new Audio();
          const timer = setTimeout(() => {
            console.warn(`[preload] Hết hạn chờ âm thanh: ${srcUrl}`);
            resolve();
          }, ASSET_TIMEOUT_MS);
          aud.oncanplaythrough = () => {
            clearTimeout(timer);
            resolve();
          };
          aud.onerror = () => {
            console.warn(`[preload] Không tải được âm thanh: ${srcUrl}`);
            clearTimeout(timer);
            resolve();
          };
          aud.src = srcUrl;
        })
      );
    }
  }

  let overallTimer: ReturnType<typeof setTimeout> | undefined;
  const overallTimeout = new Promise<void>((resolve) => {
    overallTimer = setTimeout(resolve, OVERALL_TIMEOUT_MS);
  });

  await Promise.race([Promise.all(promises), overallTimeout]);
  if (overallTimer) {
    clearTimeout(overallTimer);
  }
}
