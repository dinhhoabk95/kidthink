<template>
  <section
    class="space-y-5 rounded-3xl border-4 border-surface-200 bg-white p-6 text-center"
    data-testid="voice-practice"
    :data-mode="state.mode"
    :data-phase="state.phase"
  >
    <template v-if="state.phase !== 'finished' && step">
      <p class="font-semibold text-base text-surface-600" data-testid="voice-progress">
        Bước {{ state.index + 1 }} / {{ state.steps.length }}
      </p>
      <p class="font-bold font-heading text-5xl text-brand-700" data-testid="voice-text">
        {{ step.text }}
      </p>
      <p class="font-semibold text-lg text-surface-800" data-testid="voice-hint" role="status" >
        {{ HINTS[state.phase] }}
      </p>

      <div class="flex flex-wrap items-center justify-center gap-3">
        <button
          class="btn-audio-speak min-h-16 min-w-16"
          data-testid="voice-replay"
          type="button"
          @click="playModel"
        >
          Nghe lại
        </button>
        <template v-if="state.phase === 'speak' || state.phase === 'confirm'">
          <button
            class="btn-primary min-h-16 min-w-16"
            data-testid="voice-confirm"
            type="button"
            @click="dispatch({ type: 'adult-confirmed' })"
          >
            Bé đã nói theo
          </button>
          <button
            class="btn-secondary min-h-16 min-w-16"
            data-testid="voice-retry"
            type="button"
            @click="retry"
          >
            Nói lại
          </button>
        </template>
      </div>
    </template>

    <p class="font-bold text-2xl text-success-700" data-testid="voice-finished" role="status" v-else >
      Bé giỏi quá! Đã nói theo xong.
    </p>
  </section>
</template>

<script lang="ts" setup >
import {
  createVoicePractice,
  currentVoiceStep,
  reduceVoicePractice,
  type VoicePracticeEvent,
  type VoicePracticePhase,
  type VoicePracticeState,
  type VoicePracticeStep,
} from "@mindkid/game-engine/input";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useSpeech } from "~/composables/play/use-speech";
import { useSensorConsent } from "~/composables/use-sensor-consent";
import {
  browserMicLevelDeps,
  type MicLevelMonitor,
  startMicLevelMonitor,
} from "~/utils/mic-level";

/**
 * Luyện nghe - nói theo trên kịch bản cố định (`input-voice-pronunciation`). Giọng mẫu
 * qua mp3 giọng cô; micro (nếu phụ huynh đã bật) chỉ báo bé đã nói bằng mức âm lượng;
 * người lớn luôn là bên xác nhận, không chấm điểm. Không ghi âm, không mạng.
 */
const props = withDefaults(
  defineProps<{
    steps: readonly VoicePracticeStep[];
    listenDelayMs?: number;
  }>(),
  { listenDelayMs: 2200 }
);

const emit = defineEmits<{ finished: [confirmedStepIds: readonly string[]] }>();

const HINTS: Readonly<Record<Exclude<VoicePracticePhase, "finished">, string>> = {
  listen: "Nghe cô đọc nhé",
  speak: "Đến lượt bé nói theo nào",
  confirm: "Người lớn: bé đã nói theo chưa?",
};

const sensors = useSensorConsent();
const speech = useSpeech();

const state = ref<VoicePracticeState>(
  createVoicePractice(props.steps, "adult-only")
);
const step = computed(() => currentVoiceStep(state.value));

let monitor: MicLevelMonitor | null = null;
let unregisterSensor: (() => void) | null = null;
let listenTimer: ReturnType<typeof setTimeout> | null = null;
let disposed = false;

function dispatch(event: VoicePracticeEvent): void {
  state.value = reduceVoicePractice(state.value, event);
}

function playModel(): void {
  const current = step.value;
  if (current) {
    speech.speak(current.text);
  }
}

function retry(): void {
  dispatch({ type: "adult-retry" });
}

function clearListenTimer(): void {
  if (listenTimer !== null) {
    clearTimeout(listenTimer);
    listenTimer = null;
  }
}

function releaseMic(): void {
  unregisterSensor?.();
  unregisterSensor = null;
  monitor?.stop();
  monitor = null;
}

async function startMic(): Promise<void> {
  const deps = browserMicLevelDeps();
  if (!(deps && sensors.consent.value.microphone)) {
    return;
  }
  let started: MicLevelMonitor;
  try {
    started = await startMicLevelMonitor(deps, {
      onUtteranceEnd: () => dispatch({ type: "speech-detected" }),
    });
  } catch {
    // Micro bị từ chối hoặc không có: chạy tiếp với người lớn xác nhận, không báo lỗi cho bé.
    dispatch({ type: "mic-unavailable" });
    return;
  }
  // Trong lúc chờ quyền: thẻ đã bị gỡ hoặc phụ huynh đã tắt micro thì đóng luồng ngay.
  if (disposed || !sensors.consent.value.microphone) {
    started.stop();
    dispatch({ type: "mic-unavailable" });
    return;
  }
  monitor = started;
  state.value = { ...state.value, mode: "mic-level" };
  unregisterSensor = sensors.registerActive("microphone", () => {
    releaseMic();
    dispatch({ type: "mic-unavailable" });
  });
}

function beginListen(): void {
  clearListenTimer();
  playModel();
  listenTimer = setTimeout(
    () => dispatch({ type: "model-finished" }),
    props.listenDelayMs
  );
}

watch(
  () => [state.value.phase, state.value.index] as const,
  ([phase]) => {
    clearListenTimer();
    if (phase === "listen") {
      beginListen();
    }
    if (phase === "finished") {
      releaseMic();
      emit("finished", state.value.confirmedStepIds);
    }
  }
);

onMounted(async () => {
  sensors.load();
  // Thử bật micro trước để biết chế độ rồi mới phát giọng mẫu đầu tiên.
  await startMic();
  if (!disposed && state.value.phase === "listen") {
    beginListen();
  }
});

onUnmounted(() => {
  disposed = true;
  clearListenTimer();
  releaseMic();
  speech.cancel();
});
</script>
