<template>
  <div
    aria-live="polite"
    class="flex items-center justify-between gap-4 rounded-3xl border-[3px] border-brand-300 bg-brand-50 px-5 py-3 text-brand-900 shadow-[0_4px_0_var(--color-brand-300)]"
    data-testid="turn-cue-banner"
    role="status"
    v-if="cue"
  >
    <div class="flex items-center gap-3 min-w-0">
      <div
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white"
      >
        <UIcon
          aria-hidden="true"
          class="h-6 w-6"
          name="i-lucide-user-round"
        />
      </div>
      <div class="min-w-0">
        <p class="font-heading text-lg font-bold text-brand-900 truncate">
          Đến lượt của {{ playerLabel || cue.playerId }}
        </p>
        <p class="text-base text-brand-700" v-if="cue.visual">
          Hãy chạm vào màn hình khi bé sẵn sàng nhé!
        </p>
      </div>
    </div>

    <button
      aria-label="Đọc lại lượt chơi"
      class="flex min-h-16 min-w-16 shrink-0 items-center justify-center rounded-2xl border-[3px] border-brand-400 bg-white px-4 font-heading text-base font-bold text-brand-700 shadow-[0_4px_0_var(--color-brand-300)] transition-all active:translate-y-0.5 active:shadow-[0_2px_0_var(--color-brand-300)]"
      data-testid="turn-cue-announce-btn"
      type="button"
      @click="emit('announce', cue)"
    >
      <UIcon aria-hidden="true" class="h-6 w-6" name="i-lucide-volume-2" />
    </button>
  </div>
</template>

<script lang="ts" setup>
  export interface TurnCueBannerData {
    readonly playerId: string;
    readonly visual: boolean;
    readonly voice: boolean;
  }

  defineProps<{
    cue: TurnCueBannerData | null;
    playerLabel?: string;
  }>();

  const emit = defineEmits<{
    announce: [cue: TurnCueBannerData];
  }>();
</script>
