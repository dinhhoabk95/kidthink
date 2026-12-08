<template>
  <section
    aria-label="Hoạt động truyện và đồng dao"
    class="bg-surface-0 border-4 rounded-3xl p-5 sm:p-8 shadow-sm space-y-6"
    data-testid="story-rhyme-activity"
    :class="isRhymeMode ? 'border-retry-300' : 'border-brand-200'"
  >
    <header
      class="flex flex-wrap items-center justify-between gap-3 border-b-2 border-surface-100 pb-4"
    >
      <div class="space-y-1.5">
        <span
          class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border-2 text-base font-bold"
          data-testid="story-rhyme-mode-badge"
          :class="
            isRhymeMode
              ? 'bg-retry-50 border-retry-300 text-retry-900'
              : 'bg-brand-50 border-brand-200 text-brand-800'
          "
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            :name="isRhymeMode ? 'i-lucide-music' : 'i-lucide-book-open'"
          />
          <span>{{ modeLabel }}</span>
        </span>
        <h2
          class="font-heading text-2xl sm:text-3xl font-bold leading-snug text-surface-900"
        >
          {{ activity.title_vi }}
        </h2>
      </div>

      <span
        class="inline-flex items-center px-4 py-2 rounded-full bg-brand-50 border-2 border-brand-200 text-base font-bold text-brand-800 tabular-nums"
        data-testid="story-rhyme-page-counter"
        v-if="!isClosingView"
      >
        Trang {{ currentPageIndex + 1 }} / {{ pages.length }}
      </span>
      <span
        class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success-50 border-2 border-success-300 text-base font-bold text-success-800"
        data-testid="story-rhyme-closing-badge"
        v-else
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-heart"
        />
        <span>Cảm xúc cuối bài</span>
      </span>
    </header>

    <!-- Màn phản tư cảm xúc cuối truyện -->
    <div
      class="space-y-6"
      data-testid="story-rhyme-closing-view"
      v-if="isClosingView"
    >
      <div
        class="rounded-3xl bg-success-50 border-3 border-success-200 p-5 sm:p-6 space-y-3"
      >
        <p
          class="font-heading text-xl font-bold leading-relaxed text-success-900"
          data-testid="story-rhyme-closing-question"
          v-for="question in activity.payload.closing_questions"
          :key="question"
        >
          {{ question }}
        </p>
      </div>

      <div class="space-y-3" v-if="emotionChoices.length > 0">
        <p class="text-base font-bold text-surface-800">
          Bé thấy thế nào sau câu chuyện? (chọn gì cũng được nhé)
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            class="min-h-16 min-w-16 p-4 rounded-3xl border-4 flex items-center gap-3 text-left transition-transform duration-150 active:translate-y-1 cursor-pointer"
            type="button"
            v-for="choice in emotionChoices"
            :key="choice.choice_key"
            :aria-pressed="selectedEmotionKey === choice.choice_key"
            :class="
              selectedEmotionKey === choice.choice_key
                ? 'bg-brand-50 border-brand-500 text-brand-900'
                : 'bg-surface-0 border-surface-200 text-surface-800'
            "
            :data-testid="`story-rhyme-emotion-${choice.choice_key}`"
            @click="handleSelectEmotion(choice)"
          >
            <span aria-hidden="true" class="fallback-symbol text-3xl">
              {{ choice.fallback.symbol }}
            </span>
            <span class="font-heading text-lg font-bold">
              {{ choice.label_vi }}
            </span>
          </button>
        </div>
        <p
          aria-live="polite"
          class="rounded-2xl bg-brand-50 border-2 border-brand-200 p-4 text-base font-semibold text-brand-900"
          data-testid="story-rhyme-emotion-response"
          v-if="selectedEmotion"
        >
          {{ selectedEmotion.response_vi }}
        </p>
      </div>

      <div
        class="flex flex-wrap items-center justify-between gap-4 pt-2 border-t-2 border-surface-100"
      >
        <button
          class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
          data-testid="story-rhyme-back-to-pages-btn"
          type="button"
          @click="handleBackToPages"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-arrow-left"
          />
          <span>Xem lại các trang</span>
        </button>

        <button
          class="min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
          data-testid="story-rhyme-complete-btn"
          type="button"
          @click="handleComplete"
        >
          <UIcon
            aria-hidden="true"
            class="w-6 h-6 shrink-0"
            name="i-lucide-sparkles"
          />
          <span>Hoàn thành hoạt động</span>
        </button>
      </div>
    </div>

    <!-- Màn đọc từng trang truyện / đồng dao -->
    <template v-else-if="currentPage">
      <div class="space-y-5">
        <div
          class="rounded-3xl border-3 p-5 sm:p-6 space-y-3 transition-transform duration-150"
          :class="[
            isRhymeMode
              ? 'bg-retry-50 border-retry-300'
              : 'bg-brand-50 border-brand-200',
            isBeatPulse ? 'scale-[1.01]' : 'scale-100',
          ]"
        >
          <p
            class="font-heading text-xl sm:text-2xl font-bold leading-relaxed text-surface-900 whitespace-pre-line"
            data-testid="story-rhyme-page-text"
          >
            {{ currentPage.text_vi }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <ThinkPlayVisual
            size="lg"
            :alt-text="currentPage.fallback.label"
            :fallback="currentPage.fallback"
            :image-asset-key="currentPage.image_asset_key"
            :item-key="currentPage.page_key"
          />
          <button
            class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-brand-700 bg-brand-600 text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
            data-testid="story-rhyme-listen-btn"
            type="button"
            @click="handleListen"
          >
            <UIcon
              aria-hidden="true"
              class="w-6 h-6 shrink-0"
              name="i-lucide-volume-2"
            />
            <span>Nghe đọc trang này</span>
          </button>
        </div>

        <div
          class="flex flex-wrap items-center gap-4"
          v-if="isRhymeMode"
        >
          <button
            class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-retry-400 bg-retry-100 text-retry-950 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
            data-testid="story-rhyme-beat-btn"
            type="button"
            :class="isBeatPulse ? 'scale-105 ring-4 ring-retry-300' : 'scale-100'"
            :data-beat-pulse="isBeatPulse ? 'true' : 'false'"
            @click="handleBeatTap"
          >
            <UIcon
              aria-hidden="true"
              class="w-6 h-6 shrink-0"
              name="i-lucide-drum"
            />
            <span>Gõ nhịp đồng dao</span>
          </button>

          <ul
            aria-label="Phách nhịp đồng dao"
            class="flex items-center gap-2 list-none p-0 m-0"
          >
            <li
              class="w-4 h-4 rounded-full border-2 transition-transform duration-150"
              v-for="beatIdx in RHYTHM_BEATS"
              :key="beatIdx"
              :class="
                activeBeatSlot === beatIdx
                  ? 'bg-retry-500 border-retry-700 scale-125'
                  : 'bg-retry-100 border-retry-300 scale-100'
              "
            />
          </ul>
        </div>

        <div
          class="rounded-2xl bg-surface-50 border-2 border-surface-200 p-5 space-y-2"
        >
          <div class="flex items-center gap-2 text-brand-800 font-bold text-base">
            <UIcon
              aria-hidden="true"
              class="w-5 h-5 shrink-0"
              name="i-lucide-hand"
            />
            <span>Tương tác cùng bé trên trang này</span>
          </div>
          <p
            class="text-base leading-relaxed text-surface-800"
            data-testid="story-rhyme-interactive-prompt"
          >
            {{ currentPage.interactive_prompt_vi }}
          </p>

          <div
            class="flex flex-wrap gap-3 pt-2"
            v-if="currentPage.hotspots && currentPage.hotspots.length > 0"
          >
            <button
              class="min-h-16 min-w-16 px-4 py-3 rounded-2xl border-[3px] inline-flex items-center gap-2 font-heading text-base font-bold transition-transform duration-150 active:translate-y-1 cursor-pointer"
              type="button"
              v-for="hotspot in currentPage.hotspots"
              :key="hotspot.hotspot_key"
              :class="
                activeHotspotKey === hotspot.hotspot_key
                  ? 'bg-brand-50 border-brand-500 text-brand-900'
                  : 'bg-surface-0 border-surface-300 text-surface-800'
              "
              :data-testid="`story-rhyme-hotspot-${hotspot.hotspot_key}`"
              @click="handleHotspotTap(hotspot)"
            >
              <span aria-hidden="true" class="fallback-symbol text-2xl">
                {{ hotspot.fallback.symbol }}
              </span>
              <span>{{ hotspot.character_vi }}</span>
            </button>
          </div>
          <p
            aria-live="polite"
            class="rounded-2xl bg-brand-50 border-2 border-brand-200 p-4 text-base font-semibold text-brand-900"
            data-testid="story-rhyme-hotspot-reaction"
            v-if="activeHotspot"
          >
            {{ activeHotspot.reaction_vi }}
          </p>
        </div>
      </div>

      <footer
        class="flex flex-wrap items-center justify-between gap-4 pt-4 border-t-2 border-surface-100"
      >
        <button
          class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          data-testid="story-rhyme-prev-btn"
          type="button"
          :disabled="currentPageIndex === 0"
          @click="handlePrevPage"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-arrow-left"
          />
          <span>Trang trước</span>
        </button>

        <ul
          aria-label="Tiến độ trang"
          class="flex items-center gap-2 list-none p-0 m-0"
        >
          <li
            class="w-3.5 h-3.5 rounded-full transition-opacity duration-150"
            v-for="(page, index) in pages"
            :key="page.page_key"
            :class="
              index === currentPageIndex ? 'bg-brand-600' : 'bg-surface-300'
            "
          />
        </ul>

        <button
          class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
          data-testid="story-rhyme-next-btn"
          type="button"
          @click="handleNextPage"
        >
          <span>{{
            isLastPage ? "Đến câu hỏi cảm xúc" : "Trang tiếp theo"
          }}</span>
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-arrow-right"
          />
        </button>
      </footer>
    </template>
  </section>
</template>

<script lang="ts" setup>
  import type {
    StoryRhymeActivity,
    StoryRhymeEmotionChoice,
    StoryRhymeHotspot,
    StoryRhymePage,
  } from "@mindkid/curriculum";
  import { computed, onBeforeUnmount, ref, watch } from "vue";
  import ThinkPlayVisual from "~/components/curriculum/think-play/think-play-visual.vue";
  import {
    playActivityAudioWithFallback,
    playCurriculumCue,
    playCurriculumSound,
    stopActivityAudio,
  } from "~/utils/curriculum-sound";

  const RHYTHM_BEATS: readonly number[] = [1, 2, 3, 4];

  const props = defineProps<{
    activity: StoryRhymeActivity;
  }>();

  const emit = defineEmits<{
    complete: [activityKey: string];
  }>();

  const currentPageIndex = ref<number>(0);
  const isClosingView = ref<boolean>(false);
  const beatTapCount = ref<number>(0);
  const isBeatPulse = ref<boolean>(false);
  const activeHotspotKey = ref<string | null>(null);
  const selectedEmotionKey = ref<string | null>(null);

  const emotionChoices = computed<readonly StoryRhymeEmotionChoice[]>(
    () => props.activity.payload.emotion_choices ?? []
  );

  const selectedEmotion = computed<StoryRhymeEmotionChoice | undefined>(() =>
    emotionChoices.value.find(
      (choice) => choice.choice_key === selectedEmotionKey.value
    )
  );

  const activeHotspot = computed<StoryRhymeHotspot | undefined>(() =>
    currentPage.value?.hotspots?.find(
      (hotspot) => hotspot.hotspot_key === activeHotspotKey.value
    )
  );

  const isRhymeMode = computed<boolean>(
    () => props.activity.payload.mode === "rhyme"
  );

  const modeLabel = computed<string>(() =>
    isRhymeMode.value ? "Đồng dao Việt Nam" : "Truyện tương tác cùng bé"
  );

  const pages = computed<readonly StoryRhymePage[]>(
    () => props.activity.payload.pages
  );

  const currentPage = computed<StoryRhymePage | undefined>(
    () => pages.value[currentPageIndex.value]
  );

  const isLastPage = computed<boolean>(
    () => currentPageIndex.value >= pages.value.length - 1
  );

  const activeBeatSlot = computed<number>(() => {
    if (beatTapCount.value === 0) {
      return 0;
    }
    return ((beatTapCount.value - 1) % RHYTHM_BEATS.length) + 1;
  });

  watch(
    () => props.activity.key,
    () => {
      currentPageIndex.value = 0;
      isClosingView.value = false;
      beatTapCount.value = 0;
      isBeatPulse.value = false;
      activeHotspotKey.value = null;
      selectedEmotionKey.value = null;
      stopNarration();
    }
  );

  watch(currentPageIndex, () => {
    activeHotspotKey.value = null;
  });

  // Giọng đọc không được chạy tiếp sang trang/màn/hoạt động khác.
  function stopNarration(): void {
    stopActivityAudio();
  }

  onBeforeUnmount(stopNarration);

  // Giọng đọc: file thu sẵn -> speechSynthesis vi-VN -> âm WebAudio dịu.
  function handleListen(): void {
    const page = currentPage.value;
    if (!page) {
      return;
    }
    const assetKey = page.audio_asset_key ?? props.activity.assets?.audio_key;
    if (
      !assetKey &&
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof SpeechSynthesisUtterance === "function"
    ) {
      const utterance = new SpeechSynthesisUtterance(page.spoken_text);
      utterance.lang = "vi-VN";
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      return;
    }
    playActivityAudioWithFallback(assetKey, page.fallback.audio_cue);
  }

  function handleHotspotTap(hotspot: StoryRhymeHotspot): void {
    playActivityAudioWithFallback(
      hotspot.audio_asset_key,
      hotspot.fallback.audio_cue
    );
    activeHotspotKey.value = hotspot.hotspot_key;
  }

  function handleSelectEmotion(choice: StoryRhymeEmotionChoice): void {
    playCurriculumCue(choice.fallback.audio_cue);
    selectedEmotionKey.value = choice.choice_key;
  }

  function handleComplete(): void {
    stopNarration();
    playCurriculumSound("complete");
    emit("complete", props.activity.key);
  }

  function handleBeatTap(): void {
    playCurriculumCue("drum-warm");
    beatTapCount.value += 1;
    isBeatPulse.value = !isBeatPulse.value;
  }

  function handlePrevPage(): void {
    if (currentPageIndex.value <= 0) {
      return;
    }
    stopNarration();
    playCurriculumSound("tap");
    currentPageIndex.value -= 1;
  }

  function handleNextPage(): void {
    stopNarration();
    playCurriculumSound("tap");
    if (isLastPage.value) {
      isClosingView.value = true;
      return;
    }
    currentPageIndex.value += 1;
  }

  function handleBackToPages(): void {
    stopNarration();
    playCurriculumSound("tap");
    isClosingView.value = false;
  }
</script>

<style scoped>
  .fallback-symbol {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
