<template>
  <div
    class="min-h-screen min-h-dvh bg-surface-50 text-surface-900 overflow-y-auto"
    data-testid="curriculum-try-page"
  >
    <!-- Trạng thái đang tải -->
    <div
      aria-live="polite"
      class="max-w-xl mx-auto px-4 py-16 text-center space-y-4"
      data-testid="curriculum-try-loading"
      v-if="pending"
    >
      <div
        aria-hidden="true"
        class="w-12 h-12 border-4 border-surface-200 border-t-brand-600 rounded-full animate-spin mx-auto"
      />
      <p class="font-heading text-xl font-bold text-surface-800">
        Đang chuẩn bị bài học chơi thử cho bé...
      </p>
    </div>

    <!-- Trạng thái lỗi / không tìm thấy bài học -->
    <section
      aria-label="Không tìm thấy bài học"
      class="max-w-xl mx-auto px-4 py-14"
      data-testid="curriculum-try-error"
      v-else-if="fetchError || !unitResult"
    >
      <div
        class="bg-surface-0 border-4 border-retry-300 rounded-3xl p-8 text-center space-y-5 shadow-sm"
      >
        <div
          class="w-16 h-16 rounded-full bg-retry-100 border-2 border-retry-300 mx-auto flex items-center justify-center"
        >
          <UIcon
            aria-hidden="true"
            class="w-8 h-8 text-retry-700"
            name="i-lucide-compass"
          />
        </div>
        <h1 class="font-heading text-2xl font-bold text-surface-900">
          Chưa tìm thấy bài học chơi thử này
        </h1>
        <p class="text-base leading-relaxed text-surface-700">
          Bài học có thể đã được cập nhật hoặc đường dẫn chưa chính xác. Bố mẹ
          có thể quay lại trang tổng quan để chọn bài chơi thử khác cho bé.
        </p>
        <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
          <NuxtLink
            class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-base font-bold inline-flex items-center justify-center gap-2"
            data-testid="try-error-back-link"
            to="/curriculum"
          >
            <UIcon
              aria-hidden="true"
              class="w-5 h-5 shrink-0"
              name="i-lucide-arrow-left"
            />
            <span>Về tổng quan chương trình</span>
          </NuxtLink>
          <button
            class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-base font-bold cursor-pointer"
            data-testid="try-error-retry-btn"
            type="button"
            @click="refresh()"
          >
            Thử lại
          </button>
        </div>
      </div>
    </section>

    <!-- Bài học bị khoá (login / standard / premium) -->
    <div
      class="max-w-4xl mx-auto px-4 py-10"
      data-testid="curriculum-try-locked"
      v-else-if="unitResult.locked"
    >
      <LockedUnitPrompt
        :access-tier="unitResult.required_tier"
        :age-stage-label="getStageLabel(unitResult.unit.age_stage)"
        :show-back-to-overview="true"
        :unit-summary="unitResult.unit.summary_vi"
        :unit-title="unitResult.unit.title_vi"
      />
    </div>

    <!-- Bài học bậc FREE: chạy ActivityPlayer cho Guest -->
    <ActivityPlayer
      v-else
      :is-guest="true"
      :unit="unitResult.unit"
    />
  </div>
</template>

<script lang="ts" setup >
  import type { AccessCheckedUnitResult, AgeStageKey } from "@mindkid/curriculum";
  import { computed } from "vue";
  import { definePageMeta, useFetch, useRoute } from "#imports";
  import ActivityPlayer from "~/components/curriculum/activity-player.vue";
  import LockedUnitPrompt from "~/components/curriculum/locked-unit-prompt.vue";

  definePageMeta({
    layout: "kid",
  });

  const AGE_STAGE_LABELS: Record<AgeStageKey, string> = {
    "toddler-2-3": "Nhà trẻ 2–3 tuổi",
    "mam-3-4": "Lớp Mầm 3–4 tuổi",
    "choi-4-5": "Lớp Chồi 4–5 tuổi",
    "pre-k-5-6": "Lớp Lá 5–6 tuổi",
  };

  const route = useRoute();

  const unitKey = computed<string>(() => {
    const param = route.params.unitKey;
    if (Array.isArray(param)) {
      return param[0] ?? "";
    }
    return typeof param === "string" ? param : "";
  });

  const apiUrl = computed<string>(
    () => `/api/guest/curriculum/units/${encodeURIComponent(unitKey.value)}`
  );

  const {
    data: unitResult,
    pending,
    error: fetchError,
    refresh,
  } = useFetch<AccessCheckedUnitResult>(apiUrl);

  function getStageLabel(stage: AgeStageKey): string {
    return AGE_STAGE_LABELS[stage];
  }
</script>
