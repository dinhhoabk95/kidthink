import type { TeacherVoiceText } from "@mindkid/game-engine";
import { onUnmounted } from "vue";
import {
  playTeacherVoice,
  stopTeacherVoice,
} from "~/composables/play/teacher-voice-player";

export interface UseSpeechReturn {
  readonly speak: (text: TeacherVoiceText) => boolean;
  readonly cancel: () => void;
}

/**
 * Đọc to câu dẫn tiếng Việt trên bề mặt trẻ (`BR-CCE-08`, `BR-ENG-10`, `BR-A11-11`)
 * bằng mp3 giọng cô `teacher-v1` (`BR-PNR-05`) — không dùng Web Speech API.
 */
export function useSpeech(): UseSpeechReturn {
  let speaking = false;

  function speak(text: TeacherVoiceText): boolean {
    if (typeof text === "string" && text.trim().length === 0) {
      return false;
    }
    if (Array.isArray(text) && text.length === 0) {
      return false;
    }
    speaking = playTeacherVoice(text);
    return speaking;
  }

  function cancel(): void {
    speaking = false;
    stopTeacherVoice();
  }

  onUnmounted(() => {
    if (speaking) {
      cancel();
    }
  });

  return { speak, cancel };
}
