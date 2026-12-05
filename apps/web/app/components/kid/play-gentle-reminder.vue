<template>
  <aside
    aria-live="polite"
    class="flex items-center justify-between gap-4 rounded-3xl border-[3px] border-warning-300 bg-warning-50 px-5 py-3.5 text-surface-900 shadow-[0_4px_0_var(--color-warning-300)]"
    data-testid="play-gentle-reminder"
    role="status"
  >
    <div class="flex items-center gap-3 min-w-0">
      <div
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-warning-100 text-warning-700"
      >
        <UIcon
          aria-hidden="true"
          class="h-6 w-6"
          :name="status === 'due' ? 'i-lucide-sun' : 'i-lucide-sparkles'"
        />
      </div>
      <div class="min-w-0 space-y-0.5">
        <p class="font-heading text-base font-bold text-surface-900">
          {{
            status === "due"
              ? "Đôi mắt bé cần nghỉ ngơi một chút!"
              : "Bé chơi sắp xong lượt hôm nay rồi!"
          }}
        </p>
        <p class="text-base text-surface-700">
          {{
            status === "due"
              ? "Bé có thể đứng dậy vươn vai hoặc uống một ngụm nước nhé."
              : "Bé chơi nốt ván này rồi mình cùng thư giãn ngoài màn hình nhé."
          }}
        </p>
      </div>
    </div>

    <button
      aria-label="Đã hiểu lời nhắc"
      class="flex min-h-16 min-w-16 shrink-0 items-center justify-center rounded-2xl border-[3px] border-warning-400 bg-white px-4 font-heading text-base font-bold text-surface-900 shadow-[0_4px_0_var(--color-warning-400)] transition-all active:translate-y-0.5 active:shadow-[0_2px_0_var(--color-warning-400)]"
      data-testid="play-gentle-reminder-dismiss"
      type="button"
      @click="emit('dismiss')"
    >
      <UIcon aria-hidden="true" class="h-6 w-6" name="i-lucide-check" />
    </button>
  </aside>
</template>

<script lang="ts" setup>
  defineProps<{
    status: "gentle-warning" | "due";
  }>();

  const emit = defineEmits<{
    dismiss: [];
  }>();
</script>
