<template>
  <div
    class="min-h-screen flex flex-col bg-surface-50 text-surface-900 dark:bg-surface-900 dark:text-surface-100"
  >
    <PublicNavbar />

    <main class="flex-1 py-10 px-4 pb-16 min-w-0" id="main-content">
      <div class="max-w-[1200px] mx-auto w-full space-y-12 min-w-0">
        <!-- Đầu trang tổng quan MindKid v2 -->
        <header class="text-center space-y-4 max-w-3xl mx-auto">
          <span
            class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-200 text-sm font-bold"
          >
            <UIcon
              aria-hidden="true"
              class="w-4 h-4 shrink-0"
              name="i-lucide-sparkles"
            />
            <span>Chương trình Giáo dục Toàn diện 2–6 tuổi</span>
          </span>
          <h1
            class="font-heading text-3xl sm:text-4xl font-bold leading-snug text-surface-900 dark:text-surface-50"
          >
            8 Khung Chương trình Đề xuất & 30 Chủ đề Khám phá
          </h1>
          <p
            class="text-base sm:text-lg leading-relaxed text-surface-700 dark:text-surface-200"
          >
            Trải nghiệm chơi thử trực tiếp các bài học mẫu cho 4 nấc tuổi 2–3,
            3–4, 4–5 và 5–6 mà không cần đăng nhập — không điểm số, không áp lực
            đếm ngược.
          </p>
        </header>

        <!-- Trạng thái tải dữ liệu -->
        <div
          aria-live="polite"
          class="bg-surface-0 dark:bg-surface-800 border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-3xl p-10 text-center max-w-xl mx-auto space-y-3"
          data-testid="curriculum-overview-loading"
          v-if="pending"
        >
          <div
            aria-hidden="true"
            class="w-10 h-10 border-4 border-surface-200 dark:border-surface-700 border-t-brand-600 rounded-full animate-spin mx-auto"
          />
          <p class="text-base text-surface-700 dark:text-surface-200">
            Đang tải tổng quan chương trình MindKid...
          </p>
        </div>

        <!-- Trạng thái lỗi tải dữ liệu -->
        <div
          class="bg-surface-0 dark:bg-surface-800 border-4 border-retry-300 dark:border-retry-700 rounded-3xl p-8 text-center max-w-xl mx-auto space-y-4"
          data-testid="curriculum-overview-error"
          v-else-if="fetchError || !catalog"
        >
          <p class="font-heading text-xl font-bold text-surface-900 dark:text-surface-50">
            Chưa thể tải danh mục chương trình lúc này
          </p>
          <p class="text-base leading-relaxed text-surface-700 dark:text-surface-200">
            Vui lòng kiểm tra kết nối mạng và thử tải lại trang.
          </p>
          <button
            class="min-h-11 min-w-11 px-6 py-3 rounded-2xl border-[3px] border-brand-700 bg-brand-600 text-surface-0 font-heading text-base font-bold cursor-pointer"
            type="button"
            @click="refresh()"
          >
            Thử tải lại
          </button>
        </div>

        <template v-else>
          <!-- Mục 1: Bộ lọc 4 nấc tuổi & Bài học chơi thử mẫu -->
          <section aria-labelledby="try-samples-heading" class="space-y-6">
            <div class="flex flex-wrap items-end justify-between gap-4">
              <div class="space-y-1">
                <h2
                  class="font-heading text-2xl sm:text-3xl font-bold text-surface-900 dark:text-surface-50"
                  id="try-samples-heading"
                >
                  Chơi thử bài học mẫu theo 4 nấc tuổi
                </h2>
                <p class="text-base text-surface-700 dark:text-surface-200">
                  Mỗi bài mẫu bậc miễn phí gồm 1 thẻ khám phá và 1 hoạt động
                  thực hành ngoài màn hình cùng bố mẹ.
                </p>
              </div>
            </div>

            <!-- Thanh chọn 4 nấc tuổi -->
            <fieldset
              aria-label="Lọc bài học mẫu theo nấc tuổi"
              class="border-0 p-0 m-0 flex flex-wrap gap-2.5"
            >
              <button
                class="min-h-11 min-w-11 px-4 py-2.5 rounded-2xl border-2 text-base font-bold transition-colors cursor-pointer"
                data-testid="curriculum-age-filter-all"
                type="button"
                :aria-pressed="selectedAgeStage === 'all'"
                :class="
                  selectedAgeStage === 'all'
                    ? 'bg-brand-600 border-brand-700 text-surface-0'
                    : 'bg-surface-0 dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-800 dark:text-surface-100'
                "
                @click="selectAgeStage('all')"
              >
                Tất cả 4 nấc tuổi
              </button>

              <button
                class="min-h-11 min-w-11 px-4 py-2.5 rounded-2xl border-2 text-base font-bold transition-colors cursor-pointer"
                type="button"
                v-for="stage in catalog.age_stages"
                :key="stage.key"
                :aria-pressed="selectedAgeStage === stage.key"
                :class="
                  selectedAgeStage === stage.key
                    ? 'bg-brand-600 border-brand-700 text-surface-0'
                    : 'bg-surface-0 dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-800 dark:text-surface-100'
                "
                :data-testid="`curriculum-age-filter-${stage.key}`"
                @click="selectAgeStage(stage.key)"
              >
                {{ stage.short_label_vi }} ({{ stage.age_range_label }})
              </button>
            </fieldset>

            <!-- Lưới bài học chơi thử FREE -->
            <div
              class="grid grid-cols-1 md:grid-cols-2 gap-5"
              data-testid="curriculum-free-units-grid"
            >
              <article
                class="bg-surface-0 dark:bg-surface-800 border-4 border-brand-200 dark:border-brand-700 rounded-3xl p-6 flex flex-col justify-between gap-5 shadow-sm"
                v-for="unit in filteredFreeUnits"
                :key="unit.key"
                :data-testid="`free-unit-card-${unit.key}`"
              >
                <div class="space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span
                      class="inline-flex items-center px-3 py-1 rounded-full bg-success-100 text-success-800 text-sm font-bold"
                    >
                      Chơi thử miễn phí
                    </span>
                    <span
                      class="text-sm font-bold text-brand-700 dark:text-brand-300"
                    >
                      {{ getStageShortLabel(unit.age_stage) }} ·
                      {{ unit.estimated_minutes }} phút
                    </span>
                  </div>

                  <h3
                    class="font-heading text-xl font-bold leading-snug text-surface-900 dark:text-surface-50"
                  >
                    {{ unit.title_vi }}
                  </h3>
                  <p
                    class="text-base leading-relaxed text-surface-700 dark:text-surface-200"
                  >
                    {{ unit.summary_vi }}
                  </p>
                </div>

                <div class="pt-2">
                  <NuxtLink
                    class="w-full min-h-12 min-w-12 px-5 py-3 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5"
                    :data-testid="`try-free-unit-${unit.key}`"
                    :to="`/curriculum/try/${unit.key}`"
                  >
                    <UIcon
                      aria-hidden="true"
                      class="w-5 h-5 shrink-0"
                      name="i-lucide-play"
                    />
                    <span>Chơi thử ngay</span>
                  </NuxtLink>
                </div>
              </article>
            </div>

            <!-- Danh sách bài học bị khoá theo gói (minh hoạ bậc truy cập) -->
            <div class="space-y-4 pt-2" v-if="filteredLockedUnits.length > 0">
              <h3
                class="font-heading text-xl font-bold text-surface-900 dark:text-surface-50"
              >
                Bài học mở rộng dành cho thành viên
              </h3>

              <div
                class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
                data-testid="curriculum-locked-units-grid"
              >
                <article
                  class="bg-surface-0 dark:bg-surface-800 border-3 border-surface-200 dark:border-surface-700 rounded-3xl p-5 flex flex-col justify-between gap-4"
                  v-for="unit in filteredLockedUnits"
                  :key="unit.key"
                  :data-testid="`locked-unit-card-${unit.key}`"
                >
                  <div class="space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                      <span
                        class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-retry-100 text-retry-900 text-sm font-bold"
                      >
                        <UIcon
                          aria-hidden="true"
                          class="w-4 h-4 shrink-0"
                          name="i-lucide-lock"
                        />
                        <span>{{ formatTierLabel(unit.access_tier) }}</span>
                      </span>
                      <span class="text-sm font-semibold text-surface-600 dark:text-surface-300">
                        {{ getStageShortLabel(unit.age_stage) }}
                      </span>
                    </div>
                    <h4
                      class="font-heading text-lg font-bold leading-snug text-surface-900 dark:text-surface-50"
                    >
                      {{ unit.title_vi }}
                    </h4>
                    <p
                      class="text-base leading-relaxed text-surface-700 dark:text-surface-200"
                    >
                      {{ unit.summary_vi }}
                    </p>
                  </div>

                  <div class="flex flex-col gap-2">
                    <button
                      class="w-full min-h-11 px-4 py-2.5 rounded-2xl border-2 border-brand-500 bg-brand-50 text-brand-800 font-heading text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                      type="button"
                      :data-testid="`preview-locked-unit-${unit.key}`"
                      @click="selectedLockedUnit = unit"
                    >
                      <UIcon
                        aria-hidden="true"
                        class="w-4 h-4 shrink-0"
                        name="i-lucide-lock-keyhole"
                      />
                      <span>Xem cách mở khóa</span>
                    </button>
                    <NuxtLink
                      class="w-full min-h-11 px-4 py-2 rounded-2xl border-2 border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-200 font-semibold text-sm inline-flex items-center justify-center"
                      :to="`/curriculum/try/${unit.key}`"
                    >
                      Mở trang chi tiết bài
                    </NuxtLink>
                  </div>
                </article>
              </div>

              <!-- Khung lời mời đăng ký / nâng cấp khi bấm bài khoá -->
              <div
                class="pt-4 space-y-3"
                data-testid="curriculum-inline-locked-prompt"
                v-if="selectedLockedUnit"
              >
                <div class="flex justify-end max-w-2xl mx-auto">
                  <button
                    aria-label="Đóng thông báo mở khóa"
                    class="min-h-11 min-w-11 px-4 py-2 rounded-xl border-2 border-surface-300 bg-surface-0 text-surface-700 font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                    data-testid="close-inline-locked-prompt"
                    type="button"
                    @click="selectedLockedUnit = null"
                  >
                    <UIcon
                      aria-hidden="true"
                      class="w-4 h-4 shrink-0"
                      name="i-lucide-x"
                    />
                    <span>Đóng</span>
                  </button>
                </div>
                <LockedUnitPrompt
                  :access-tier="selectedLockedUnit.access_tier"
                  :age-stage-label="
                    getStageShortLabel(selectedLockedUnit.age_stage)
                  "
                  :unit-summary="selectedLockedUnit.summary_vi"
                  :unit-title="selectedLockedUnit.title_vi"
                />
              </div>
            </div>
          </section>

          <!-- Mục 2: 8 Khung chương trình đề xuất -->
          <section
            aria-labelledby="programs-overview-heading"
            class="space-y-6"
            data-testid="curriculum-programs-section"
          >
            <div class="space-y-1">
              <h2
                class="font-heading text-2xl sm:text-3xl font-bold text-surface-900 dark:text-surface-50"
                id="programs-overview-heading"
              >
                8 Khung Chương trình Đề xuất (4 Cốt lõi · 4 Mở rộng)
              </h2>
              <p class="text-base text-surface-700 dark:text-surface-200">
                Chọn bất kỳ khung nào phù hợp với nhịp sống gia đình hoặc lớp
                học — độ tuổi chỉ là gợi ý, không khóa cứng.
              </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <article
                class="bg-surface-0 dark:bg-surface-800 border-3 border-surface-200 dark:border-surface-700 rounded-3xl p-5 flex flex-col justify-between gap-4"
                v-for="program in catalog.programs"
                :key="program.key"
                :data-testid="`program-blueprint-${program.key}`"
              >
                <div class="space-y-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span
                      class="px-3 py-1 rounded-full text-sm font-bold"
                      :class="
                        program.group === 'core'
                          ? 'bg-brand-100 text-brand-800'
                          : 'bg-retry-100 text-retry-900'
                      "
                    >
                      {{
                        program.group === "core"
                          ? "Khung cốt lõi"
                          : "Khung mở rộng"
                      }}
                    </span>
                    <span class="text-sm font-semibold text-surface-600 dark:text-surface-300">
                      {{ formatTierLabel(program.access_tier) }}
                    </span>
                  </div>
                  <h3
                    class="font-heading text-lg font-bold leading-snug text-surface-900 dark:text-surface-50"
                  >
                    {{ program.name_vi }}
                  </h3>
                  <p
                    class="text-base leading-relaxed text-surface-700 dark:text-surface-200"
                  >
                    {{ program.description_vi }}
                  </p>
                </div>

                <div
                  class="pt-3 border-t-2 border-surface-100 dark:border-surface-700 space-y-1 text-sm text-surface-600 dark:text-surface-300"
                >
                  <p>
                    <strong>Nhịp học:</strong> {{ program.cadence_summary_vi }}
                  </p>
                  <p>
                    <strong>Đối tượng:</strong> {{ program.audience_vi }}
                  </p>
                </div>
              </article>
            </div>
          </section>

          <!-- Mục 3: 30 Chủ đề chia 3 vòng -->
          <section
            aria-labelledby="themes-overview-heading"
            class="space-y-6"
            data-testid="curriculum-themes-section"
          >
            <div class="space-y-1">
              <h2
                class="font-heading text-2xl sm:text-3xl font-bold text-surface-900 dark:text-surface-50"
                id="themes-overview-heading"
              >
                30 Chủ đề Học–Chơi chia 3 Vòng Phát triển
              </h2>
              <p class="text-base text-surface-700 dark:text-surface-200">
                Bám sát 12 chủ đề cốt lõi GDMN Việt Nam (Vòng 1), mở rộng sang
                Khám phá STEAM (Vòng 2) và Tâm hồn Thế kỷ 21 (Vòng 3).
              </p>
            </div>

            <div class="space-y-6">
              <div
                class="bg-surface-0 dark:bg-surface-800 border-3 border-surface-200 dark:border-surface-700 rounded-3xl p-6 space-y-4"
                v-for="ringGroup in themeRings"
                :key="`ring-${ringGroup.ring}`"
                :data-testid="`theme-ring-${ringGroup.ring}`"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    class="font-heading text-xl font-bold text-brand-800 dark:text-brand-200"
                  >
                    {{ ringGroup.title }}
                  </h3>
                  <span
                    class="px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-900 text-brand-800 dark:text-brand-200 text-sm font-bold tabular-nums"
                  >
                    {{ ringGroup.themes.length }} chủ đề
                  </span>
                </div>

                <div
                  class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
                >
                  <div
                    class="rounded-2xl bg-surface-50 dark:bg-surface-900 border-2 border-surface-200 dark:border-surface-700 p-4 space-y-1.5"
                    v-for="theme in ringGroup.themes"
                    :key="theme.key"
                    :data-testid="`theme-item-${theme.key}`"
                  >
                    <p
                      class="font-heading text-base font-bold text-surface-900 dark:text-surface-50"
                    >
                      {{ theme.name_vi }}
                    </p>
                    <p
                      class="text-sm leading-relaxed text-surface-700 dark:text-surface-300"
                    >
                      {{ theme.focus_vi }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </template>
      </div>
    </main>

    <PublicFooter />
  </div>
</template>

<script lang="ts" setup >
  import type {
    AccessTier,
    ActivityKindMetadata,
    AgeStageDefinition,
    AgeStageKey,
    DispositionDefinition,
    DomainDefinition,
    HydratedLearningUnit,
    ProgramBlueprint,
    StrippedLearningUnit,
    ThemeDefinition,
    ThemeRing,
  } from "@mindkid/curriculum";
  import { computed, ref } from "vue";
  import { useFetch, useSeoMeta } from "#imports";
  import LockedUnitPrompt from "~/components/curriculum/locked-unit-prompt.vue";

  interface GuestCurriculumCatalogResponse {
    readonly programs: readonly ProgramBlueprint[];
    readonly themes: readonly ThemeDefinition[];
    readonly age_stages: readonly AgeStageDefinition[];
    readonly domains: readonly DomainDefinition[];
    readonly dispositions: readonly DispositionDefinition[];
    readonly activity_kinds: readonly ActivityKindMetadata[];
    readonly sample_free_units: readonly HydratedLearningUnit[];
    readonly locked_preview_units: readonly StrippedLearningUnit[];
    readonly applied_filter: {
      readonly age_stage: AgeStageKey | null;
    };
  }

  interface ThemeRingGroup {
    readonly ring: ThemeRing;
    readonly title: string;
    readonly themes: readonly ThemeDefinition[];
  }

  useSeoMeta({
    title: "Chương trình MindKid 2–6 tuổi · 8 Khung & 30 Chủ đề",
    description:
      "Khám phá 8 khung chương trình đề xuất, 30 chủ đề 3 vòng và chơi thử trực tiếp bài học mẫu cho 4 nấc tuổi 2–3, 3–4, 4–5 và 5–6.",
  });

  const {
    data: catalog,
    pending,
    error: fetchError,
    refresh,
  } = useFetch<GuestCurriculumCatalogResponse>("/api/guest/curriculum/catalog");

  const selectedAgeStage = ref<"all" | AgeStageKey>("all");
  const selectedLockedUnit = ref<StrippedLearningUnit | null>(null);

  const stageLabelMap = computed<Readonly<Record<string, string>>>(() => {
    const entries: Record<string, string> = {};
    for (const stage of catalog.value?.age_stages ?? []) {
      entries[stage.key] = `${stage.short_label_vi} (${stage.age_range_label})`;
    }
    return entries;
  });

  const filteredFreeUnits = computed<readonly HydratedLearningUnit[]>(() => {
    const units = catalog.value?.sample_free_units ?? [];
    if (selectedAgeStage.value === "all") {
      return units;
    }
    return units.filter((unit) => unit.age_stage === selectedAgeStage.value);
  });

  const filteredLockedUnits = computed<readonly StrippedLearningUnit[]>(() => {
    const units = catalog.value?.locked_preview_units ?? [];
    if (selectedAgeStage.value === "all") {
      return units;
    }
    return units.filter((unit) => unit.age_stage === selectedAgeStage.value);
  });

  const themeRings = computed<readonly ThemeRingGroup[]>(() => {
    const themes = catalog.value?.themes ?? [];
    return [
      {
        ring: 1,
        title: "Vòng 1 · 12 Chủ đề Cốt lõi GDMN Việt Nam",
        themes: themes.filter((theme) => theme.ring === 1),
      },
      {
        ring: 2,
        title: "Vòng 2 · 10 Chủ đề Khám phá & STEAM",
        themes: themes.filter((theme) => theme.ring === 2),
      },
      {
        ring: 3,
        title: "Vòng 3 · 8 Chủ đề Tâm hồn & Thế kỷ 21",
        themes: themes.filter((theme) => theme.ring === 3),
      },
    ];
  });

  function selectAgeStage(stage: "all" | AgeStageKey): void {
    selectedAgeStage.value = stage;
    selectedLockedUnit.value = null;
  }

  function getStageShortLabel(stageKey: AgeStageKey): string {
    return stageLabelMap.value[stageKey] ?? stageKey;
  }

  function formatTierLabel(tier: AccessTier): string {
    if (tier === "free") {
      return "Miễn phí";
    }
    if (tier === "login") {
      return "Đăng nhập miễn phí";
    }
    if (tier === "standard") {
      return "Gói Tiêu chuẩn";
    }
    return "Gói Chuyên sâu";
  }
</script>
