<template>
  <section
    aria-label="Hoạt động thẻ khám phá"
    class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-5 sm:p-8 shadow-sm space-y-6"
    data-testid="explore-card-activity"
  >
    <header
      class="flex flex-wrap items-center justify-between gap-3 border-b-2 border-surface-100 pb-4"
    >
      <div class="space-y-1">
        <p class="text-sm font-bold text-brand-700">Thẻ khám phá cùng bé</p>
        <h2
          class="font-heading text-2xl sm:text-3xl font-bold leading-snug text-surface-900"
        >
          {{ activity.title_vi }}
        </h2>
      </div>
      <span
        class="inline-flex items-center px-4 py-2 rounded-full bg-brand-50 border-2 border-brand-200 text-base font-bold text-brand-800 tabular-nums"
        data-testid="explore-card-counter"
      >
        Thẻ {{ currentIndex + 1 }} / {{ cards.length }}
      </span>
    </header>

    <div
      class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      v-if="currentCard"
    >
      <!-- Khung hiển thị hình lớn hoặc SVG fallback -->
      <div class="lg:col-span-5 flex flex-col items-center space-y-4">
        <div
          class="w-full aspect-square max-w-xs rounded-3xl border-4 flex flex-col items-center justify-center p-6 transition-transform duration-200"
          :class="[
            paletteClasses.container,
            isListeningPulse ? 'scale-105' : 'scale-100',
          ]"
        >
          <img
            class="w-full h-full object-contain rounded-2xl"
            data-testid="explore-card-image"
            v-if="showStaticImage && currentCard.image_asset_key"
            ref="cardImageRef"
            :alt="currentCard.title"
            :src="resolveImageUrl(currentCard.image_asset_key)"
          />
          <div
            class="relative flex flex-col items-center justify-center w-full h-full"
            data-testid="explore-card-svg-fallback"
            v-else
          >
            <svg
              aria-hidden="true"
              class="w-40 h-40 sm:w-44 sm:h-44"
              viewBox="0 0 120 120"
            >
              <circle
                cx="60"
                cy="60"
                r="48"
                stroke-width="6"
                v-if="currentCard.fallback.svg_shape === 'circle'"
                :class="paletteClasses.svg"
              />
              <rect
                height="90"
                rx="22"
                stroke-width="6"
                width="90"
                x="15"
                y="15"
                v-else-if="currentCard.fallback.svg_shape === 'rounded-square'"
                :class="paletteClasses.svg"
              />
              <polygon
                points="60,12 73,43 107,46 81,68 89,102 60,84 31,102 39,68 13,46 47,43"
                stroke-linejoin="round"
                stroke-width="5"
                v-else-if="currentCard.fallback.svg_shape === 'star'"
                :class="paletteClasses.svg"
              />
              <path
                d="M24 92 C24 44 58 18 98 20 C96 62 72 96 24 92 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="currentCard.fallback.svg_shape === 'leaf'"
                :class="paletteClasses.svg"
              />
              <g
                v-else-if="currentCard.fallback.svg_shape === 'sun'"
                :class="paletteClasses.svg"
              >
                <circle cx="60" cy="60" r="30" stroke-width="6" />
                <line
                  stroke-linecap="round"
                  stroke-width="6"
                  x1="60"
                  x2="60"
                  y1="10"
                  y2="22"
                />
                <line
                  stroke-linecap="round"
                  stroke-width="6"
                  x1="60"
                  x2="60"
                  y1="98"
                  y2="110"
                />
                <line
                  stroke-linecap="round"
                  stroke-width="6"
                  x1="10"
                  x2="22"
                  y1="60"
                  y2="60"
                />
                <line
                  stroke-linecap="round"
                  stroke-width="6"
                  x1="98"
                  x2="110"
                  y1="60"
                  y2="60"
                />
                <line
                  stroke-linecap="round"
                  stroke-width="6"
                  x1="24"
                  x2="33"
                  y1="24"
                  y2="33"
                />
                <line
                  stroke-linecap="round"
                  stroke-width="6"
                  x1="87"
                  x2="96"
                  y1="87"
                  y2="96"
                />
                <line
                  stroke-linecap="round"
                  stroke-width="6"
                  x1="96"
                  x2="87"
                  y1="24"
                  y2="33"
                />
                <line
                  stroke-linecap="round"
                  stroke-width="6"
                  x1="33"
                  x2="24"
                  y1="87"
                  y2="96"
                />
              </g>
              <path
                d="M18 58 L60 20 L102 58 L92 58 L92 100 L28 100 L28 58 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="currentCard.fallback.svg_shape === 'house'"
                :class="paletteClasses.svg"
              />
              <path
                d="M32 90 H88 C99 90 106 82 106 72 C106 63 99 56 90 55 C87 38 73 28 57 30 C44 31 35 41 33 53 C22 55 14 63 14 73 C14 83 22 90 32 90 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="currentCard.fallback.svg_shape === 'cloud'"
                :class="paletteClasses.svg"
              />
              <path
                d="M60 100 C24 76 16 54 16 40 C16 26 27 18 39 18 C48 18 56 24 60 32 C64 24 72 18 81 18 C93 18 104 26 104 40 C104 54 96 76 60 100 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="currentCard.fallback.svg_shape === 'heart'"
                :class="paletteClasses.svg"
              />
              <path
                d="M14 72 C28 50 44 50 60 72 C76 94 92 94 106 72 L106 96 L14 96 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="currentCard.fallback.svg_shape === 'wave'"
                :class="paletteClasses.svg"
              />
              <polygon
                points="60,12 106,60 60,108 14,60"
                stroke-linejoin="round"
                stroke-width="6"
                v-else
                :class="paletteClasses.svg"
              />
            </svg>
            <span
              aria-hidden="true"
              class="absolute text-5xl sm:text-6xl select-none fallback-symbol"
            >
              {{ currentCard.fallback.symbol }}
            </span>
            <p class="mt-2 text-sm font-semibold text-surface-700 text-center">
              {{ currentCard.fallback.label }}
            </p>
          </div>
        </div>

        <button
          class="w-full max-w-xs min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-brand-700 bg-brand-600 text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
          data-testid="explore-card-listen-btn"
          type="button"
          :aria-label="`Nghe phát âm thẻ ${currentCard.title}`"
          @click="handleListen"
        >
          <UIcon
            aria-hidden="true"
            class="w-6 h-6 shrink-0"
            name="i-lucide-volume-2"
          />
          <span>Chạm nghe cùng bé</span>
        </button>

        <p
          aria-live="polite"
          class="text-sm font-semibold text-brand-700 text-center min-h-6"
          data-testid="explore-card-audio-feedback"
          v-if="audioFeedbackText"
        >
          {{ audioFeedbackText }}
        </p>
      </div>

      <!-- Nội dung lời nói, điều thú vị & gợi ý người lớn -->
      <div class="lg:col-span-7 space-y-5">
        <div
          class="rounded-3xl bg-brand-50 border-3 border-brand-200 p-5 sm:p-6 space-y-3"
        >
          <h3
            class="font-heading text-2xl sm:text-3xl font-bold leading-snug text-brand-900"
            data-testid="explore-card-title"
          >
            {{ currentCard.title }}
          </h3>
          <p
            class="text-lg sm:text-xl font-semibold leading-relaxed text-surface-800"
            data-testid="explore-card-spoken-text"
          >
            “{{ currentCard.spoken_text }}”
          </p>
        </div>

        <div
          class="rounded-2xl bg-surface-50 border-2 border-surface-200 p-5 space-y-2"
        >
          <div class="flex items-center gap-2 text-brand-700 font-bold text-base">
            <UIcon
              aria-hidden="true"
              class="w-5 h-5 shrink-0"
              name="i-lucide-sparkles"
            />
            <span>Điều thú vị cho bé</span>
          </div>
          <p class="text-base leading-relaxed text-surface-700">
            {{ currentCard.fun_fact }}
          </p>
        </div>

        <div
          class="rounded-2xl bg-retry-50 border-2 border-retry-300 p-5 space-y-2"
          data-testid="explore-card-adult-prompt"
        >
          <div class="flex items-center gap-2 text-retry-900 font-bold text-base">
            <UIcon
              aria-hidden="true"
              class="w-5 h-5 shrink-0"
              name="i-lucide-message-circle-heart"
            />
            <span>Gợi ý gợi mở cho bố mẹ / cô giáo</span>
          </div>
          <p class="text-base leading-relaxed text-surface-800">
            {{ currentCard.adult_prompt }}
          </p>
        </div>
      </div>
    </div>

    <!-- Thanh điều hướng các thẻ (>= 64px) -->
    <footer
      class="flex flex-wrap items-center justify-between gap-4 pt-4 border-t-2 border-surface-100"
    >
      <button
        class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        data-testid="explore-card-prev-btn"
        type="button"
        :disabled="currentIndex === 0"
        @click="handlePrevCard"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-arrow-left"
        />
        <span>Thẻ trước</span>
      </button>

      <ul
        aria-label="Tiến độ thẻ"
        class="flex items-center gap-2 list-none p-0 m-0"
      >
        <li
          class="w-3.5 h-3.5 rounded-full transition-opacity duration-150"
          v-for="(card, index) in cards"
          :key="card.card_key"
          :class="getCardDotClass(card.card_key, index)"
        />
      </ul>

      <button
        class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="explore-card-next-btn"
        type="button"
        v-if="!isLastCard"
        @click="handleNextCard"
      >
        <span>Thẻ tiếp theo</span>
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-arrow-right"
        />
      </button>

      <button
        class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="explore-card-complete-btn"
        type="button"
        v-else
        @click="handleComplete"
      >
        <UIcon
          aria-hidden="true"
          class="w-6 h-6 shrink-0"
          name="i-lucide-check-circle-2"
        />
        <span>Hoàn thành thẻ khám phá</span>
      </button>
    </footer>
  </section>
</template>

<script lang="ts" setup >
  import type {
    ExploreCardActivity,
    ExploreCardItem,
    FallbackPaletteToken,
  } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import {
    playActivityAudioWithFallback,
    playCurriculumSound,
  } from "~/utils/curriculum-sound";

  interface PaletteStyle {
    readonly container: string;
    readonly svg: string;
  }

  const PALETTE_CLASS_MAP: Record<FallbackPaletteToken, PaletteStyle> = {
    "warm-sun": {
      container: "bg-retry-50 border-retry-300",
      svg: "fill-retry-200 stroke-retry-600",
    },
    "meadow-green": {
      container: "bg-success-50 border-success-300",
      svg: "fill-success-200 stroke-success-600",
    },
    "sky-blue": {
      container: "bg-brand-50 border-brand-300",
      svg: "fill-brand-200 stroke-brand-600",
    },
    "coral-peach": {
      container: "bg-cta-50 border-cta-300",
      svg: "fill-cta-200 stroke-cta-600",
    },
    "lavender-soft": {
      container: "bg-brand-50 border-brand-200",
      svg: "fill-brand-100 stroke-brand-500",
    },
    "berry-rose": {
      container: "bg-cta-50 border-cta-200",
      svg: "fill-cta-100 stroke-cta-500",
    },
    "sand-cream": {
      container: "bg-surface-100 border-surface-300",
      svg: "fill-surface-200 stroke-surface-600",
    },
  };

  const props = defineProps<{
    activity: ExploreCardActivity;
  }>();

  const emit = defineEmits<{
    complete: [activityKey: string];
  }>();

  const currentIndex = ref<number>(0);
  const failedImageKeys = ref<string[]>([]);
  const exploredKeys = ref<string[]>([]);
  const audioFeedbackText = ref<string>("");
  const isListeningPulse = ref<boolean>(false);
  const cardImageRef = ref<HTMLImageElement | null>(null);

  const cards = computed<readonly ExploreCardItem[]>(
    () => props.activity.payload.cards
  );

  const currentCard = computed<ExploreCardItem | undefined>(
    () => cards.value[currentIndex.value]
  );

  const isLastCard = computed<boolean>(
    () => currentIndex.value >= cards.value.length - 1
  );

  const showStaticImage = computed<boolean>(() => {
    const card = currentCard.value;
    if (!card?.image_asset_key) {
      return false;
    }
    return !failedImageKeys.value.includes(card.card_key);
  });

  const paletteClasses = computed<PaletteStyle>(() => {
    const token = currentCard.value?.fallback.palette_token ?? "sky-blue";
    return PALETTE_CLASS_MAP[token];
  });

  watch(
    () => props.activity.key,
    () => {
      currentIndex.value = 0;
      failedImageKeys.value = [];
      exploredKeys.value = [];
      audioFeedbackText.value = "";
      isListeningPulse.value = false;
    }
  );

  watch(
    cardImageRef,
    (imgEl, _prevEl, onCleanup) => {
      if (!imgEl) {
        return;
      }
      const onError = (): void => {
        const card = currentCard.value;
        if (card) {
          handleImageError(card.card_key);
        }
      };
      imgEl.addEventListener("error", onError);
      onCleanup(() => {
        imgEl.removeEventListener("error", onError);
      });
    },
    { flush: "post" }
  );

  function getCardDotClass(cardKey: string, index: number): string {
    if (index === currentIndex.value) {
      return "bg-brand-600";
    }
    if (exploredKeys.value.includes(cardKey)) {
      return "bg-success-500";
    }
    return "bg-surface-300";
  }

  function resolveImageUrl(assetKey: string): string {
    if (assetKey.startsWith("/") || assetKey.startsWith("https://")) {
      return assetKey;
    }
    return `/images/curriculum/${assetKey}`;
  }

  function handleImageError(cardKey: string): void {
    if (!failedImageKeys.value.includes(cardKey)) {
      failedImageKeys.value = [...failedImageKeys.value, cardKey];
    }
  }

  function markCardExplored(cardKey: string): void {
    if (!exploredKeys.value.includes(cardKey)) {
      exploredKeys.value = [...exploredKeys.value, cardKey];
    }
  }

  function handleListen(): void {
    const card = currentCard.value;
    if (!card) {
      return;
    }
    markCardExplored(card.card_key);
    isListeningPulse.value = !isListeningPulse.value;

    const mode = playActivityAudioWithFallback(
      card.audio_asset_key,
      card.fallback.audio_cue
    );

    if (mode === "audio") {
      audioFeedbackText.value = `Đang phát giọng đọc cho “${card.title}”.`;
      return;
    }
    if (mode === "synth") {
      audioFeedbackText.value = `Đã bật âm thanh dịu nhẹ — bố mẹ hãy đọc to: “${card.spoken_text}”.`;
      return;
    }
    audioFeedbackText.value = `Bố mẹ hãy cùng bé đọc to: “${card.spoken_text}”.`;
  }

  function handlePrevCard(): void {
    if (currentIndex.value <= 0) {
      return;
    }
    playCurriculumSound("tap");
    currentIndex.value -= 1;
    audioFeedbackText.value = "";
  }

  function handleNextCard(): void {
    const card = currentCard.value;
    if (card) {
      markCardExplored(card.card_key);
    }
    if (currentIndex.value >= cards.value.length - 1) {
      return;
    }
    playCurriculumSound("tap");
    currentIndex.value += 1;
    audioFeedbackText.value = "";
  }

  function handleComplete(): void {
    const card = currentCard.value;
    if (card) {
      markCardExplored(card.card_key);
    }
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
