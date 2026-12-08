<template>
  <div class="space-y-6" data-testid="creative-lab-collage-mix-board">
    <!-- Pha màu: chọn tối đa hai màu -->
    <div class="space-y-2">
      <p class="text-base font-bold text-surface-700">
        Chọn hai màu để pha thành màu mới
      </p>
      <div class="flex flex-wrap items-center gap-3">
        <button
          class="min-h-16 min-w-16 rounded-full border-4 inline-flex items-center justify-center cursor-pointer transition-transform duration-150 active:translate-y-0.5"
          type="button"
          v-for="token in paletteTokens"
          :key="token"
          :aria-label="`Chọn màu ${token}`"
          :aria-pressed="selectedTokens.includes(token)"
          :class="[
            PALETTE_CLASS_MAP[token].swatch,
            selectedTokens.includes(token) ? 'ring-4 ring-surface-900' : '',
          ]"
          :data-testid="`mix-color-${token}`"
          @click="handleToggleColor(token)"
        />
        <span aria-hidden="true" class="text-2xl font-bold text-surface-500" >=</span>
        <div
          class="min-h-16 min-w-16 rounded-3xl border-4"
          data-testid="mix-result"
          role="img"
          :aria-label="`Màu vừa pha: ${mixedToken}`"
          :class="PALETTE_CLASS_MAP[mixedToken].swatch"
          :data-token="mixedToken"
        />
      </div>
    </div>

    <!-- Hình dán -->
    <div class="space-y-2">
      <p class="text-base font-bold text-surface-700">Chạm hình dán để đặt lên tranh</p>
      <div class="flex flex-wrap gap-3" data-testid="collage-stickers">
        <button
          class="min-h-16 min-w-16 px-4 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-3xl inline-flex items-center justify-center cursor-pointer active:translate-y-0.5"
          type="button"
          v-for="sticker in stickers"
          :key="sticker.sticker_key"
          :aria-label="`Dán ${sticker.label}`"
          :data-testid="`collage-sticker-${sticker.sticker_key}`"
          @click="handlePlaceSticker(sticker)"
        >
          <span aria-hidden="true" class="fallback-symbol" >{{ sticker.symbol }}</span>
        </button>
      </div>
    </div>

    <!-- Bức tranh ghép: nền theo màu vừa pha -->
    <div
      aria-label="Bức tranh ghép của bé"
      class="relative rounded-3xl border-4 min-h-56 p-4 flex flex-wrap content-start gap-3"
      data-testid="collage-canvas"
      role="img"
      :class="PALETTE_CLASS_MAP[mixedToken].container"
    >
      <span
        class="text-5xl select-none fallback-symbol"
        data-testid="collage-placed"
        v-for="(placed, idx) in placedStickers"
        :key="`${placed.sticker_key}-${idx}`"
        :data-sticker-key="placed.sticker_key"
      >
        {{ placed.symbol }}
      </span>
      <p
        class="text-base font-semibold text-surface-500"
        v-if="placedStickers.length === 0"
      >
        Tranh còn trống — bé hãy dán hình nhé!
      </p>
    </div>

    <button
      class="min-h-16 min-w-16 px-5 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
      data-testid="collage-clear-btn"
      type="button"
      @click="placedStickers = []"
    >
      <UIcon aria-hidden="true" class="w-5 h-5 shrink-0" name="i-lucide-eraser" />
      <span>Gỡ hết hình</span>
    </button>
  </div>
</template>

<script lang="ts" setup>
  import type {
    CreativeLabSticker,
    FallbackPaletteToken,
  } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import {
    mixPaletteTokens,
    PALETTE_CLASS_MAP,
  } from "~/utils/curriculum-palette";
  import { playCurriculumSound } from "~/utils/curriculum-sound";

  const MAX_PLACED_STICKERS = 24;

  const props = defineProps<{
    activityKey: string;
    paletteTokens: readonly FallbackPaletteToken[];
    stickers: readonly CreativeLabSticker[];
  }>();

  const emit = defineEmits<{
    interact: [];
  }>();

  const selectedTokens = ref<FallbackPaletteToken[]>([]);
  const placedStickers = ref<CreativeLabSticker[]>([]);

  const mixedToken = computed<FallbackPaletteToken>(() => {
    const [first, second] = selectedTokens.value;
    if (first && second) {
      return mixPaletteTokens(first, second);
    }
    return first ?? "sand-cream";
  });

  watch(
    () => props.activityKey,
    () => {
      selectedTokens.value = [];
      placedStickers.value = [];
    }
  );

  function handleToggleColor(token: FallbackPaletteToken): void {
    playCurriculumSound("tap");
    if (selectedTokens.value.includes(token)) {
      selectedTokens.value = selectedTokens.value.filter((t) => t !== token);
    } else {
      // Tối đa 2 màu: màu chọn mới đẩy màu cũ nhất ra.
      selectedTokens.value = [...selectedTokens.value, token].slice(-2);
    }
    emit("interact");
  }

  function handlePlaceSticker(sticker: CreativeLabSticker): void {
    playCurriculumSound("gentle-chime");
    placedStickers.value = [...placedStickers.value, sticker].slice(
      -MAX_PLACED_STICKERS
    );
    emit("interact");
  }
</script>

<style scoped>
  .fallback-symbol {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
