<template>
  <section
    aria-label="Xưởng sáng tạo"
    class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-5 sm:p-8 shadow-sm space-y-6"
    data-testid="creative-lab-activity"
  >
    <header
      class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-surface-100 pb-4"
    >
      <div class="space-y-1.5">
        <p class="text-sm font-bold text-brand-700">
          Xưởng sáng tạo · {{ studioLabel }}
        </p>
        <h2
          class="font-heading text-2xl sm:text-3xl font-bold leading-snug text-surface-900"
        >
          {{ activity.title_vi }}
        </h2>
        <p class="text-base leading-relaxed text-surface-700">
          {{ activity.summary_vi }}
        </p>
      </div>

      <span
        class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-50 border-2 border-brand-200 text-base font-bold text-brand-800 shrink-0"
        data-testid="creative-lab-studio-badge"
      >
        <UIcon aria-hidden="true" class="w-5 h-5 shrink-0" name="i-lucide-palette" />
        <span>{{ studioLabel }}</span>
      </span>
    </header>

    <div class="rounded-3xl bg-brand-50 border-3 border-brand-200 p-4 sm:p-5">
      <p
        class="font-heading text-lg sm:text-xl font-bold leading-relaxed text-brand-900"
        data-testid="creative-lab-prompt"
      >
        {{ payload.prompt_vi }}
      </p>
    </div>

    <CreativeLabFreeDrawBoard
      v-if="payload.studio === 'free-draw'"
      :activity-key="activity.key"
      :background-symbol="payload.background_symbol"
      :brush-sizes="payload.brush_sizes"
      :palette-tokens="payload.palette_tokens"
    />

    <CreativeLabMusicPadBoard
      v-else-if="payload.studio === 'music-pad'"
      :activity-key="activity.key"
      :notes="payload.notes"
      :rhythm-pads="payload.rhythm_pads"
    />

    <CreativeLabCollageMixBoard
      v-else-if="payload.studio === 'collage-mix'"
      :activity-key="activity.key"
      :palette-tokens="payload.palette_tokens"
      :stickers="payload.stickers"
    />

    <p
      aria-live="polite"
      class="rounded-2xl border-[3px] border-success-300 bg-success-50 p-4 text-base sm:text-lg font-semibold text-success-900"
      data-testid="creative-lab-completion-message"
      v-if="isDone"
    >
      {{ payload.completion_message_vi }}
    </p>

    <!-- Không chấm đúng/sai: luôn cho bé xong bất cứ lúc nào; bước 2 mới chuyển hoạt động -->
    <footer
      class="flex flex-wrap items-center justify-end gap-4 pt-4 border-t-2 border-surface-100"
    >
      <button
        class="w-full sm:w-auto min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="creative-lab-complete-btn"
        type="button"
        v-if="!isDone"
        @click="handleDone"
      >
        <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-sparkles" />
        <span>Bé xong rồi</span>
      </button>
      <button
        class="w-full sm:w-auto min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="creative-lab-continue-btn"
        type="button"
        v-else
        ref="continueRef"
        @click="handleContinue"
      >
        <span>Tiếp tục</span>
        <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-arrow-right" />
      </button>
    </footer>
  </section>
</template>

<script lang="ts" setup>
  import type {
    CreativeLabActivity,
    CreativeLabStudio,
  } from "@mindkid/curriculum";
  import { computed, nextTick, ref, watch } from "vue";
  import CreativeLabCollageMixBoard from "~/components/curriculum/creative-lab/creative-lab-collage-mix-board.vue";
  import CreativeLabFreeDrawBoard from "~/components/curriculum/creative-lab/creative-lab-free-draw-board.vue";
  import CreativeLabMusicPadBoard from "~/components/curriculum/creative-lab/creative-lab-music-pad-board.vue";
  import { playCurriculumSound } from "~/utils/curriculum-sound";

  const STUDIO_LABELS: Record<CreativeLabStudio, string> = {
    "free-draw": "Vẽ và tô màu tự do",
    "music-pad": "Bàn nhạc ngũ cung",
    "collage-mix": "Pha màu và ghép tranh",
  };

  const props = defineProps<{
    activity: CreativeLabActivity;
  }>();

  const emit = defineEmits<{
    complete: [activityKey: string];
  }>();

  const isDone = ref<boolean>(false);
  const continueRef = ref<HTMLButtonElement | null>(null);

  const payload = computed(() => props.activity.payload);
  const studioLabel = computed<string>(() => STUDIO_LABELS[payload.value.studio]);

  watch(
    () => props.activity.key,
    () => {
      isDone.value = false;
    }
  );

  async function handleDone(): Promise<void> {
    isDone.value = true;
    playCurriculumSound("complete");
    // Nút "Bé xong rồi" bị thay bằng "Tiếp tục": giữ tiêu điểm bàn phím/đọc màn hình.
    await nextTick();
    continueRef.value?.focus();
  }

  function handleContinue(): void {
    emit("complete", props.activity.key);
  }
</script>
