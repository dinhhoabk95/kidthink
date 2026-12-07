<template>
  <nav
    aria-label="Chuyển đổi chế độ chơi"
    class="inline-flex flex-wrap items-center gap-3 p-2 bg-surface-0 border-4 border-surface-200 rounded-3xl shadow-sm"
    data-testid="play-mode-switcher"
  >
    <NuxtLink
      class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] font-heading text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2.5 transition-transform duration-150 active:translate-y-0.5"
      data-testid="play-mode-today"
      to="/play/today"
      :aria-current="activeMode === 'today' ? 'page' : undefined"
      :class="
        activeMode === 'today'
          ? 'border-brand-600 bg-brand-600 text-surface-0 shadow-sm'
          : 'border-surface-200 bg-surface-50 text-surface-800'
      "
    >
      <UIcon
        aria-hidden="true"
        class="w-6 h-6 shrink-0"
        name="i-lucide-sun"
      />
      <span>Hôm nay của bé</span>
    </NuxtLink>

    <NuxtLink
      class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] font-heading text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2.5 transition-transform duration-150 active:translate-y-0.5"
      data-testid="play-mode-explore"
      to="/play/explore"
      :aria-current="activeMode === 'explore' ? 'page' : undefined"
      :class="
        activeMode === 'explore'
          ? 'border-brand-600 bg-brand-600 text-surface-0 shadow-sm'
          : 'border-surface-200 bg-surface-50 text-surface-800'
      "
    >
      <UIcon
        aria-hidden="true"
        class="w-6 h-6 shrink-0"
        name="i-lucide-compass"
      />
      <span>Khám phá tự do</span>
    </NuxtLink>
  </nav>
</template>

<script lang="ts" setup>
  defineProps<{
    activeMode: "today" | "explore";
  }>();
</script>
