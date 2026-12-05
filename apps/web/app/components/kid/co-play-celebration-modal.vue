<template>
  <div
    aria-label="Ăn mừng hoàn thành cùng nhau"
    aria-modal="true"
    class="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/60 p-4 backdrop-blur-sm select-none"
    data-testid="co-play-celebration-modal"
    role="dialog"
    ref="dialogRef"
  >
    <div
      class="w-full max-w-md space-y-6 rounded-3xl border-4 border-brand-200 bg-white p-6 text-center shadow-2xl sm:p-8"
    >
      <div class="flex justify-center">
        <div
          class="flex h-20 w-20 items-center justify-center rounded-full bg-warning-100 text-warning-600"
        >
          <UIcon
            aria-hidden="true"
            class="h-10 w-10"
            name="i-lucide-party-popper"
          />
        </div>
      </div>

      <div class="space-y-2">
        <h2 class="font-heading text-2xl font-bold text-surface-900">
          Cả nhà cùng chơi thật vui!
        </h2>
        <p class="text-base text-surface-600">
          Mọi người đều đã cố gắng và hoàn thành hoạt động cùng nhau.
        </p>
      </div>

      <ul
        class="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        data-testid="co-play-celebration-list"
      >
        <li
          class="flex items-center gap-2.5 rounded-2xl border-2 border-brand-200 bg-brand-50 px-4 py-3 text-left"
          data-testid="co-play-celebrated-player"
          v-for="playerId in celebration.celebratePlayerIds"
          :key="playerId"
        >
          <UIcon
            aria-hidden="true"
            class="h-5 w-5 shrink-0 text-warning-500"
            name="i-lucide-award"
          />
          <span class="font-heading text-base font-bold text-brand-900 truncate">
            {{ playerNames?.[playerId] || playerId }}
          </span>
        </li>
      </ul>

      <button
        class="flex min-h-16 min-w-16 w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-brand-700 bg-brand-600 px-6 font-heading text-lg font-bold text-white shadow-[0_4px_0_var(--color-brand-700)] transition-all active:translate-y-0.5 active:shadow-[0_2px_0_var(--color-brand-700)]"
        data-testid="co-play-celebration-continue-btn"
        type="button"
        @click="emit('continue')"
      >
        <UIcon aria-hidden="true" class="h-6 w-6" name="i-lucide-sparkles" />
        <span>Tiếp tục nào</span>
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type { CoPlayCelebration } from "@mindkid/game-engine";
  import { ref } from "vue";
  import { useFocusTrap } from "~/composables/play/use-focus-trap";

  defineProps<{
    celebration: CoPlayCelebration;
    playerNames?: Readonly<Record<string, string>>;
  }>();

  const emit = defineEmits<{
    continue: [];
  }>();

  const dialogRef = ref<HTMLElement | null>(null);
  useFocusTrap(dialogRef, ref(true), {
    onEscape: () => emit("continue"),
  });
</script>
