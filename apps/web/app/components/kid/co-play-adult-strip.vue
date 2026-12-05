<template>
  <section
    aria-label="Gợi ý trò chuyện dành cho người lớn"
    class="flex items-center justify-between gap-4 rounded-3xl border-[3px] border-surface-300 bg-surface-100 px-5 py-3 text-surface-800"
    data-testid="co-play-adult-strip"
    v-if="dialogicPromptsVi.length > 0"
  >
    <div class="flex items-center gap-3 min-w-0">
      <div
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700"
      >
        <UIcon
          aria-hidden="true"
          class="h-6 w-6"
          name="i-lucide-message-circle-question"
        />
      </div>
      <div class="min-w-0 space-y-0.5">
        <p class="font-heading text-base font-bold text-surface-900">
          Gợi ý hỏi bé (dành cho người lớn)
        </p>
        <p
          class="text-base text-surface-700"
          data-testid="co-play-adult-prompt-text"
        >
          {{ currentPrompt }}
        </p>
      </div>
    </div>

    <button
      aria-label="Xem gợi ý tiếp theo"
      class="flex min-h-16 min-w-16 shrink-0 items-center justify-center rounded-2xl border-[3px] border-surface-300 bg-white px-4 font-heading text-base font-bold text-surface-800 shadow-[0_4px_0_var(--color-surface-300)] transition-all active:translate-y-0.5"
      data-testid="co-play-adult-next-btn"
      type="button"
      v-if="dialogicPromptsVi.length > 1"
      @click="nextPrompt"
    >
      <UIcon aria-hidden="true" class="h-6 w-6" name="i-lucide-chevron-right" />
    </button>
  </section>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from "vue";

  const props = defineProps<{
    dialogicPromptsVi: readonly string[];
  }>();

  const currentIndex = ref(0);

  watch(
    () => props.dialogicPromptsVi,
    () => {
      currentIndex.value = 0;
    }
  );

  const currentPrompt = computed<string>(() => {
    if (props.dialogicPromptsVi.length === 0) {
      return "";
    }
    return props.dialogicPromptsVi[
      currentIndex.value % props.dialogicPromptsVi.length
    ] ?? "";
  });

  function nextPrompt(): void {
    if (props.dialogicPromptsVi.length <= 1) {
      return;
    }
    currentIndex.value =
      (currentIndex.value + 1) % props.dialogicPromptsVi.length;
  }
</script>
