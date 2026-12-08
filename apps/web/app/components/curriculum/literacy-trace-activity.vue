<template>
  <section
    aria-label="Hoạt động luyện chữ"
    class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-5 sm:p-8 shadow-sm space-y-6"
    data-testid="literacy-trace-activity"
  >
    <header
      class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-surface-100 pb-4"
    >
      <div class="space-y-1.5">
        <p class="text-sm font-bold text-brand-700">
          Luyện chữ · {{ modeLabel }}
        </p>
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
        data-testid="literacy-trace-mode-badge"
      >
        <UIcon aria-hidden="true" class="w-5 h-5 shrink-0" name="i-lucide-pencil-line" />
        <span>{{ modeLabel }}</span>
      </span>
    </header>

    <!-- Lời nhắc + nghe lại âm mẫu (>= 64px) -->
    <div
      class="rounded-3xl bg-brand-50 border-3 border-brand-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
    >
      <div class="space-y-1 flex-1 min-w-[220px]">
        <p
          class="font-heading text-lg sm:text-xl font-bold leading-relaxed text-brand-900"
          data-testid="literacy-trace-prompt"
        >
          {{ payload.prompt_vi }}
        </p>
        <p
          aria-live="polite"
          class="text-sm font-semibold text-brand-700"
          data-testid="literacy-trace-audio-feedback"
          v-if="audioFeedbackText"
        >
          {{ audioFeedbackText }}
        </p>
      </div>

      <button
        class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] border-brand-700 bg-brand-600 text-surface-0 font-heading text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2.5 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer shrink-0"
        data-testid="literacy-trace-listen-btn"
        type="button"
        :aria-label="`Nghe âm: ${payload.spoken_phoneme}`"
        @click="handleListen"
      >
        <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-volume-2" />
        <span>Nghe âm</span>
      </button>
    </div>

    <LiteracyTraceChoiceBoard
      heading="Chạm vào chữ cái đúng"
      v-if="payload.mode === 'letter-recognition'"
      :activity-key="activity.key"
      :choices="payload.choices"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
    />

    <LiteracyTraceChoiceBoard
      item-noun="Tiếng"
      v-else-if="payload.mode === 'tone-mark'"
      :activity-key="activity.key"
      :choices="payload.choices"
      :heading="`Tiếng gốc “${payload.base_syllable}” — chạm tiếng có dấu thanh đúng`"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
    />

    <LiteracyTraceBlendBoard
      v-else-if="payload.mode === 'syllable-blend'"
      :activity-key="activity.key"
      :blend="payload.blend"
      :distractor-parts="payload.distractor_parts"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
    />

    <LiteracyTraceStrokeBoard
      v-else-if="payload.mode === 'stroke-trace'"
      :activity-key="activity.key"
      :guide="payload.guide"
      :strokes="payload.strokes"
      @assist="handleAssist"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
      @step-correct="handleStepCorrect"
    />

    <!-- Từ ví dụ: chạm để nghe -->
    <div class="space-y-2" data-testid="literacy-trace-examples">
      <p class="text-sm font-bold text-surface-600">Từ ví dụ</p>
      <div class="flex flex-wrap gap-3">
        <button
          class="min-h-16 min-w-16 px-4 py-2 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-900 font-heading text-lg font-bold inline-flex items-center gap-2 cursor-pointer active:translate-y-0.5"
          type="button"
          v-for="(example, idx) in payload.example_words"
          :key="`${example.word}-${idx}`"
          :aria-label="`Nghe từ ${example.word}`"
          :data-testid="`literacy-trace-example-${idx}`"
          @click="handleListenExample(example)"
        >
          <span aria-hidden="true" class="fallback-symbol" >{{ example.fallback.symbol }}</span>
          <span>{{ example.word }}</span>
        </button>
      </div>
    </div>

    <div
      aria-live="polite"
      class="rounded-2xl border-[3px] p-4 sm:p-5 flex items-start gap-3"
      data-testid="literacy-trace-feedback"
      v-if="feedbackText"
      :class="feedbackBannerClass"
    >
      <UIcon aria-hidden="true" class="w-6 h-6 mt-0.5 shrink-0" :name="feedbackIconName" />
      <p class="text-base sm:text-lg font-semibold leading-relaxed">
        {{ feedbackText }}
      </p>
    </div>

    <footer
      class="flex flex-wrap items-center justify-end gap-4 pt-4 border-t-2 border-surface-100"
      v-if="isSolved"
    >
      <button
        class="w-full sm:w-auto min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="literacy-trace-complete-btn"
        type="button"
        @click="handleCompleteActivity"
      >
        <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-sparkles" />
        <span>Hoàn thành hoạt động</span>
      </button>
    </footer>
  </section>
</template>

<script lang="ts" setup>
  import type {
    LiteracyTraceActivity,
    LiteracyTraceExampleWord,
    LiteracyTraceMode,
  } from "@mindkid/curriculum";
  import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
  import LiteracyTraceBlendBoard from "~/components/curriculum/literacy-trace/literacy-trace-blend-board.vue";
  import LiteracyTraceChoiceBoard from "~/components/curriculum/literacy-trace/literacy-trace-choice-board.vue";
  import LiteracyTraceStrokeBoard from "~/components/curriculum/literacy-trace/literacy-trace-stroke-board.vue";
  import {
    playCurriculumSound,
    playSpokenText,
    preloadSpeechVoices,
    stopActivityAudio,
  } from "~/utils/curriculum-sound";

  type FeedbackKind = "idle" | "step" | "retry" | "success";

  const MODE_LABELS: Record<LiteracyTraceMode, string> = {
    "letter-recognition": "Nhận diện chữ cái",
    "tone-mark": "Nghe dấu thanh",
    "syllable-blend": "Ghép vần nghe–chạm",
    "stroke-trace": "Tô nét trên ô ly",
  };

  const props = defineProps<{
    activity: LiteracyTraceActivity;
  }>();

  const emit = defineEmits<{
    complete: [activityKey: string];
  }>();

  const isSolved = ref<boolean>(false);
  const feedbackKind = ref<FeedbackKind>("idle");
  const feedbackText = ref<string>("");
  const audioFeedbackText = ref<string>("");

  const payload = computed(() => props.activity.payload);
  const modeLabel = computed<string>(() => MODE_LABELS[payload.value.mode]);

  const feedbackBannerClass = computed<string>(() => {
    if (feedbackKind.value === "success") {
      return "bg-success-50 border-success-300 text-success-900";
    }
    if (feedbackKind.value === "retry") {
      return "bg-retry-50 border-retry-400 text-retry-900";
    }
    return "bg-brand-50 border-brand-200 text-brand-900";
  });

  const feedbackIconName = computed<string>(() => {
    if (feedbackKind.value === "success") {
      return "i-lucide-party-popper";
    }
    if (feedbackKind.value === "retry") {
      return "i-lucide-lightbulb";
    }
    return "i-lucide-sparkles";
  });

  watch(
    () => props.activity.key,
    () => {
      isSolved.value = false;
      feedbackKind.value = "idle";
      feedbackText.value = "";
      audioFeedbackText.value = "";
      stopActivityAudio();
    }
  );

  let disposeVoices: () => void = () => undefined;
  onMounted(() => {
    disposeVoices = preloadSpeechVoices();
  });
  onBeforeUnmount(() => {
    disposeVoices();
    stopActivityAudio();
  });

  function describePlayback(
    mode: ReturnType<typeof playSpokenText>
  ): string {
    if (mode === "audio" || mode === "speech") {
      return "Đang phát âm mẫu cho bé.";
    }
    if (mode === "synth") {
      return "Đã bật âm thanh dịu nhẹ — bố mẹ hãy đọc âm mẫu cùng bé nhé.";
    }
    return "Bố mẹ hãy cùng đọc âm mẫu cho bé nghe nhé.";
  }

  function handleListen(): void {
    audioFeedbackText.value = describePlayback(
      playSpokenText(
        payload.value.spoken_phoneme,
        props.activity.assets?.audio_key,
        props.activity.fallback.audio_cue
      )
    );
  }

  function handleListenExample(example: LiteracyTraceExampleWord): void {
    audioFeedbackText.value = describePlayback(
      playSpokenText(
        example.spoken_text,
        undefined,
        example.fallback.audio_cue
      )
    );
  }

  function handleStepCorrect(): void {
    if (!isSolved.value) {
      playCurriculumSound("gentle-chime");
      feedbackKind.value = "step";
      feedbackText.value = "Đúng rồi! Bé tiếp tục nhé.";
    }
  }

  function handleAssist(): void {
    playCurriculumSound("gentle-chime");
    if (!isSolved.value) {
      feedbackKind.value = "step";
      feedbackText.value = "Mình cùng tô mẫu nhé! Bé sang nét tiếp theo thôi.";
    }
  }

  function handleGentleRetry(): void {
    playCurriculumSound("tap");
    if (!isSolved.value) {
      feedbackKind.value = "retry";
      feedbackText.value = payload.value.gentle_hint_vi;
    }
  }

  function handleSolved(): void {
    isSolved.value = true;
    feedbackKind.value = "success";
    feedbackText.value = payload.value.success_feedback_vi;
    playCurriculumSound("complete");
  }

  function handleCompleteActivity(): void {
    stopActivityAudio();
    playCurriculumSound("complete");
    emit("complete", props.activity.key);
  }
</script>

<style scoped>
  .fallback-symbol {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
