<template>
  <div
    class="w-full max-w-5xl mx-auto px-4 py-5 sm:py-8 space-y-6"
    data-testid="activity-player"
  >
    <!-- Thanh đầu trang cho trẻ (light-only, nút chạm >= 64px) -->
    <header
      class="flex flex-wrap items-center justify-between gap-4 bg-surface-0 border-4 border-surface-200 rounded-3xl p-4 sm:p-5"
    >
      <button
        aria-label="Quay lại"
        class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] border-surface-300 bg-surface-50 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
        data-testid="player-back-btn"
        type="button"
        v-if="useBackButton"
        @click="emit('back')"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-arrow-left"
        />
        <span>{{ backLabel }}</span>
      </button>
      <NuxtLink
        aria-label="Quay lại trang tổng quan chương trình"
        class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] border-surface-300 bg-surface-50 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5"
        data-testid="player-back-link"
        v-else
        :to="backTo"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-arrow-left"
        />
        <span>{{ backLabel }}</span>
      </NuxtLink>

      <div class="flex-1 min-w-[200px] space-y-1">
        <p class="text-sm font-bold text-brand-700">
          {{ stageLabel }} · Khoảng {{ unit.estimated_minutes }} phút
        </p>
        <h1
          class="font-heading text-xl sm:text-2xl font-bold leading-snug text-surface-900"
          data-testid="player-unit-title"
        >
          {{ unit.title_vi }}
        </h1>
      </div>

      <div
        class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-50 border-2 border-brand-200 text-base font-bold text-brand-800 tabular-nums"
        data-testid="player-step-indicator"
        v-if="!isUnitFinished && unit.activities.length > 0"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-layers"
        />
        <span v-if="isSingleActivityActive">Hoạt động mở lẻ</span>
        <span v-else>Hoạt động {{ currentStepIndex + 1 }} / {{ unit.activities.length }}</span>
      </div>
    </header>

    <!-- Gợi ý nhỏ dành cho bố mẹ đồng hành cùng bé -->
    <div
      class="rounded-2xl bg-brand-50 border-2 border-brand-200 px-5 py-3.5 flex items-start gap-2.5 text-base leading-relaxed text-brand-900"
      data-testid="player-adult-note"
      v-if="adultNote"
    >
      <UIcon
        aria-hidden="true"
        class="w-5 h-5 mt-1 shrink-0 text-brand-700"
        name="i-lucide-heart-handshake"
      />
      <span>{{ adultNote }}</span>
    </div>

    <!-- Thông báo chế độ chơi thử cho Guest (không lưu tiến độ) -->
    <div
      class="rounded-2xl bg-retry-50 border-2 border-retry-300 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
      data-testid="guest-no-save-notice"
      v-if="isGuest"
    >
      <div class="flex items-start gap-2.5 text-base leading-relaxed text-retry-900">
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 mt-1 shrink-0 text-retry-700"
          name="i-lucide-info"
        />
        <span>
          Bạn đang chơi thử ở chế độ Khách · Hệ thống không lưu tiến độ. Chơi
          thoải mái, không điểm số và không đếm ngược.
        </span>
      </div>
      <NuxtLink
        class="min-h-11 px-4 py-2 rounded-xl border-2 border-brand-600 bg-surface-0 text-brand-700 font-bold text-sm inline-flex items-center gap-1.5 shrink-0"
        data-testid="guest-notice-register-link"
        to="/register"
      >
        <span>Đăng ký lưu tiến độ</span>
      </NuxtLink>
    </div>

    <!-- Màn hình hoàn thành LearningUnit -->
    <section
      aria-label="Hoàn thành bài học chơi thử"
      class="bg-surface-0 border-4 border-success-300 rounded-3xl p-6 sm:p-10 text-center space-y-6 shadow-sm"
      data-testid="activity-player-complete"
      v-if="isUnitFinished"
    >
      <div
        class="w-20 h-20 rounded-full bg-success-100 border-4 border-success-300 mx-auto flex items-center justify-center"
      >
        <UIcon
          aria-hidden="true"
          class="w-10 h-10 text-success-700"
          name="i-lucide-sparkles"
        />
      </div>

      <div class="space-y-2 max-w-2xl mx-auto">
        <p class="text-base font-bold text-success-700">
          Hoàn thành trọn vẹn bài học
        </p>
        <h2
          class="font-heading text-2xl sm:text-3xl font-bold leading-snug text-surface-900"
        >
          Tuyệt vời quá! Bé và bố mẹ đã cùng khám phá xong “{{ unit.title_vi }}”
        </h2>
        <p class="text-base leading-relaxed text-surface-700">
          {{ unit.adult_guidance_vi }}
        </p>
      </div>

      <div
        class="rounded-2xl bg-brand-50 border-2 border-brand-200 p-5 max-w-2xl mx-auto space-y-3 text-left"
        data-testid="guest-complete-register-prompt"
        v-if="isGuest"
      >
        <h3 class="font-heading text-lg font-bold text-brand-900">
          Muốn lưu lại hành trình và mở thêm bài học cho bé?
        </h3>
        <p class="text-base leading-relaxed text-surface-700">
          Tiến độ chơi thử này không được lưu lại. Tạo tài khoản miễn phí để lưu
          tiến độ theo từng hồ sơ bé và tự chọn khung chương trình phù hợp.
        </p>
      </div>

      <div class="flex flex-wrap items-center justify-center gap-4 pt-2">
        <NuxtLink
          class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-2.5 shadow-sm transition-transform duration-150 active:translate-y-1"
          data-testid="complete-cta-register"
          to="/register"
          v-if="isGuest"
        >
          <UIcon
            aria-hidden="true"
            class="w-6 h-6 shrink-0"
            name="i-lucide-user-plus"
          />
          <span>Đăng ký miễn phí ngay</span>
        </NuxtLink>

        <button
          class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-brand-300 bg-brand-50 text-brand-800 font-heading text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
          data-testid="complete-replay-btn"
          type="button"
          @click="handleReplay"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-rotate-ccw"
          />
          <span>Chơi lại từ đầu</span>
        </button>

        <button
          class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
          data-testid="complete-back-today-btn"
          type="button"
          v-if="!isGuest && useBackButton"
          @click="emit('back')"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-arrow-left"
          />
          <span>{{ backLabel }}</span>
        </button>

        <NuxtLink
          class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1"
          data-testid="complete-back-curriculum"
          v-else
          :to="backTo"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-compass"
          />
          <span>Khám phá bài học khác</span>
        </NuxtLink>
      </div>
    </section>

    <!-- Trình chạy từng Activity tuần tự -->
    <template v-else-if="currentActivity">
      <div
        class="flex flex-wrap items-center justify-between gap-3"
        v-if="!isSingleActivityActive && currentStepIndex > 0"
      >
        <button
          class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-base font-bold inline-flex items-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
          data-testid="player-prev-activity-btn"
          type="button"
          @click="handlePrevActivity"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-chevron-left"
          />
          <span>Quay lại hoạt động trước</span>
        </button>
      </div>

      <ExploreCardActivity
        v-if="currentActivity.kind === 'explore-card'"
        :activity="currentActivity"
        @complete="handleActivityComplete"
      />

      <RealWorldActivity
        v-else-if="currentActivity.kind === 'real-world'"
        :activity="currentActivity"
        @complete="handleActivityComplete"
      />

      <ThinkPlayActivity
        v-else-if="currentActivity.kind === 'think-play'"
        :activity="currentActivity"
        @complete="handleActivityComplete"
      />

      <StoryRhymeActivity
        v-else-if="currentActivity.kind === 'story-rhyme'"
        :activity="currentActivity"
        @complete="handleActivityComplete"
      />

      <LiteracyTraceActivity
        v-else-if="currentActivity.kind === 'literacy-trace'"
        :activity="currentActivity"
        @complete="handleActivityComplete"
      />

      <CreativeLabActivity
        v-else-if="currentActivity.kind === 'creative-lab'"
        :activity="currentActivity"
        @complete="handleActivityComplete"
      />

      <InquiryDialogueActivity
        v-else-if="currentActivity.kind === 'inquiry-dialogue'"
        :activity="currentActivity"
        @complete="handleActivityComplete"
      />

      <MilestoneCheckActivity
        v-else-if="currentActivity.kind === 'milestone-check'"
        :activity="currentActivity"
        :child-uuid="childUuid"
        :is-guest="isGuest"
        @complete="handleActivityComplete"
      />

      <!-- Fallback sạch cho thể loại hoạt động lạ (API / client cũ) — US-29: không bao giờ màn trắng -->
      <section
        aria-label="Hoạt động đang được hoàn thiện"
        class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-6 sm:p-8 text-center space-y-5"
        data-testid="unsupported-activity-fallback"
        v-else
      >
        <div
          class="w-20 h-20 rounded-3xl bg-brand-50 border-3 border-brand-200 mx-auto flex items-center justify-center text-4xl select-none fallback-symbol"
        >
          {{ fallbackView.symbol }}
        </div>
        <div class="space-y-2 max-w-xl mx-auto">
          <h2 class="font-heading text-2xl font-bold text-surface-900">
            {{ fallbackView.title }}
          </h2>
          <p class="text-base leading-relaxed text-surface-700">
            {{ fallbackView.summary }}
          </p>
          <p class="text-base leading-relaxed text-brand-700 font-semibold">
            Thể loại hoạt động này đang được chuẩn bị ở đợt nâng cấp kế tiếp. Bé
            có thể chuyển sang hoạt động tiếp theo ngay nhé.
          </p>
        </div>
        <button
          class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
          data-testid="unsupported-activity-continue-btn"
          type="button"
          @click="handleActivityComplete(fallbackView.key)"
        >
          <span>Tiếp tục</span>
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-arrow-right"
          />
        </button>
      </section>
    </template>
  </div>
</template>

<script lang="ts" setup >
  import type {
    Activity,
    AgeStageKey,
    HydratedLearningUnit,
  } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import CreativeLabActivity from "~/components/curriculum/creative-lab-activity.vue";
  import ExploreCardActivity from "~/components/curriculum/explore-card-activity.vue";
  import InquiryDialogueActivity from "~/components/curriculum/inquiry-dialogue-activity.vue";
  import LiteracyTraceActivity from "~/components/curriculum/literacy-trace-activity.vue";
  import MilestoneCheckActivity from "~/components/curriculum/milestone-check-activity.vue";
  import RealWorldActivity from "~/components/curriculum/real-world-activity.vue";
  import StoryRhymeActivity from "~/components/curriculum/story-rhyme-activity.vue";
  import ThinkPlayActivity from "~/components/curriculum/think-play-activity.vue";
  import { playCurriculumSound } from "~/utils/curriculum-sound";

  const AGE_STAGE_LABELS: Record<AgeStageKey, string> = {
    "toddler-2-3": "Nhà trẻ 2–3 tuổi",
    "mam-3-4": "Lớp Mầm 3–4 tuổi",
    "choi-4-5": "Lớp Chồi 4–5 tuổi",
    "pre-k-5-6": "Lớp Lá 5–6 tuổi",
  };

  const props = withDefaults(
    defineProps<{
      unit: HydratedLearningUnit;
      isGuest?: boolean;
      childUuid?: string | null;
      backTo?: string;
      backLabel?: string;
      adultNote?: string | null;
      useBackButton?: boolean;
      initialCompletedActivityKeys?: readonly string[];
      initialActivityKey?: string | null;
      singleActivityMode?: boolean;
    }>(),
    {
      isGuest: true,
      childUuid: null,
      backTo: "/curriculum",
      backLabel: "Danh sách bài",
      adultNote: null,
      useBackButton: false,
      initialCompletedActivityKeys: () => [],
      initialActivityKey: null,
      singleActivityMode: false,
    }
  );

  const emit = defineEmits<{
    "activity-complete": [activityKey: string];
    "unit-complete": [unitKey: string];
    back: [];
  }>();

  function resolveInitialStepIndex(): number {
    if (!props.initialActivityKey) {
      return 0;
    }
    const matchedIndex = props.unit.activities.findIndex(
      (act) => act.key === props.initialActivityKey
    );
    return matchedIndex >= 0 ? matchedIndex : 0;
  }

  const currentStepIndex = ref<number>(resolveInitialStepIndex());
  const completedActivityKeys = ref<string[]>([
    ...props.initialCompletedActivityKeys,
  ]);
  const isUnitFinished = ref<boolean>(false);

  const isSingleActivityActive = computed<boolean>(() => {
    if (!(props.singleActivityMode && props.initialActivityKey)) {
      return false;
    }
    return props.unit.activities.some(
      (act) => act.key === props.initialActivityKey
    );
  });

  const stageLabel = computed<string>(
    () => AGE_STAGE_LABELS[props.unit.age_stage]
  );

  const currentActivity = computed<Activity | undefined>(
    () => props.unit.activities[currentStepIndex.value]
  );

  interface FallbackView {
    key: string;
    summary: string;
    symbol: string;
    title: string;
  }

  /** Đọc qua computed riêng để không bị thu hẹp về `never` khi mọi kind đã được xử lý. */
  const fallbackView = computed<FallbackView>(() => {
    const raw = props.unit.activities[currentStepIndex.value];
    return {
      key: raw?.key ?? "",
      summary: raw?.summary_vi ?? "",
      symbol: raw?.fallback?.symbol ?? "✨",
      title: raw?.title_vi ?? "",
    };
  });

  watch(
    () =>
      [
        props.unit.key,
        props.initialActivityKey,
        props.singleActivityMode,
      ] as const,
    () => {
      currentStepIndex.value = resolveInitialStepIndex();
      completedActivityKeys.value = [...props.initialCompletedActivityKeys];
      isUnitFinished.value = false;
    }
  );

  function handlePrevActivity(): void {
    if (isSingleActivityActive.value || currentStepIndex.value <= 0) {
      return;
    }
    playCurriculumSound("tap");
    currentStepIndex.value -= 1;
  }

  function handleActivityComplete(activityKey: string): void {
    if (!completedActivityKeys.value.includes(activityKey)) {
      completedActivityKeys.value = [
        ...completedActivityKeys.value,
        activityKey,
      ];
    }
    emit("activity-complete", activityKey);

    if (isSingleActivityActive.value) {
      isUnitFinished.value = true;
      emit("unit-complete", props.unit.key);
      return;
    }

    if (currentStepIndex.value < props.unit.activities.length - 1) {
      currentStepIndex.value += 1;
      return;
    }

    isUnitFinished.value = true;
    emit("unit-complete", props.unit.key);
  }

  function handleReplay(): void {
    playCurriculumSound("tap");
    currentStepIndex.value = resolveInitialStepIndex();
    completedActivityKeys.value = [];
    isUnitFinished.value = false;
  }
</script>

<style scoped>
  .fallback-symbol {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
