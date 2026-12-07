<template>
  <section
    aria-label="Hoạt động thực hành ngoài màn hình"
    class="bg-surface-0 border-4 border-success-300 rounded-3xl p-5 sm:p-8 shadow-sm space-y-6"
    data-testid="real-world-activity"
  >
    <header
      class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-surface-100 pb-4"
    >
      <div class="space-y-1.5">
        <p class="text-sm font-bold text-success-700">
          Hoạt động thực hành ngoài màn hình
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
        class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success-50 border-2 border-success-300 text-base font-bold text-success-800 shrink-0"
        data-testid="real-world-duration"
      >
        <UIcon aria-hidden="true" class="w-5 h-5 shrink-0" name="i-lucide-sun" />
        <span>Khoảng {{ activity.payload.duration_minutes }} phút</span>
      </span>
    </header>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Cột trái: Minh họa SVG fallback & Vật liệu cần chuẩn bị -->
      <div class="lg:col-span-5 space-y-5">
        <div
          class="rounded-3xl border-4 p-6 flex flex-col items-center justify-center text-center space-y-3"
          data-testid="real-world-svg-fallback"
          :class="paletteClasses.container"
        >
          <div class="relative flex items-center justify-center">
            <svg
              aria-hidden="true"
              class="w-32 h-32"
              viewBox="0 0 120 120"
            >
              <circle
                cx="60"
                cy="60"
                r="48"
                stroke-width="6"
                v-if="fallback.svg_shape === 'circle'"
                :class="paletteClasses.svg"
              />
              <rect
                height="90"
                rx="22"
                stroke-width="6"
                width="90"
                x="15"
                y="15"
                v-else-if="fallback.svg_shape === 'rounded-square'"
                :class="paletteClasses.svg"
              />
              <polygon
                points="60,12 73,43 107,46 81,68 89,102 60,84 31,102 39,68 13,46 47,43"
                stroke-linejoin="round"
                stroke-width="5"
                v-else-if="fallback.svg_shape === 'star'"
                :class="paletteClasses.svg"
              />
              <path
                d="M24 92 C24 44 58 18 98 20 C96 62 72 96 24 92 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="fallback.svg_shape === 'leaf'"
                :class="paletteClasses.svg"
              />
              <circle
                cx="60"
                cy="60"
                r="34"
                stroke-width="6"
                v-else-if="fallback.svg_shape === 'sun'"
                :class="paletteClasses.svg"
              />
              <path
                d="M18 58 L60 20 L102 58 L92 58 L92 100 L28 100 L28 58 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="fallback.svg_shape === 'house'"
                :class="paletteClasses.svg"
              />
              <path
                d="M32 90 H88 C99 90 106 82 106 72 C106 63 99 56 90 55 C87 38 73 28 57 30 C44 31 35 41 33 53 C22 55 14 63 14 73 C14 83 22 90 32 90 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="fallback.svg_shape === 'cloud'"
                :class="paletteClasses.svg"
              />
              <path
                d="M60 100 C24 76 16 54 16 40 C16 26 27 18 39 18 C48 18 56 24 60 32 C64 24 72 18 81 18 C93 18 104 26 104 40 C104 54 96 76 60 100 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="fallback.svg_shape === 'heart'"
                :class="paletteClasses.svg"
              />
              <path
                d="M14 72 C28 50 44 50 60 72 C76 94 92 94 106 72 L106 96 L14 96 Z"
                stroke-linejoin="round"
                stroke-width="6"
                v-else-if="fallback.svg_shape === 'wave'"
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
              class="absolute text-5xl select-none fallback-symbol"
            >
              {{ fallback.symbol }}
            </span>
          </div>
          <p class="text-base font-bold text-surface-800">
            {{ fallback.label }}
          </p>
        </div>

        <div
          class="rounded-2xl bg-surface-50 border-2 border-surface-200 p-5 space-y-3"
          data-testid="real-world-materials"
        >
          <h3
            class="font-heading text-lg font-bold text-surface-900 inline-flex items-center gap-2"
          >
            <UIcon
              aria-hidden="true"
              class="w-5 h-5 text-brand-600 shrink-0"
              name="i-lucide-package-open"
            />
            <span>Vật liệu gần gũi cần chuẩn bị</span>
          </h3>
          <ul class="space-y-2">
            <li
              class="flex items-start gap-2.5 text-base leading-relaxed text-surface-700"
              v-for="(material, idx) in activity.payload.materials"
              :key="`material-${idx}`"
            >
              <UIcon
                aria-hidden="true"
                class="w-5 h-5 mt-1 text-success-600 shrink-0"
                name="i-lucide-check"
              />
              <span>{{ material }}</span>
            </li>
          </ul>
        </div>

        <div
          class="rounded-2xl bg-retry-50 border-2 border-retry-300 p-4 flex items-start gap-3"
          data-testid="real-world-safety-note"
          v-if="activity.payload.safety_note"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 mt-1 text-retry-700 shrink-0"
            name="i-lucide-shield-check"
          />
          <p class="text-base leading-relaxed text-retry-900">
            <strong>Lưu ý an toàn:</strong> {{ activity.payload.safety_note }}
          </p>
        </div>
      </div>

      <!-- Cột phải: 3 bước thực hành & Câu hỏi Taiwa -->
      <div class="lg:col-span-7 space-y-5">
        <div class="space-y-3" data-testid="real-world-steps">
          <h3 class="font-heading text-xl font-bold text-surface-900">
            3 bước thực hành cùng bé
          </h3>
          <ol class="space-y-3">
            <li
              v-for="(step, idx) in activity.payload.steps"
              :key="`step-${idx}`"
            >
              <button
                class="w-full min-h-16 min-w-16 p-4 rounded-2xl border-[3px] text-left flex items-start gap-4 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
                type="button"
                :aria-pressed="checkedSteps.includes(idx)"
                :class="
                  checkedSteps.includes(idx)
                    ? 'bg-success-50 border-success-400 text-surface-900'
                    : 'bg-surface-0 border-surface-200 text-surface-800'
                "
                :data-testid="`real-world-step-${idx + 1}`"
                @click="toggleStep(idx)"
              >
                <span
                  class="w-10 h-10 rounded-full flex items-center justify-center font-heading text-lg font-bold shrink-0"
                  :class="
                    checkedSteps.includes(idx)
                      ? 'bg-success-600 text-surface-0'
                      : 'bg-brand-100 text-brand-800'
                  "
                >
                  {{ idx + 1 }}
                </span>
                <span class="text-base leading-relaxed pt-1 flex-1">
                  {{ step }}
                </span>
              </button>
            </li>
          </ol>
        </div>

        <div
          class="rounded-2xl bg-brand-50 border-2 border-brand-200 p-5 space-y-3"
          data-testid="real-world-taiwa"
        >
          <h3
            class="font-heading text-lg font-bold text-brand-900 inline-flex items-center gap-2"
          >
            <UIcon
              aria-hidden="true"
              class="w-5 h-5 text-brand-700 shrink-0"
              name="i-lucide-messages-square"
            />
            <span>Câu hỏi đối thoại (Taiwa) cho bố mẹ / cô giáo</span>
          </h3>
          <ul class="space-y-2.5">
            <li
              class="flex items-start gap-2.5 text-base leading-relaxed text-surface-800"
              v-for="(question, idx) in activity.payload.taiwa_questions"
              :key="`taiwa-${idx}`"
            >
              <UIcon
                aria-hidden="true"
                class="w-5 h-5 mt-1 text-brand-600 shrink-0"
                name="i-lucide-quote"
              />
              <span>{{ question }}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <footer
      class="flex flex-wrap items-center justify-end gap-4 pt-4 border-t-2 border-surface-100"
    >
      <button
        class="w-full sm:w-auto min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="real-world-complete-btn"
        type="button"
        @click="handleComplete"
      >
        <UIcon
          aria-hidden="true"
          class="w-6 h-6 shrink-0"
          name="i-lucide-hand-heart"
        />
        <span>Đã cùng bé thực hành xong</span>
      </button>
    </footer>
  </section>
</template>

<script lang="ts" setup >
  import type {
    ActivityFallback,
    FallbackPaletteToken,
    RealWorldActivity,
  } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import { playCurriculumCue, playCurriculumSound } from "~/utils/curriculum-sound";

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
    activity: RealWorldActivity;
  }>();

  const emit = defineEmits<{
    complete: [activityKey: string];
  }>();

  const checkedSteps = ref<number[]>([]);

  const fallback = computed<ActivityFallback>(
    () => props.activity.payload.fallback
  );

  const paletteClasses = computed<PaletteStyle>(
    () => PALETTE_CLASS_MAP[fallback.value.palette_token]
  );

  watch(
    () => props.activity.key,
    () => {
      checkedSteps.value = [];
    }
  );

  function toggleStep(index: number): void {
    playCurriculumSound("tap");
    if (checkedSteps.value.includes(index)) {
      checkedSteps.value = checkedSteps.value.filter((item) => item !== index);
      return;
    }
    checkedSteps.value = [...checkedSteps.value, index];
  }

  function handleComplete(): void {
    playCurriculumCue(fallback.value.audio_cue);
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
