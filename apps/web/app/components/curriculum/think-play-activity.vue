<template>
  <section
    aria-label="Hoạt động trò chơi tư duy"
    class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-5 sm:p-8 shadow-sm space-y-6"
    data-testid="think-play-activity"
  >
    <header
      class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-surface-100 pb-4"
    >
      <div class="space-y-1.5">
        <p class="text-sm font-bold text-brand-700">
          Trò chơi tư duy · {{ templateLabel }}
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
        data-testid="think-play-template-badge"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-puzzle"
        />
        <span>{{ templateLabel }}</span>
      </span>
    </header>

    <!-- Lời nhắc kèm nút nghe giọng đọc / WebAudio fallback (>= 64px) -->
    <div
      class="rounded-3xl bg-brand-50 border-3 border-brand-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
    >
      <div class="space-y-1 flex-1 min-w-[220px]">
        <p
          class="font-heading text-lg sm:text-xl font-bold leading-relaxed text-brand-900"
          data-testid="think-play-prompt"
        >
          {{ payloadView.prompt_vi }}
        </p>
        <p
          aria-live="polite"
          class="text-sm font-semibold text-brand-700"
          data-testid="think-play-audio-feedback"
          v-if="audioFeedbackText"
        >
          {{ audioFeedbackText }}
        </p>
      </div>

      <button
        class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] border-brand-700 bg-brand-600 text-surface-0 font-heading text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2.5 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer shrink-0"
        data-testid="think-play-listen-btn"
        type="button"
        :aria-label="`Nghe lời nhắc: ${payloadView.prompt_vi}`"
        @click="handleListenPrompt"
      >
        <UIcon
          aria-hidden="true"
          class="w-6 h-6 shrink-0"
          name="i-lucide-volume-2"
        />
        <span>Nghe lời nhắc</span>
      </button>
    </div>

    <!-- Khu vực tương tác của từng mẫu think-play -->
    <ThinkPlayPickBoard
      v-if="payloadView.template === 'pick'"
      :activity-key="activity.key"
      :items="payloadView.items"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
      @step-correct="handleStepCorrect"
    />

    <ThinkPlayPairMatchBoard
      v-else-if="payloadView.template === 'pair-match'"
      :activity-key="activity.key"
      :items="payloadView.items"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
      @step-correct="handleStepCorrect"
    />

    <ThinkPlaySortGroupsBoard
      v-else-if="payloadView.template === 'sort-groups'"
      :activity-key="activity.key"
      :items="payloadView.items"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
      @step-correct="handleStepCorrect"
    />

    <ThinkPlaySequencePatternBoard
      v-else-if="payloadView.template === 'sequence-pattern'"
      :activity-key="activity.key"
      :items="payloadView.items"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
      @step-correct="handleStepCorrect"
    />

    <ThinkPlayMemoryCardsBoard
      v-else-if="payloadView.template === 'memory-cards'"
      :activity-key="activity.key"
      :items="payloadView.items"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
      @step-correct="handleStepCorrect"
    />

    <ThinkPlayShapePuzzleBoard
      v-else-if="payloadView.template === 'shape-puzzle'"
      :activity-key="activity.key"
      :items="payloadView.items"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
      @step-correct="handleStepCorrect"
    />

    <ThinkPlayGridCommandBoard
      v-else-if="payloadView.template === 'grid-command' && payloadView.grid"
      :activity-key="activity.key"
      :grid="payloadView.grid"
      :items="payloadView.items"
      @gentle-retry="handleGentleRetry"
      @solved="handleSolved"
      @step-correct="handleStepCorrect"
    />

    <!-- Phản hồi khích lệ hoặc gợi ý hổ phách dịu nhẹ (không đỏ, không trừ điểm) -->
    <div
      aria-live="polite"
      class="rounded-2xl border-[3px] p-4 sm:p-5 flex items-start gap-3"
      data-testid="think-play-feedback"
      v-if="feedbackText"
      :class="feedbackBannerClass"
    >
      <UIcon
        aria-hidden="true"
        class="w-6 h-6 mt-0.5 shrink-0"
        :name="feedbackIconName"
      />
      <p class="text-base sm:text-lg font-semibold leading-relaxed">
        {{ feedbackText }}
      </p>
    </div>

    <!-- Nút hoàn thành hoạt động (>= 64px) xuất hiện khi trẻ hoàn tất thử thách -->
    <footer
      class="flex flex-wrap items-center justify-end gap-4 pt-4 border-t-2 border-surface-100"
      v-if="isSolved"
    >
      <button
        class="w-full sm:w-auto min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="think-play-complete-btn"
        type="button"
        @click="handleCompleteActivity"
      >
        <UIcon
          aria-hidden="true"
          class="w-6 h-6 shrink-0"
          name="i-lucide-sparkles"
        />
        <span>Hoàn thành hoạt động</span>
      </button>
    </footer>
  </section>
</template>

<script lang="ts" setup>
  import type {
    ThinkPlayActivity,
    ThinkPlayItem,
    ThinkPlayTemplate,
  } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import ThinkPlayGridCommandBoard from "~/components/curriculum/think-play/think-play-grid-command-board.vue";
  import ThinkPlayMemoryCardsBoard from "~/components/curriculum/think-play/think-play-memory-cards-board.vue";
  import ThinkPlayPairMatchBoard from "~/components/curriculum/think-play/think-play-pair-match-board.vue";
  import ThinkPlayPickBoard from "~/components/curriculum/think-play/think-play-pick-board.vue";
  import ThinkPlaySequencePatternBoard from "~/components/curriculum/think-play/think-play-sequence-pattern-board.vue";
  import ThinkPlayShapePuzzleBoard from "~/components/curriculum/think-play/think-play-shape-puzzle-board.vue";
  import ThinkPlaySortGroupsBoard from "~/components/curriculum/think-play/think-play-sort-groups-board.vue";
  import {
    playActivityAudioWithFallback,
    playCurriculumSound,
  } from "~/utils/curriculum-sound";

  type FeedbackKind = "idle" | "step" | "retry" | "success";

  const TEMPLATE_LABELS: Record<ThinkPlayTemplate, string> = {
    pick: "Chọn đáp án đúng",
    "pair-match": "Ghép đôi tương ứng",
    "sort-groups": "Phân loại vào giỏ",
    "sequence-pattern": "Sắp xếp theo thứ tự",
    "memory-cards": "Lật thẻ ghi nhớ",
    "shape-puzzle": "Ghép hình khớp bóng",
    "grid-command": "Lập trình bước đi",
  };

  const props = defineProps<{
    activity: ThinkPlayActivity;
  }>();

  const emit = defineEmits<{
    complete: [activityKey: string];
  }>();

  const isSolved = ref<boolean>(false);
  const feedbackKind = ref<FeedbackKind>("idle");
  const feedbackText = ref<string>("");
  const audioFeedbackText = ref<string>("");

  const payloadView = computed(() => props.activity.payload);

  const templateLabel = computed<string>(
    () => TEMPLATE_LABELS[payloadView.value.template]
  );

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
    }
  );

  function handleListenPrompt(): void {
    const mode = playActivityAudioWithFallback(
      props.activity.assets?.audio_key,
      props.activity.fallback.audio_cue
    );
    if (mode === "audio") {
      audioFeedbackText.value = "Đang phát giọng đọc hướng dẫn cho bé.";
      return;
    }
    if (mode === "synth") {
      audioFeedbackText.value =
        "Đã bật âm thanh dịu nhẹ — bố mẹ hãy đọc lời nhắc cùng bé nhé.";
      return;
    }
    audioFeedbackText.value = "Bố mẹ hãy cùng đọc lời nhắc cho bé nghe nhé.";
  }

  function handleStepCorrect(item?: ThinkPlayItem): void {
    if (item) {
      playActivityAudioWithFallback(
        item.audio_asset_key,
        item.fallback.audio_cue
      );
    } else {
      playCurriculumSound("gentle-chime");
    }
    if (!isSolved.value) {
      feedbackKind.value = "step";
      feedbackText.value = item
        ? `Đúng rồi! Bé vừa chọn “${item.label}”.`
        : "Đúng rồi! Bé tiếp tục nhé.";
    }
  }

  function handleGentleRetry(): void {
    playCurriculumSound("tap");
    if (!isSolved.value) {
      feedbackKind.value = "retry";
      feedbackText.value = payloadView.value.gentle_hint_vi;
    }
  }

  function handleSolved(): void {
    isSolved.value = true;
    feedbackKind.value = "success";
    feedbackText.value = payloadView.value.success_feedback_vi;
    playCurriculumSound("complete");
  }

  function handleCompleteActivity(): void {
    playCurriculumSound("complete");
    emit("complete", props.activity.key);
  }
</script>

