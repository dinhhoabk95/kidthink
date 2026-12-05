/**
 * Cổng giọng đọc của `intro` (inject): primitive KHÔNG biết Audio/TTS/mp3. Nó chỉ quyết định
 * KHI NÀO cần đọc gì (một `IntroSpeechRequest`) và phản ứng khi giọng đọc XONG (`onEnd`): khoá
 * input trong lúc câu hỏi của bước còn đọc (`BR-E000-12`) và mở khoá thẻ present/echo khi đã nghe
 * xong ít nhất một lần (`BR-E000-14`). Chuỗi mp3 -> TTS -> tín hiệu thị giác là việc của adapter.
 */

/**
 * - `card`: đọc thẻ present/echo (vào bước, hoặc nghe lại thẻ). `onEnd` = thẻ đã nghe xong.
 * - `prompt`: đọc câu hỏi của bước recognise/link/recall khi vào bước hoặc sau khi nhắc lại đích.
 * - `target-then-ask`: sau một lần chọn/nối sai, đọc lại đích rồi hỏi lại. `onEnd` = hỏi lại.
 * - `replay-prompt`: trẻ bấm Loa ở bước không phải thẻ; không có `onEnd` mang ý nghĩa luật.
 */
export type IntroSpeechKind =
  | "card"
  | "prompt"
  | "target-then-ask"
  | "replay-prompt";

export interface IntroSpeechRequest {
  readonly kind: IntroSpeechKind;
  /** Chỉ số bước toàn cục (qua mọi phân đoạn). */
  readonly stepIndex: number;
  readonly action: "present" | "echo" | "recognise" | "link" | "recall";
  readonly targetId: string;
  /**
   * Lời dẫn đọc TRƯỚC câu của bước theo đúng thứ tự: lời mốc của phân đoạn trước, khung chuyện
   * mở bài (một lần), lời dẫn cảnh của phân đoạn (một lần mỗi phân đoạn). Rỗng = không có.
   */
  readonly leadIn: readonly string[];
  /** `promptLine` (recognise/link/recall/echo) hoặc `narrationLine` (present), đã trim; nếu có. */
  readonly line: string | undefined;
}

export interface IntroVoice {
  /**
   * Bắt đầu đọc. Hợp đồng (khớp `AudioController.speakPrompt` thật):
   * 1. Lượt đọc đang chạy (nếu có) bị CẮT và `onEnd` của nó được gọi trước khi lượt mới bắt đầu.
   * 2. `onEnd` của lượt mới gọi đúng một lần khi đọc xong (đồng bộ nếu không có giọng).
   * 3. Trả `true` khi giọng đọc thật sự bắt đầu, `false` khi rơi xuống im lặng ngay (khi đó
   *    `onEnd` đã được gọi đồng bộ).
   */
  speak(request: IntroSpeechRequest, onEnd: () => void): boolean;
  /** Cắt lượt đọc đang chạy; `onEnd` của nó được gọi. Không có lượt nào thì không làm gì. */
  stop(): void;
}

/** Không có giọng (Node/test cũ): mọi lượt đọc xong ngay, input không bao giờ bị khoá. */
export const NO_VOICE: IntroVoice = {
  speak(_request, onEnd) {
    onEnd();
    return false;
  },
  stop() {
    // Không có lượt nào để cắt.
  },
};

/** Trần chờ câu hỏi của bước đọc xong rồi tự mở khoá (`BR-E000-12`, `BR-PNR-09`). */
export const INTRO_PROMPT_SETTLE_TIMEOUT_MS = 12_000;
