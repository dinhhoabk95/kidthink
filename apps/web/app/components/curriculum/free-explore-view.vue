<template>
  <div
    class="w-full max-w-5xl mx-auto space-y-6"
    data-testid="free-explore-view"
  >
    <!-- Trạng thái đang tải -->
    <div
      aria-live="polite"
      class="bg-surface-0 border-4 border-surface-200 rounded-3xl p-8 text-center space-y-3"
      data-testid="explore-loading"
      v-if="loading"
    >
      <UIcon
        aria-hidden="true"
        class="w-10 h-10 mx-auto animate-spin text-brand-600"
        name="i-lucide-loader-2"
      />
      <p class="font-heading text-lg font-bold text-surface-800">
        Đang chuẩn bị kho khám phá cho bé...
      </p>
    </div>

    <!-- Trạng thái lỗi tải dữ liệu -->
    <div
      class="bg-surface-0 border-4 border-retry-300 rounded-3xl p-8 text-center space-y-4"
      data-testid="explore-error"
      v-else-if="loadError || !exploreData"
    >
      <UIcon
        aria-hidden="true"
        class="w-10 h-10 mx-auto text-retry-700"
        name="i-lucide-cloud-off"
      />
      <p class="font-heading text-xl font-bold text-surface-900">
        {{ loadError || "Chưa tải được kho khám phá." }}
      </p>
      <button
        class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] border-brand-700 bg-brand-600 text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="explore-retry-btn"
        type="button"
        @click="loadExplorePlay()"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-refresh-cw"
        />
        <span>Thử tải lại</span>
      </button>
    </div>

    <!-- Thông báo quyền truy cập lịch sự dành cho người lớn -->
    <LockedUnitPrompt
      back-label="Quay lại khám phá"
      v-else-if="lockedTarget"
      :access-tier="lockedTarget.accessTier"
      :is-authenticated="true"
      :unit-summary="lockedTarget.summary"
      :unit-title="lockedTarget.title"
      @back="handleBackToList"
      @request-upgrade="emit('request-upgrade')"
    />

    <!-- Đang chơi Unit hoặc mở lẻ 1 Activity -->
    <div class="space-y-4" v-else-if="selectedUnit && !selectedUnit.locked">
      <div
        class="rounded-2xl bg-retry-50 border-2 border-retry-300 px-5 py-3.5 flex items-center gap-2.5 text-base font-semibold text-retry-900"
        data-testid="explore-progress-error"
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
        back-label="Khám phá tự do"
        :child-uuid="childUuid"
        :initial-activity-key="selectedActivityKey"
        :initial-completed-activity-keys="completedKeysForSelected"
        :is-guest="false"
        :single-activity-mode="Boolean(selectedActivityKey)"
        :unit="selectedUnit.unit"
        :use-back-button="true"
        @activity-complete="handleActivityComplete"
        @back="handleBackToList"
      />
    </div>

    <!-- Danh sách khám phá tự do + bộ lọc -->
    <section class="space-y-6" v-else>
      <!-- Thanh tổng quan -->
      <div
        class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
      >
        <div class="space-y-1">
          <p class="text-sm font-bold text-brand-700">
            Kho khám phá của {{ exploreData.child.display_name }}
          </p>
          <h1
            class="font-heading text-2xl sm:text-3xl font-bold text-surface-900"
          >
            Khám phá tự do theo sở thích của bé
          </h1>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span
            class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success-50 border-2 border-success-300 text-success-800 font-bold text-base tabular-nums"
          >
            <UIcon
              aria-hidden="true"
              class="w-5 h-5 shrink-0"
              name="i-lucide-unlock"
            />
            <span>{{ exploreData.unlocked_units_count }} bài đang mở</span>
          </span>
          <span
            class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-100 border-2 border-surface-200 text-surface-700 font-bold text-base tabular-nums"
          >
            <span>Tổng {{ exploreData.total_units_count }} bài</span>
          </span>
        </div>
      </div>

      <!-- Bộ lọc theo Nấc tuổi / Chủ đề / Góc hoạt động / Nhóm nội dung -->
      <section
        aria-label="Bộ lọc bài học khám phá tự do"
        class="bg-surface-0 border-4 border-surface-200 rounded-3xl p-5 sm:p-6 space-y-5"
        data-testid="explore-filters"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-heading text-xl font-bold text-surface-900">
            Chọn góc chơi bé thích
          </h2>
          <button
            class="min-h-16 min-w-16 px-5 py-3 rounded-2xl border-[3px] border-brand-300 bg-brand-50 text-brand-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
            data-testid="explore-clear-filters-btn"
            type="button"
            v-if="hasActiveFilters"
            @click="clearAllFilters"
          >
            <UIcon
              aria-hidden="true"
              class="w-5 h-5 shrink-0"
              name="i-lucide-rotate-ccw"
            />
            <span>Xem tất cả</span>
          </button>
        </div>

        <!-- Nấc tuổi -->
        <div class="space-y-2">
          <p class="text-base font-bold text-surface-700">Độ tuổi gợi ý</p>
          <div class="flex flex-wrap gap-2.5">
            <button
              class="min-h-16 min-w-16 px-4 py-3 rounded-2xl border-[3px] font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
              type="button"
              v-for="stage in exploreData.filter_options.age_stages"
              :key="stage.key"
              :aria-pressed="selectedAgeStage === stage.key"
              :class="filterChipClass(selectedAgeStage === stage.key)"
              :data-testid="`explore-filter-age-${stage.key}`"
              @click="toggleAgeStage(stage.key)"
            >
              <span>{{ stage.short_label_vi }}</span>
            </button>
          </div>
        </div>

        <!-- Chủ đề -->
        <div class="space-y-2">
          <p class="text-base font-bold text-surface-700">Chủ đề</p>
          <div class="flex flex-wrap gap-2.5">
            <button
              class="min-h-16 min-w-16 px-4 py-3 rounded-2xl border-[3px] font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
              type="button"
              v-for="theme in exploreData.filter_options.themes"
              :key="theme.key"
              :aria-pressed="selectedTheme === theme.key"
              :class="filterChipClass(selectedTheme === theme.key)"
              :data-testid="`explore-filter-theme-${theme.key}`"
              @click="toggleTheme(theme.key)"
            >
              <span>{{ theme.name_vi }}</span>
            </button>
          </div>
        </div>

        <!-- Góc hoạt động -->
        <div class="space-y-2">
          <p class="text-base font-bold text-surface-700">Góc hoạt động</p>
          <div class="flex flex-wrap gap-2.5">
            <button
              class="min-h-16 min-w-16 px-4 py-3 rounded-2xl border-[3px] font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
              type="button"
              v-for="kind in exploreData.filter_options.activity_kinds"
              :key="kind.key"
              :aria-pressed="selectedKind === kind.key"
              :class="filterChipClass(selectedKind === kind.key)"
              :data-testid="`explore-filter-kind-${kind.key}`"
              @click="toggleKind(kind.key)"
            >
              <span>{{ kind.name_vi }}</span>
            </button>
          </div>
        </div>

        <!-- Nhóm nội dung -->
        <div class="space-y-2">
          <p class="text-base font-bold text-surface-700">Nhóm nội dung</p>
          <div class="flex flex-wrap gap-2.5">
            <button
              class="min-h-16 min-w-16 px-4 py-3 rounded-2xl border-[3px] font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
              type="button"
              v-for="domain in exploreData.filter_options.domains"
              :key="domain.key"
              :aria-pressed="selectedDomain === domain.key"
              :class="filterChipClass(selectedDomain === domain.key)"
              :data-testid="`explore-filter-domain-${domain.key}`"
              @click="toggleDomain(domain.key)"
            >
              <span>{{ domain.short_name_vi }}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Trạng thái trống khi lọc không ra bài -->
      <section
        class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-8 text-center space-y-4"
        data-testid="explore-empty-state"
        v-if="exploreData.units.length === 0"
      >
        <div
          class="w-20 h-20 rounded-full bg-brand-50 border-4 border-brand-200 mx-auto flex items-center justify-center"
        >
          <UIcon
            aria-hidden="true"
            class="w-10 h-10 text-brand-700"
            name="i-lucide-search-x"
          />
        </div>
        <div class="space-y-2 max-w-lg mx-auto">
          <h2 class="font-heading text-2xl font-bold text-surface-900">
            Chưa có bài học phù hợp bộ lọc này
          </h2>
          <p class="text-base leading-relaxed text-surface-700">
            Bố mẹ thử bỏ bớt bộ lọc để xem toàn bộ kho bài học đang mở cho bé
            nhé.
          </p>
        </div>
        <button
          class="min-h-16 min-w-16 px-7 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
          data-testid="explore-empty-clear-btn"
          type="button"
          v-if="hasActiveFilters"
          @click="clearAllFilters"
        >
          <UIcon
            aria-hidden="true"
            class="w-5 h-5 shrink-0"
            name="i-lucide-rotate-ccw"
          />
          <span>Xóa bộ lọc</span>
        </button>
      </section>

      <!-- Danh sách LearningUnit + hoạt động mở lẻ -->
      <div class="grid gap-6" data-testid="explore-units-list" v-else>
        <article
          class="bg-surface-0 border-4 border-surface-200 rounded-3xl p-5 sm:p-6 space-y-5 shadow-sm"
          v-for="item in exploreData.units"
          :key="item.unit.key"
        >
          <div
            class="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div class="space-y-2 flex-1 min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold"
                  :class="
                    item.locked
                      ? 'bg-retry-100 text-retry-900'
                      : 'bg-success-100 text-success-800'
                  "
                >
                  {{
                    item.locked
                      ? TIER_LABELS[item.required_tier]
                      : "Đang mở cho bé"
                  }}
                </span>
                <span
                  class="inline-flex items-center px-3 py-1 rounded-full bg-surface-100 border-2 border-surface-200 text-surface-700 text-sm font-bold tabular-nums"
                >
                  {{ item.completed_activity_count }}/{{
                    item.total_activity_count
                  }}
                  hoạt động
                </span>
              </div>

              <h2
                class="font-heading text-xl sm:text-2xl font-bold text-surface-900"
              >
                {{ item.unit.title_vi }}
              </h2>
              <p class="text-base leading-relaxed text-surface-700">
                {{ item.unit.summary_vi }}
              </p>
            </div>

            <button
              class="min-h-16 min-w-16 px-6 py-4 rounded-2xl border-[3px] font-heading text-lg font-bold inline-flex items-center justify-center gap-2.5 shrink-0 transition-transform duration-150 active:translate-y-1 cursor-pointer"
              type="button"
              :class="unitCtaClass(item)"
              :data-testid="`explore-unit-cta-${item.unit.key}`"
              @click="handleSelectUnit(item)"
            >
              <UIcon
                aria-hidden="true"
                class="w-6 h-6 shrink-0"
                :name="item.locked ? 'i-lucide-lock' : 'i-lucide-play'"
              />
              <span>{{ item.locked ? "Xem gói mở khoá" : "Chơi cả bài" }}</span>
            </button>
          </div>

          <!-- Danh sách hoạt động để mở lẻ -->
          <div
            class="border-t-2 border-surface-200 pt-4 space-y-3"
            v-if="item.activity_items.length > 0"
          >
            <p class="text-sm font-bold text-surface-700">
              Hoặc chọn mở lẻ từng hoạt động
            </p>
            <div class="grid gap-3 sm:grid-cols-2">
              <button
                class="min-h-16 min-w-16 p-4 rounded-2xl border-[3px] text-left flex items-center justify-between gap-3 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
                type="button"
                v-for="act in item.activity_items"
                :key="act.activity_key"
                :class="activityBtnClass(item, act)"
                :data-testid="`explore-activity-btn-${act.activity_key}`"
                @click="handleSelectActivity(item, act)"
              >
                <div class="space-y-1 min-w-0 flex-1">
                  <p class="font-heading text-base font-bold text-surface-900">
                    {{ act.title_vi }}
                  </p>
                  <p class="text-sm text-surface-700 line-clamp-2">
                    {{ act.summary_vi }}
                  </p>
                </div>
                <UIcon
                  aria-hidden="true"
                  class="w-6 h-6 shrink-0"
                  :class="activityIconClass(item, act)"
                  :name="activityIconName(item, act)"
                />
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
  import type {
    AccessTier,
    ActivityKindKey,
    AgeStageKey,
    DomainKey,
    ThemeKey,
  } from "@mindkid/curriculum";
  import { normalizeApiError } from "@mindkid/errors/client";
  import { computed, onMounted, ref, watch } from "vue";
  import type {
    ChildExplorePlayResponse,
    ExploreActivityItemDto,
    ExplorePlayUnitDto,
    RecordChildProgressResponse,
  } from "#shared/types/curriculum-v2";
  import ActivityPlayer from "~/components/curriculum/activity-player.vue";
  import LockedUnitPrompt from "~/components/curriculum/locked-unit-prompt.vue";
  import { isNoActiveChildError } from "~/composables/play/no-active-child";
  import { useApi } from "~/composables/use-api";

  interface LockedTargetState {
    readonly accessTier: AccessTier;
    readonly title: string;
    readonly summary: string;
  }

  const TIER_LABELS: Record<Exclude<AccessTier, "free">, string> = {
    login: "Mở khi đăng nhập",
    standard: "Gói Tiêu chuẩn",
    premium: "Gói Chuyên sâu",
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
  const exploreData = ref<ChildExplorePlayResponse | null>(null);

  const selectedAgeStage = ref<AgeStageKey | null>(null);
  const selectedTheme = ref<ThemeKey | null>(null);
  const selectedKind = ref<ActivityKindKey | null>(null);
  const selectedDomain = ref<DomainKey | null>(null);

  const selectedUnit = ref<ExplorePlayUnitDto | null>(null);
  const selectedActivityKey = ref<string | null>(null);
  const lockedTarget = ref<LockedTargetState | null>(null);

  const hasActiveFilters = computed<boolean>(() =>
    Boolean(
      selectedAgeStage.value ||
        selectedTheme.value ||
        selectedKind.value ||
        selectedDomain.value
    )
  );

  const completedKeysForSelected = computed<readonly string[]>(() => {
    if (!selectedUnit.value) {
      return [];
    }
    return selectedUnit.value.activity_items
      .filter((item) => item.status === "completed")
      .map((item) => item.activity_key);
  });

  function filterChipClass(isActive: boolean): string {
    return isActive
      ? "border-brand-600 bg-brand-600 text-surface-0 shadow-sm"
      : "border-surface-300 bg-surface-50 text-surface-800";
  }

  function unitCtaClass(item: ExplorePlayUnitDto): string {
    if (item.locked) {
      return "border-brand-300 bg-brand-50 text-brand-800";
    }
    if (item.status === "completed") {
      return "border-success-600 bg-success-100 text-success-900";
    }
    return "border-cta-700 bg-cta text-surface-0 shadow-sm";
  }

  function activityBtnClass(
    item: ExplorePlayUnitDto,
    act: ExploreActivityItemDto
  ): string {
    if (item.locked || act.locked) {
      return "border-surface-200 bg-surface-50";
    }
    if (act.status === "completed") {
      return "border-success-300 bg-success-50";
    }
    return "border-brand-200 bg-brand-50";
  }

  function activityIconClass(
    item: ExplorePlayUnitDto,
    act: ExploreActivityItemDto
  ): string {
    if (item.locked || act.locked) {
      return "text-brand-700";
    }
    if (act.status === "completed") {
      return "text-success-700";
    }
    return "text-cta-700";
  }

  function activityIconName(
    item: ExplorePlayUnitDto,
    act: ExploreActivityItemDto
  ): string {
    if (item.locked || act.locked) {
      return "i-lucide-lock";
    }
    if (act.status === "completed") {
      return "i-lucide-check-circle-2";
    }
    return "i-lucide-play-circle";
  }

  function buildExploreUrl(): string {
    const base = `/api/users/children/${encodeURIComponent(props.childUuid)}/play/explore`;
    const params = new URLSearchParams();
    if (selectedTheme.value) {
      params.set("theme", selectedTheme.value);
    }
    if (selectedDomain.value) {
      params.set("domain", selectedDomain.value);
    }
    if (selectedKind.value) {
      params.set("activity_kind", selectedKind.value);
    }
    if (selectedAgeStage.value) {
      params.set("age_stage", selectedAgeStage.value);
    }
    const query = params.toString();
    return query.length > 0 ? `${base}?${query}` : base;
  }

  async function loadExplorePlay(
    options: { silent?: boolean } = {}
  ): Promise<void> {
    if (!options.silent) {
      loading.value = true;
    }
    loadError.value = "";
    try {
      const response = await api<ChildExplorePlayResponse>(buildExploreUrl());
      exploreData.value = response;
      if (selectedUnit.value) {
        const refreshedUnit = response.units.find(
          (u) => u.unit.key === selectedUnit.value?.unit.key
        );
        if (refreshedUnit) {
          selectedUnit.value = refreshedUnit;
        }
      }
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
        "Không thể tải danh sách khám phá tự do.";
    } finally {
      loading.value = false;
    }
  }

  function toggleAgeStage(key: AgeStageKey): void {
    selectedAgeStage.value = selectedAgeStage.value === key ? null : key;
    loadExplorePlay();
  }

  function toggleTheme(key: ThemeKey): void {
    selectedTheme.value = selectedTheme.value === key ? null : key;
    loadExplorePlay();
  }

  function toggleKind(key: ActivityKindKey): void {
    selectedKind.value = selectedKind.value === key ? null : key;
    loadExplorePlay();
  }

  function toggleDomain(key: DomainKey): void {
    selectedDomain.value = selectedDomain.value === key ? null : key;
    loadExplorePlay();
  }

  function clearAllFilters(): void {
    selectedAgeStage.value = null;
    selectedTheme.value = null;
    selectedKind.value = null;
    selectedDomain.value = null;
    loadExplorePlay();
  }

  function handleSelectUnit(item: ExplorePlayUnitDto): void {
    progressError.value = "";
    if (item.locked) {
      selectedUnit.value = null;
      selectedActivityKey.value = null;
      lockedTarget.value = {
        accessTier: item.required_tier,
        title: item.unit.title_vi,
        summary: item.unit.summary_vi,
      };
      return;
    }
    lockedTarget.value = null;
    selectedActivityKey.value = null;
    selectedUnit.value = item;
  }

  function handleSelectActivity(
    item: ExplorePlayUnitDto,
    act: ExploreActivityItemDto
  ): void {
    progressError.value = "";
    if (item.locked || act.locked) {
      selectedUnit.value = null;
      selectedActivityKey.value = null;
      lockedTarget.value = {
        accessTier: act.required_tier ?? item.required_tier ?? "standard",
        title: act.title_vi,
        summary: act.summary_vi,
      };
      return;
    }
    lockedTarget.value = null;
    selectedActivityKey.value = act.activity_key;
    selectedUnit.value = item;
  }

  function handleBackToList(): void {
    progressError.value = "";
    selectedUnit.value = null;
    selectedActivityKey.value = null;
    lockedTarget.value = null;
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
      await loadExplorePlay({ silent: true });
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

  watch(
    () => props.childUuid,
    () => {
      handleBackToList();
      loadExplorePlay();
    }
  );

  onMounted(() => {
    loadExplorePlay();
  });
</script>
