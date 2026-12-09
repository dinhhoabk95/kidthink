<template>
  <section
    aria-label="Trò chuyện cùng bé"
    class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-5 sm:p-8 shadow-sm space-y-6"
    data-testid="inquiry-dialogue-activity"
  >
    <header
      class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-surface-100 pb-4"
    >
      <div class="space-y-1.5">
        <p class="text-sm font-bold text-brand-700">Trò chuyện cùng bé</p>
        <h2
          class="font-heading text-2xl sm:text-3xl font-bold leading-snug text-surface-900"
        >
          {{ activity.title_vi }}
        </h2>
        <p class="text-base leading-relaxed text-surface-700">
          {{ activity.summary_vi }}
        </p>
      </div>

      <span
        class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-50 border-2 border-brand-200 text-base font-bold text-brand-800 shrink-0"
        data-testid="inquiry-focus-badge"
      >
        <UIcon aria-hidden="true" class="w-5 h-5 shrink-0" name="i-lucide-messages-square" />
        <span>{{ focusLabel }}</span>
      </span>
    </header>

    <!-- Tranh tình huống -->
    <div
      class="rounded-3xl bg-brand-50 border-3 border-brand-200 p-4 sm:p-5 space-y-4"
      data-testid="inquiry-scene"
    >
      <p
        aria-hidden="true"
        class="flex flex-wrap items-center justify-center gap-4 text-5xl sm:text-6xl select-none inquiry-symbols"
        data-testid="inquiry-scene-symbols"
      >
        <span v-for="(symbol, index) in payload.scene_symbols" :key="`${symbol}-${index}`" >{{
          symbol
        }}</span>
      </p>
      <p
        class="font-heading text-lg sm:text-xl font-bold leading-relaxed text-brand-900"
        data-testid="inquiry-scenario"
      >
        {{ payload.scenario_vi }}
      </p>
      <button
        aria-label="Nghe tình huống"
        class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] border-brand-300 bg-surface-0 text-brand-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
        data-testid="inquiry-listen-scenario-btn"
        type="button"
        @click="handleListen(payload.scenario_vi)"
      >
        <UIcon aria-hidden="true" class="w-5 h-5 shrink-0" name="i-lucide-volume-2" />
        <span>Nghe tình huống</span>
      </button>
    </div>

    <!-- Câu hỏi mở từng bước -->
    <div class="space-y-4" v-if="!isDone">
      <p
        class="text-sm font-bold text-brand-700 tabular-nums"
        data-testid="inquiry-question-counter"
      >
        Câu hỏi {{ questionIndex + 1 }} / {{ totalQuestions }}
      </p>
      <h3
        class="font-heading text-xl sm:text-2xl font-bold leading-relaxed text-surface-900 rounded-2xl border-[3px] border-surface-200 bg-surface-0 p-4 outline-none"
        data-testid="inquiry-question"
        tabindex="-1"
        ref="questionRef"
      >
        {{ currentQuestion }}
      </h3>
      <button
        aria-label="Nghe câu hỏi"
        class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] border-brand-300 bg-surface-0 text-brand-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
        data-testid="inquiry-listen-question-btn"
        type="button"
        @click="handleListen(currentQuestion)"
      >
        <UIcon aria-hidden="true" class="w-5 h-5 shrink-0" name="i-lucide-volume-2" />
        <span>Nghe câu hỏi</span>
      </button>

      <div class="space-y-2" data-testid="inquiry-thought-starters">
        <p class="text-sm font-bold text-surface-700">Gợi ý để bé nghĩ cùng</p>
        <ul class="flex flex-wrap gap-2.5">
          <li
            class="px-4 py-2.5 rounded-full border-2 border-retry-300 bg-retry-50 text-base font-semibold text-retry-900"
            data-testid="inquiry-thought-starter"
            v-for="starter in payload.thought_starters"
            :key="starter"
          >
            {{ starter }}
          </li>
        </ul>
      </div>

      <div
        class="rounded-2xl bg-brand-50 border-2 border-brand-200 px-5 py-3.5 flex items-start gap-2.5 text-base leading-relaxed text-brand-900"
        data-testid="inquiry-adult-tip"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 mt-1 shrink-0 text-brand-700"
          name="i-lucide-heart-handshake"
        />
        <span>{{ payload.adult_facilitation_tip_vi }}</span>
      </div>
    </div>

    <p
      aria-live="polite"
      class="rounded-2xl border-[3px] border-success-300 bg-success-50 p-4 text-base sm:text-lg font-semibold text-success-900"
      data-testid="inquiry-closing-message"
      id="inquiry-closing-message"
      v-else
    >
      {{ payload.closing_message_vi }}
    </p>

    <!-- Không chấm đúng/sai: "Bé xong rồi" luôn bấm được; bước 2 mới chuyển hoạt động -->
    <footer
      class="flex flex-wrap items-center justify-end gap-4 pt-4 border-t-2 border-surface-100"
    >
      <button
        class="w-full sm:w-auto min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-brand-300 bg-brand-50 text-brand-800 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="inquiry-next-question-btn"
        type="button"
        v-if="!isDone && hasNextQuestion"
        @click="handleNextQuestion"
      >
        <span>Câu tiếp</span>
        <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-arrow-right" />
      </button>
      <button
        class="w-full sm:w-auto min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="inquiry-complete-btn"
        type="button"
        v-if="!isDone"
        @click="handleDone"
      >
        <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-sparkles" />
        <span>Bé xong rồi</span>
      </button>
      <button
        aria-describedby="inquiry-closing-message"
        class="w-full sm:w-auto min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="inquiry-continue-btn"
        type="button"
        v-else
        ref="continueRef"
        @click="handleContinue"
      >
        <span>Tiếp tục</span>
        <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-arrow-right" />
      </button>
    </footer>
  </section>
</template>

<script lang="ts" setup>
  import type {
    InquiryDialogueActivity,
    InquiryDialogueFocus,
  } from "@mindkid/curriculum";
  import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
  import {
    playCurriculumSound,
    playSpokenText,
    preloadSpeechVoices,
    stopActivityAudio,
  } from "~/utils/curriculum-sound";

  const FOCUS_LABELS: Record<InquiryDialogueFocus, string> = {
    p4c: "Triết học nhí",
    sel: "Cảm xúc và kết nối",
    "show-tell": "Bé kể chuyện",
    "media-literacy": "Nhìn hình ảnh cùng bé",
  };

  const props = defineProps<{
    activity: InquiryDialogueActivity;
  }>();

  const emit = defineEmits<{
    complete: [activityKey: string];
  }>();

  const questionIndex = ref<number>(0);
  const isDone = ref<boolean>(false);
  const questionRef = ref<HTMLElement | null>(null);
  const continueRef = ref<HTMLButtonElement | null>(null);

  const payload = computed(() => props.activity.payload);
  const focusLabel = computed<string>(() => FOCUS_LABELS[payload.value.focus]);
  const totalQuestions = computed<number>(
    () => payload.value.open_questions.length
  );
  const currentQuestion = computed<string>(
    () => payload.value.open_questions[questionIndex.value] ?? ""
  );
  const hasNextQuestion = computed<boolean>(
    () => questionIndex.value < totalQuestions.value - 1
  );

  watch(
    () => props.activity.key,
    () => {
      stopActivityAudio();
      questionIndex.value = 0;
      isDone.value = false;
    }
  );

  // Nạp sớm danh sách giọng để lần chạm "Nghe" đầu tiên đã thấy giọng vi.
  let disposeVoices: () => void = () => undefined;
  onMounted(() => {
    disposeVoices = preloadSpeechVoices();
  });
  onBeforeUnmount(() => {
    disposeVoices();
    stopActivityAudio();
  });

  // Giọng đọc: speechSynthesis vi-VN, không có thì cue dịu của hoạt động.
  function handleListen(text: string): void {
    playSpokenText(text, undefined, props.activity.fallback.audio_cue);
  }

  async function handleNextQuestion(): Promise<void> {
    if (!hasNextQuestion.value) {
      return;
    }
    stopActivityAudio();
    playCurriculumSound("tap");
    questionIndex.value += 1;
    // Giữ tiêu điểm bàn phím/đọc màn hình ở câu hỏi mới.
    await nextTick();
    questionRef.value?.focus();
  }

  async function handleDone(): Promise<void> {
    stopActivityAudio();
    isDone.value = true;
    playCurriculumSound("complete");
    await nextTick();
    continueRef.value?.focus();
  }

  function handleContinue(): void {
    emit("complete", props.activity.key);
  }
</script>

<style scoped>
  .inquiry-symbols {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
