<template>
  <div
    class="inline-flex items-center gap-3 rounded-full border-[3px] border-warning-300 bg-warning-50 py-2 pl-4 pr-2 text-surface-900 shadow-[0_4px_0_var(--color-warning-300)]"
    data-testid="sandbox-idea-chip"
    v-if="idea"
  >
    <UIcon
      aria-hidden="true"
      class="h-5 w-5 shrink-0 text-warning-600"
      name="i-lucide-lightbulb"
    />
    <span class="font-heading text-base font-bold text-surface-900">
      {{ idea }}
    </span>
    <button
      aria-label="Bỏ qua gợi ý"
      class="flex min-h-16 min-w-16 shrink-0 items-center justify-center rounded-full border-2 border-warning-300 bg-white text-surface-700 transition-all active:scale-95"
      data-testid="sandbox-idea-dismiss-btn"
      type="button"
      @click="emit('dismiss', idea)"
    >
      <UIcon aria-hidden="true" class="h-5 w-5" name="i-lucide-x" />
    </button>
  </div>
</template>

<script lang="ts" setup>
  defineProps<{
    idea: string | null;
  }>();

  const emit = defineEmits<{
    dismiss: [idea: string];
  }>();
</script>
