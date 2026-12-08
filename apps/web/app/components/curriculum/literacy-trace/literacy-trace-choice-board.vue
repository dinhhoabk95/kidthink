<template>
  <div class="space-y-4" data-testid="literacy-trace-choice-board">
    <p
      class="text-base font-bold text-surface-700"
      data-testid="literacy-choice-heading"
    >
      {{ heading }}
    </p>

    <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
      <button
        class="min-h-24 min-w-16 p-4 rounded-3xl border-4 flex items-center justify-center gap-2 font-heading text-5xl font-bold transition-transform duration-150 active:translate-y-1 cursor-pointer disabled:cursor-default"
        type="button"
        v-for="choice in shuffledChoices"
        :key="choice.choice_key"
        :aria-label="`${itemNoun} ${choice.grapheme}`"
        :aria-pressed="solvedKey === choice.choice_key"
        :class="resolveChoiceClass(choice.choice_key)"
        :data-testid="`literacy-choice-${choice.choice_key}`"
        :disabled="solvedKey !== null"
        @click="handleTapChoice(choice)"
      >
        <span>{{ choice.grapheme }}</span>
        <UIcon
          aria-hidden="true"
          class="w-6 h-6 text-success-700 shrink-0"
          name="i-lucide-check-circle-2"
          v-if="solvedKey === choice.choice_key"
        />
        <UIcon
          aria-hidden="true"
          class="w-6 h-6 text-retry-700 shrink-0"
          name="i-lucide-lightbulb"
          v-else-if="retryKey === choice.choice_key"
        />
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type { LiteracyTraceChoice } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import { playSpokenText } from "~/utils/curriculum-sound";
  import { seededShuffle } from "~/utils/seeded-shuffle";

  const props = withDefaults(
    defineProps<{
      activityKey: string;
      heading: string;
      itemNoun?: string;
      choices: readonly LiteracyTraceChoice[];
    }>(),
    { itemNoun: "Chữ" }
  );

  const emit = defineEmits<{
    "gentle-retry": [];
    solved: [];
  }>();

  const solvedKey = ref<string | null>(null);
  const retryKey = ref<string | null>(null);

  const shuffledChoices = computed<readonly LiteracyTraceChoice[]>(() =>
    seededShuffle(props.choices, props.activityKey, {
      isRevealing: (arranged) => arranged[0]?.is_target === true,
    })
  );

  watch(
    () => props.activityKey,
    () => {
      solvedKey.value = null;
      retryKey.value = null;
    }
  );

  function resolveChoiceClass(choiceKey: string): string {
    if (solvedKey.value === choiceKey) {
      return "bg-success-50 border-success-400 text-surface-900";
    }
    if (retryKey.value === choiceKey) {
      return "bg-retry-50 border-retry-400 text-retry-900";
    }
    return "bg-surface-0 border-surface-200 text-surface-800";
  }

  function handleTapChoice(choice: LiteracyTraceChoice): void {
    if (solvedKey.value !== null) {
      return;
    }
    // Board chỉ đọc chữ vừa chạm (im lặng nếu không có giọng vi); cue tap/complete do parent phát.
    playSpokenText(choice.spoken_text, undefined, undefined, {
      cueFallback: false,
    });
    if (!choice.is_target) {
      retryKey.value = choice.choice_key;
      emit("gentle-retry");
      return;
    }
    retryKey.value = null;
    solvedKey.value = choice.choice_key;
    // Chỉ phát tín hiệu cuối để không chồng âm báo.
    emit("solved");
  }
</script>
