<template>
  <div class="w-full max-w-4xl mx-auto space-y-6" data-testid="today-play-view">
    <!-- Trạng thái đang tải -->
    <div
      aria-live="polite"
      class="bg-surface-0 border-4 border-surface-200 rounded-3xl p-8 text-center space-y-3"
      data-testid="today-loading"
      v-if="loading"
    >
      <UIcon
        aria-hidden="true"
        class="w-10 h-10 mx-auto animate-spin text-brand-600"
        name="i-lucide-loader-2"
      />
      <p class="font-heading text-lg font-bold text-surface-800">
        Đang chuẩn bị bài học hôm nay cho bé...
      </p>
    </div>

    <!-- Trạng thái lỗi tải dữ liệu -->
    <div
      class="bg-surface-0 border-4 border-retry-300 rounded-3xl p-8 text-center space-y-4"
      data-testid="today-error"
      v-else-if="loadError || !todayData"
    >
      <UIcon
        aria-hidden="true"
        class="w-10 h-10 mx-auto text-retry-700"
        name="i-lucide-cloud-off"
      />
      <p class="font-heading text-xl font-bold text-surface-900">
        {{ loadError || "Chưa tải được bài học hôm nay." }}
      </p>
      <button
        class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] border-brand-700 bg-brand-600 text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="today-retry-btn"
        type="button"
        @click="loadTodayPlay()"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-refresh-cw"
        />
        <span>Thử tải lại</span>
      </button>
    </div>

    <!-- Trạng thái chưa gán chương trình học -->
    <section
      class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-6 sm:p-8 text-center space-y-5"
      data-testid="today-unassigned-state"
      v-else-if="!todayData.has_assigned_plan"
    >
      <div
        class="w-20 h-20 rounded-full bg-brand-50 border-4 border-brand-200 mx-auto flex items-center justify-center"
      >
        <UIcon
          aria-hidden="true"
          class="w-10 h-10 text-brand-700"
          name="i-lucide-compass"
        />
      </div>
      <div class="space-y-2 max-w-xl mx-auto">
        <h2 class="font-heading text-2xl font-bold text-surface-900">
          Bé chưa có khung chương trình hôm nay
        </h2>
        <p class="text-base leading-relaxed text-surface-700">
          Nhờ bố mẹ chọn một khung chương trình học–chơi phù hợp trong hồ sơ của
          bé để bắt đầu hành trình mỗi ngày nhé.
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-3">
        <NuxtLink
          class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1"
          data-testid="today-assign-plan-link"
          :to="`/me/children/${encodeURIComponent(childUuid)}`"
        >
          <UIcon
            aria-hidden="true"
            class="w-6 h-6 shrink-0"
            name="i-lucide-sparkles"
          />
          <span>Chọn chương trình cho bé</span>
        </NuxtLink>

        <NuxtLink
          class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] border-brand-300 bg-brand-50 text-brand-800 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1"
          data-testid="today-go-explore-link"
          to="/play/explore"
        >
          <UIcon
            aria-hidden="true"
            class="w-6 h-6 shrink-0"
            name="i-lucide-compass"
          />
          <span>Khám phá tự do</span>
        </NuxtLink>
      </div>
    </section>

    <!-- Đang chơi một LearningUnit cụ thể -->
    <div class="space-y-4" v-else-if="selectedUnit">
      <div
        class="rounded-2xl bg-retry-50 border-2 border-retry-300 px-5 py-3.5 flex items-center gap-2.5 text-base font-semibold text-retry-900"
        data-testid="today-progress-error"
        role="alert"
        v-if="progressError"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0 text-retry-700"
          name="i-lucide-alert-circle"
        />
        <span>{{ progressError }}</span>
      </div>

      <ActivityPlayer
        back-label="Hôm nay của bé"
        v-if="!selectedUnit.locked"
        :adult-note="selectedUnit.adult_note"
        :child-uuid="childUuid"
        :initial-completed-activity-keys="completedKeysForSelected"
        :is-guest="false"
        :unit="selectedUnit.unit"
        :use-back-button="true"
        @activity-complete="handleActivityComplete"
        @back="handleBackToList"
      />

      <div class="space-y-4" v-else>
        <button
          class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
          data-testid="today-locked-back-btn"
          type="button"
          @click="handleBackToList"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-arrow-left"
          />
          <span>Quay lại Hôm nay của bé</span>
        </button>

        <LockedUnitPrompt
          back-label="Hôm nay của bé"
          :access-tier="selectedUnit.required_tier"
          :is-authenticated="true"
          :unit-summary="selectedUnit.unit.summary_vi"
          :unit-title="selectedUnit.unit.title_vi"
          @back="handleBackToList"
          @request-upgrade="emit('request-upgrade')"
        />
      </div>
    </div>

    <!-- Danh sách bài học Hôm nay của bé (1–3 bài) -->
    <section
      class="space-y-6"
      data-testid="today-units-list"
      v-else
    >
      <div
        class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
      >
        <div class="space-y-1">
          <p class="text-sm font-bold text-brand-700">
            Hôm nay của {{ todayData.child.display_name }}
          </p>
          <h1
            class="font-heading text-2xl sm:text-3xl font-bold text-surface-900"
          >
            {{
              todayData.assigned_plan?.program_name_vi || "Bài học hôm nay"
            }}
          </h1>
        </div>

        <div
          class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success-50 border-2 border-success-300 text-success-800 font-bold text-base tabular-nums"
          data-testid="today-summary-pill"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-check-circle-2"
          />
          <span>
            Đã khám phá {{ todayData.progress_summary.completed_activities_count }}/{{
              todayData.progress_summary.total_activities_count
            }}
            hoạt động
          </span>
        </div>
      </div>

      <div
        class="rounded-3xl bg-success-50 border-4 border-success-300 p-5 flex items-center gap-3 text-success-900"
        data-testid="today-all-completed-banner"
        v-if="todayData.all_completed"
      >
        <UIcon
          aria-hidden="true"
          class="w-7 h-7 shrink-0 text-success-700"
          name="i-lucide-sparkles"
        />
        <p class="font-heading text-lg font-bold">
          Bé đã hoàn thành hết các bài hôm nay rồi! Có thể chơi lại bài mình
          thích bất cứ lúc nào.
        </p>
      </div>

      <div class="grid gap-5">
        <article
          class="bg-surface-0 border-4 border-surface-200 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm"
          v-for="item in todayData.today_units"
          :key="item.unit.key"
        >
          <div class="space-y-3 flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center px-3 py-1 rounded-full bg-brand-50 border-2 border-brand-200 text-brand-800 text-sm font-bold"
                v-for="phase in resolveUnitPhases(item)"
                :key="`${item.unit.key}-${phase}`"
              >
                {{ PHASE_LABELS[phase] }}
              </span>

              <span
                class="inline-flex items-center px-3 py-1 rounded-full bg-surface-100 border-2 border-surface-200 text-surface-700 text-sm font-bold tabular-nums"
              >
                {{ item.completed_activity_count }}/{{ item.total_activity_count }}
                hoạt động
              </span>
            </div>

            <h2 class="font-heading text-xl sm:text-2xl font-bold text-surface-900">
              {{ item.unit.title_vi }}
            </h2>

            <p class="text-base leading-relaxed text-surface-700">
              {{ item.unit.summary_vi }}
            </p>
          </div>

          <button
            class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] font-heading text-lg font-bold inline-flex items-center justify-center gap-2.5 shrink-0 transition-transform duration-150 active:translate-y-1 cursor-pointer"
            type="button"
            :class="ctaClass(item)"
            :data-testid="`today-unit-cta-${item.unit.key}`"
            @click="handleSelectUnit(item)"
          >
            <UIcon
              aria-hidden="true"
              class="w-6 h-6 shrink-0"
              :name="item.locked ? 'i-lucide-lock' : 'i-lucide-play'"
            />
            <span>{{ resolveUnitCtaLabel(item) }}</span>
          </button>
        </article>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
  import type { UnitPhase } from "@mindkid/curriculum";
  import { normalizeApiError } from "@mindkid/errors/client";
  import { computed, onMounted, ref, watch } from "vue";
  import type {
    ChildTodayPlayResponse,
    RecordChildProgressResponse,
    TodayPlayUnitDto,
  } from "#shared/types/curriculum-v2";
  import ActivityPlayer from "~/components/curriculum/activity-player.vue";
  import LockedUnitPrompt from "~/components/curriculum/locked-unit-prompt.vue";
  import { isNoActiveChildError } from "~/composables/play/no-active-child";
  import { useApi } from "~/composables/use-api";

  const PHASE_ORDER: readonly UnitPhase[] = [
    "discover",
    "play-create",
    "apply-reflect",
  ];

  const PHASE_LABELS: Record<UnitPhase, string> = {
    discover: "Biết",
    "play-create": "Nghĩ & Tạo",
    "apply-reflect": "Sống",
  };

  const props = defineProps<{
    childUuid: string;
  }>();

  const emit = defineEmits<{
    "no-active-child": [];
    "request-upgrade": [];
  }>();

  const api = useApi();

  const loading = ref<boolean>(true);
  const loadError = ref<string>("");
  const progressError = ref<string>("");
  const todayData = ref<ChildTodayPlayResponse | null>(null);
  const selectedUnit = ref<TodayPlayUnitDto | null>(null);

  const completedKeysForSelected = computed<readonly string[]>(() => {
    if (!selectedUnit.value) {
      return [];
    }
    return selectedUnit.value.activity_progress
      .filter((item) => item.status === "completed")
      .map((item) => item.activity_key);
  });

  function resolveUnitPhases(item: TodayPlayUnitDto): readonly UnitPhase[] {
    const present = new Set<UnitPhase>(
      item.unit.activities.map((act) => act.phase)
    );
    return PHASE_ORDER.filter((phase) => present.has(phase));
  }

  function resolveUnitCtaLabel(item: TodayPlayUnitDto): string {
    if (item.locked) {
      return "Xem gói mở khoá";
    }
    if (item.status === "completed") {
      return "Chơi lại bài này";
    }
    if (item.status === "in_progress") {
      return "Tiếp tục khám phá";
    }
    return "Bắt đầu khám phá";
  }

  function ctaClass(item: TodayPlayUnitDto): string {
    if (item.locked) {
      return "border-brand-300 bg-brand-50 text-brand-800";
    }
    if (item.status === "completed") {
      return "border-success-600 bg-success-100 text-success-900";
    }
    return "border-cta-700 bg-cta text-surface-0 shadow-sm";
  }

  function handleSelectUnit(item: TodayPlayUnitDto): void {
    progressError.value = "";
    selectedUnit.value = item;
  }

  async function loadTodayPlay(
    options: { silent?: boolean } = {}
  ): Promise<void> {
    if (!options.silent) {
      loading.value = true;
    }
    loadError.value = "";
    try {
      const response = await api<ChildTodayPlayResponse>(
        `/api/users/children/${encodeURIComponent(props.childUuid)}/play/today`
      );
      todayData.value = response;
    } catch (err) {
      const errObj = err instanceof Object ? err : null;
      if (
        isNoActiveChildError(errObj) ||
        normalizeApiError(err).code === "NO_ACTIVE_CHILD"
      ) {
        emit("no-active-child");
        return;
      }
      loadError.value =
        normalizeApiError(err).message ||
        "Không thể tải danh sách bài học hôm nay.";
    } finally {
      loading.value = false;
    }
  }

  async function handleActivityComplete(activityKey: string): Promise<void> {
    if (!selectedUnit.value) {
      return;
    }
    progressError.value = "";
    try {
      await api<RecordChildProgressResponse>(
        `/api/users/children/${encodeURIComponent(props.childUuid)}/progress`,
        {
          method: "POST",
          body: {
            unit_key: selectedUnit.value.unit.key,
            activity_key: activityKey,
            status: "completed",
          },
        }
      );
      await loadTodayPlay({ silent: true });
    } catch (err) {
      const errObj = err instanceof Object ? err : null;
      if (
        isNoActiveChildError(errObj) ||
        normalizeApiError(err).code === "NO_ACTIVE_CHILD"
      ) {
        emit("no-active-child");
        return;
      }
      progressError.value =
        normalizeApiError(err).message ||
        "Chưa lưu được tiến độ hoạt động. Bố mẹ thử lại sau nhé.";
    }
  }

  function handleBackToList(): void {
    progressError.value = "";
    selectedUnit.value = null;
  }

  watch(
    () => props.childUuid,
    () => {
      selectedUnit.value = null;
      loadTodayPlay();
    }
  );

  onMounted(() => {
    loadTodayPlay();
  });
</script>
