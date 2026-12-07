<template>
  <section
    aria-label="Khung chương trình học tập của bé"
    class="space-y-6 rounded-3xl border-2 border-surface-200 bg-surface-0 p-6 dark:border-surface-700 dark:bg-surface-800"
    data-testid="child-program-plan-panel"
    v-if="loading || loadError || overview"
  >
    <div
      class="py-6 text-center text-surface-600 dark:text-surface-300"
      data-testid="plan-loading"
      v-if="loading"
    >
      <UIcon
        aria-hidden="true"
        class="mx-auto mb-2 h-6 w-6 animate-spin text-brand-600 dark:text-brand-400"
        name="i-lucide-loader-2"
      />
      <p class="text-sm font-semibold">Đang tải khung chương trình của bé...</p>
    </div>

    <div
      class="space-y-3 rounded-2xl border-2 border-retry-300 bg-retry-50 p-4 text-center dark:border-retry-700 dark:bg-retry-950/30"
      data-testid="plan-load-error"
      v-else-if="loadError"
    >
      <p class="text-sm font-semibold text-retry-900 dark:text-retry-200">
        {{ loadError }}
      </p>
      <button
        class="inline-flex min-h-11 items-center justify-center rounded-2xl border-2 border-brand-600 bg-brand-600 px-4 py-2 text-sm font-bold text-surface-0 cursor-pointer"
        type="button"
        @click="loadOverview()"
      >
        Thử tải lại
      </button>
    </div>

    <template v-else-if="overview">
      <!-- Khung chương trình đang gán & Nút vào Hôm nay của bé -->
      <div
        class="flex flex-col justify-between gap-4 border-b border-surface-200 pb-5 sm:flex-row sm:items-center dark:border-surface-700"
      >
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <p class="text-sm font-bold text-brand-700 dark:text-brand-300">
              Lộ trình học–chơi hiện tại
            </p>
            <span
              class="inline-flex items-center rounded-full bg-brand-100 px-3 py-0.5 text-sm font-bold text-brand-800 dark:bg-brand-900/50 dark:text-brand-200"
              data-testid="plan-user-program-badge"
              v-if="overview.assigned_plan?.source_type === 'user_program'"
            >
              Lộ trình tùy chỉnh
            </span>
          </div>
          <h2
            class="font-heading text-xl font-bold text-surface-900 dark:text-surface-50"
            data-testid="plan-current-name"
          >
            {{
              overview.assigned_plan
                ? overview.assigned_plan.program_name_vi
                : "Chưa chọn khung chương trình"
            }}
          </h2>
          <p
            class="text-sm text-surface-600 dark:text-surface-300"
            v-if="overview.assigned_plan"
          >
            {{ overview.assigned_plan.cadence_summary_vi }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <NuxtLink
            class="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-brand-600 bg-surface-0 px-4 py-2.5 text-sm font-bold text-brand-700 transition hover:bg-brand-50 dark:border-brand-400 dark:bg-surface-800 dark:text-brand-300"
            data-testid="plan-customize-link"
            to="/me/programs"
          >
            <UIcon class="h-4 w-4 shrink-0" name="i-lucide-sliders-horizontal" />
            <span>Tùy chỉnh / Fork lộ trình</span>
          </NuxtLink>

          <NuxtLink
            class="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-cta px-5 py-2.5 text-sm font-bold text-surface-0 shadow-xs transition hover:bg-cta-hover shrink-0"
            data-testid="plan-go-today-link"
            to="/play/today"
            v-if="childStatus === 'active'"
          >
            <UIcon class="h-4 w-4 shrink-0" name="i-lucide-sun" />
            <span>Vào Hôm nay của bé</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Ghi chú gợi ý độ tuổi (không chặn) -->
      <div
        class="rounded-2xl border-2 border-brand-200 bg-brand-50 p-4 text-sm font-semibold text-brand-900 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-200"
        data-testid="plan-age-note"
        v-if="ageNote"
      >
        {{ ageNote }}
      </div>

      <div
        class="rounded-2xl border-2 border-retry-300 bg-retry-50 p-4 text-sm font-semibold text-retry-900 dark:border-retry-800 dark:bg-retry-950/40 dark:text-retry-200"
        data-testid="plan-assign-error"
        role="alert"
        v-if="assignError"
      >
        {{ assignError }}
      </div>

      <!-- Bộ chọn 8 Khung Chương trình -->
      <div class="space-y-5">
        <div
          class="space-y-3"
          v-for="group in programGroups"
          :key="group.id"
        >
          <h3
            class="font-heading text-base font-bold text-surface-900 dark:text-surface-100"
          >
            {{ group.title }}
          </h3>

          <div class="grid gap-3 sm:grid-cols-2">
            <article
              class="flex flex-col justify-between gap-3 rounded-2xl border-2 p-4 transition-colors"
              v-for="program in group.items"
              :key="program.key"
              :class="
                isAssignedProgram(program.key)
                  ? 'border-brand-500 bg-brand-50/70 dark:border-brand-500 dark:bg-brand-950/30'
                  : 'border-surface-200 bg-surface-50 dark:border-surface-700 dark:bg-surface-900/40'
              "
            >
              <div class="space-y-1.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span
                    class="inline-flex items-center rounded-full bg-surface-200 px-2.5 py-0.5 text-xs font-bold text-surface-800 dark:bg-surface-700 dark:text-surface-200"
                  >
                    {{ formatAgeStages(program.recommended_age_stages) }}
                  </span>
                  <span
                    class="inline-flex items-center rounded-full bg-success-100 px-2.5 py-0.5 text-xs font-bold text-success-800 dark:bg-success-900/40 dark:text-success-200"
                    v-if="isAssignedProgram(program.key)"
                  >
                    Đang áp dụng
                  </span>
                </div>
                <h4
                  class="font-heading text-sm font-bold text-surface-900 dark:text-surface-50"
                >
                  {{ program.name_vi }}
                </h4>
                <p
                  class="text-xs leading-relaxed text-surface-600 dark:text-surface-300"
                >
                  {{ program.description_vi }}
                </p>
              </div>

              <button
                class="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border-2 px-4 py-2 text-sm font-bold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                :class="
                  isAssignedProgram(program.key)
                    ? 'border-brand-300 bg-surface-0 text-brand-700 dark:border-brand-700 dark:bg-surface-800 dark:text-brand-300'
                    : 'border-brand-600 bg-brand-600 text-surface-0 hover:bg-brand-700'
                "
                :data-testid="`assign-program-btn-${program.key}`"
                :disabled="
                  childStatus !== 'active' ||
                  assigningKey !== null ||
                  isAssignedProgram(program.key)
                "
                @click="handleAssignProgram(program.key)"
              >
                {{ resolveAssignButtonLabel(program.key) }}
              </button>
            </article>
          </div>
        </div>
      </div>

      <!-- Tiến độ không điểm số theo từng bài & hoạt động -->
      <div
        class="space-y-4 border-t border-surface-200 pt-5 dark:border-surface-700"
        data-testid="plan-progress-section"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3
            class="font-heading text-base font-bold text-surface-900 dark:text-surface-100"
          >
            Tiến độ khám phá (không điểm số)
          </h3>
          <span
            class="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800 tabular-nums dark:bg-brand-950/40 dark:text-brand-200"
          >
            {{ overview.progress_summary.completed_units_count }}/{{
              overview.progress_summary.total_units_count
            }}
            bài ·
            {{ overview.progress_summary.completed_activities_count }}/{{
              overview.progress_summary.total_activities_count
            }}
            hoạt động
          </span>
        </div>

        <p
          class="text-sm text-surface-600 dark:text-surface-400"
          v-if="overview.units.length === 0"
        >
          Chọn một khung chương trình ở trên để xem danh sách bài học và tiến độ
          của bé.
        </p>

        <div class="space-y-3" v-else>
          <article
            class="space-y-3 rounded-2xl border border-surface-200 bg-surface-50 p-4 dark:border-surface-700 dark:bg-surface-900/40"
            v-for="unit in overview.units"
            :key="unit.unit_key"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="space-y-0.5">
                <h4
                  class="font-heading text-sm font-bold text-surface-900 dark:text-surface-50"
                >
                  {{ unit.title_vi }}
                </h4>
                <p class="text-xs text-surface-600 dark:text-surface-400">
                  {{ unit.completed_activity_count }}/{{
                    unit.total_activity_count
                  }}
                  hoạt động · Khoảng {{ unit.estimated_minutes }} phút
                </p>
              </div>
              <span
                class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold"
                :class="statusBadgeClass(unit.status)"
              >
                {{ STATUS_LABELS[unit.status] }}
              </span>
            </div>

            <p
              class="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-900 dark:bg-brand-950/40 dark:text-brand-200"
              data-testid="plan-unit-adult-note"
              v-if="unit.adult_note"
            >
              Ghi chú cho người lớn: {{ unit.adult_note }}
            </p>

            <ul class="space-y-1.5">
              <li
                class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-0 px-3 py-2 text-xs dark:bg-surface-800"
                v-for="act in unit.activities"
                :key="act.activity_key"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <span
                    class="inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 font-bold text-brand-700 dark:bg-brand-950/50 dark:text-brand-300"
                  >
                    {{ PHASE_LABELS[act.phase] }}
                  </span>
                  <span
                    class="font-semibold text-surface-800 dark:text-surface-100 truncate"
                  >
                    {{ act.title_vi }}
                  </span>
                </div>
                <span
                  class="font-semibold text-surface-600 dark:text-surface-300 shrink-0"
                >
                  {{ STATUS_LABELS[act.status] }}
                </span>
              </li>
            </ul>
          </article>
        </div>
      </div>
    </template>
  </section>
</template>

<script lang="ts" setup>
  import type {
    ActivityProgressStatus,
    AgeStageKey,
    ProgramBlueprint,
    ProgramKey,
    UnitPhase,
  } from "@mindkid/curriculum";
  import { normalizeApiError } from "@mindkid/errors/client";
  import { computed, onMounted, ref, watch } from "vue";
  import type {
    AssignChildProgramPlanResponse,
    ChildProgramPlanOverviewResponse,
  } from "#shared/types/curriculum-v2";
  import { useApi } from "~/composables/use-api";

  const AGE_STAGE_SHORT_LABELS: Record<AgeStageKey, string> = {
    "toddler-2-3": "2–3 tuổi",
    "mam-3-4": "3–4 tuổi",
    "choi-4-5": "4–5 tuổi",
    "pre-k-5-6": "5–6 tuổi",
  };

  const PHASE_LABELS: Record<UnitPhase, string> = {
    discover: "Biết",
    "play-create": "Nghĩ & Tạo",
    "apply-reflect": "Sống",
  };

  const STATUS_LABELS: Record<ActivityProgressStatus, string> = {
    not_started: "Chưa bắt đầu",
    in_progress: "Đang khám phá",
    completed: "Đã khám phá",
  };

  const props = defineProps<{
    childUuid: string;
    childStatus: "active" | "archived" | "pending_deletion";
  }>();

  const api = useApi();

  const loading = ref<boolean>(true);
  const loadError = ref<string>("");
  const assignError = ref<string>("");
  const ageNote = ref<string | null>(null);
  const assigningKey = ref<ProgramKey | null>(null);
  const overview = ref<ChildProgramPlanOverviewResponse | null>(null);

  interface ProgramGroupSection {
    readonly id: "core" | "extended";
    readonly title: string;
    readonly items: readonly ProgramBlueprint[];
  }

  const programGroups = computed<readonly ProgramGroupSection[]>(() => {
    if (!overview.value) {
      return [];
    }
    const core = overview.value.available_programs.filter(
      (item) => item.group === "core"
    );
    const extended = overview.value.available_programs.filter(
      (item) => item.group === "extended"
    );
    return [
      { id: "core", title: "4 Khung Cốt lõi theo tuổi", items: core },
      { id: "extended", title: "4 Khung Định hướng mở rộng", items: extended },
    ];
  });

  function isAssignedProgram(programKey: ProgramKey): boolean {
    return (
      overview.value?.assigned_plan?.source_type === "static" &&
      overview.value?.assigned_plan?.program_key === programKey
    );
  }

  function resolveAssignButtonLabel(programKey: ProgramKey): string {
    if (assigningKey.value === programKey) {
      return "Đang áp dụng...";
    }
    if (isAssignedProgram(programKey)) {
      return "Đang chọn khung này";
    }
    return "Chọn khung này cho bé";
  }

  function formatAgeStages(stages: readonly AgeStageKey[]): string {
    return stages.map((stage) => AGE_STAGE_SHORT_LABELS[stage]).join(" · ");
  }

  function statusBadgeClass(status: ActivityProgressStatus): string {
    if (status === "completed") {
      return "bg-success-100 text-success-800 dark:bg-success-900/40 dark:text-success-200";
    }
    if (status === "in_progress") {
      return "bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200";
    }
    return "bg-surface-200 text-surface-700 dark:bg-surface-700 dark:text-surface-200";
  }

  async function loadOverview(
    options: { silent?: boolean } = {}
  ): Promise<void> {
    if (!props.childUuid) {
      loading.value = false;
      return;
    }
    if (!options.silent) {
      loading.value = true;
    }
    loadError.value = "";
    try {
      const res = await api<ChildProgramPlanOverviewResponse>(
        `/api/users/children/${encodeURIComponent(props.childUuid)}/program-plan`
      );
      // Bảo vệ khi môi trường test trả về `{}` mặc định
      if (!(res && Array.isArray(res.available_programs))) {
        overview.value = null;
        return;
      }
      overview.value = res;
    } catch (err) {
      loadError.value =
        normalizeApiError(err).message ||
        "Không tải được khung chương trình của bé.";
    } finally {
      loading.value = false;
    }
  }

  async function handleAssignProgram(programKey: ProgramKey): Promise<void> {
    if (props.childStatus !== "active") {
      return;
    }
    assignError.value = "";
    assigningKey.value = programKey;
    try {
      const res = await api<AssignChildProgramPlanResponse>(
        `/api/users/children/${encodeURIComponent(props.childUuid)}/program-plan`,
        {
          method: "PUT",
          body: {
            source_type: "static",
            program_key: programKey,
          },
        }
      );
      ageNote.value = res?.age_note_vi ?? null;
      await loadOverview({ silent: true });
    } catch (err) {
      assignError.value =
        normalizeApiError(err).message ||
        "Chưa thể lưu khung chương trình cho bé.";
    } finally {
      assigningKey.value = null;
    }
  }

  watch(
    () => props.childUuid,
    () => {
      ageNote.value = null;
      loadOverview();
    }
  );

  onMounted(() => {
    loadOverview();
  });
</script>
