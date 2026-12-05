/**
 * Luồng "nghe - nói theo - người lớn xác nhận" (`input-voice-pronunciation`).
 *
 * Máy trạng thái thuần trên **kịch bản cố định** (từ, âm, vần, câu ngắn): không sinh
 * văn bản, không trò chuyện tự do, không chấm điểm. Trạng thái không có trường điểm hay
 * âm thanh; chỉ có mã bước đã được người lớn xác nhận. Micro (nếu có) chỉ báo "bé đã
 * nói" qua sự kiện `speech-detected`; khi không có micro, luồng vẫn chạy đủ nhờ người
 * lớn xác nhận.
 */

export interface VoicePracticeStep {
  readonly id: string;
  /** Câu/âm/vần giọng mẫu đọc (đi qua kho mp3 giọng cô). */
  readonly text: string;
}

export type VoicePracticeMode = "mic-level" | "adult-only";

export type VoicePracticePhase = "listen" | "speak" | "confirm" | "finished";

export interface VoicePracticeState {
  readonly steps: readonly VoicePracticeStep[];
  readonly index: number;
  readonly phase: VoicePracticePhase;
  readonly mode: VoicePracticeMode;
  /** Mã các bước người lớn đã xác nhận "bé đã nói theo". */
  readonly confirmedStepIds: readonly string[];
}

export type VoicePracticeEvent =
  | { readonly type: "model-finished" }
  | { readonly type: "speech-detected" }
  | { readonly type: "adult-confirmed" }
  | { readonly type: "adult-retry" }
  /** Micro bị từ chối, không có, hoặc phụ huynh tắt giữa chừng. */
  | { readonly type: "mic-unavailable" };

export function createVoicePractice(
  steps: readonly VoicePracticeStep[],
  mode: VoicePracticeMode
): VoicePracticeState {
  return {
    steps,
    index: 0,
    phase: steps.length === 0 ? "finished" : "listen",
    mode,
    confirmedStepIds: [],
  };
}

export function currentVoiceStep(
  state: VoicePracticeState
): VoicePracticeStep | null {
  return state.steps[state.index] ?? null;
}

function advance(state: VoicePracticeState): VoicePracticeState {
  const step = currentVoiceStep(state);
  const confirmedStepIds = step
    ? [...state.confirmedStepIds, step.id]
    : state.confirmedStepIds;
  const index = state.index + 1;
  return {
    ...state,
    confirmedStepIds,
    index,
    phase: index >= state.steps.length ? "finished" : "listen",
  };
}

export function reduceVoicePractice(
  state: VoicePracticeState,
  event: VoicePracticeEvent
): VoicePracticeState {
  if (state.phase === "finished") {
    return state;
  }
  switch (event.type) {
    case "model-finished":
      if (state.phase !== "listen") {
        return state;
      }
      return {
        ...state,
        phase: state.mode === "adult-only" ? "confirm" : "speak",
      };
    case "speech-detected":
      return state.phase === "speak" ? { ...state, phase: "confirm" } : state;
    case "adult-confirmed":
      // Người lớn có thể xác nhận ngay khi bé nói xong, kể cả khi micro không bắt được.
      return state.phase === "speak" || state.phase === "confirm"
        ? advance(state)
        : state;
    case "adult-retry":
      return state.phase === "speak" || state.phase === "confirm"
        ? { ...state, phase: "listen" }
        : state;
    case "mic-unavailable":
      return {
        ...state,
        mode: "adult-only",
        phase: state.phase === "speak" ? "confirm" : state.phase,
      };
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}
