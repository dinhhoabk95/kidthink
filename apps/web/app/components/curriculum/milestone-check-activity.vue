<template>
  <section
    aria-label="Quan sát phát triển của bé"
    class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-5 sm:p-8 shadow-sm space-y-6"
    data-testid="milestone-check-activity"
  >
    <header class="space-y-1.5 border-b-2 border-surface-100 pb-4">
      <p class="text-sm font-bold text-brand-700">Dành cho người lớn quan sát</p>
      <h2
        class="font-heading text-2xl sm:text-3xl font-bold leading-snug text-surface-900"
      >
        {{ activity.title_vi }}
      </h2>
      <p
        class="text-base leading-relaxed text-surface-700"
        data-testid="milestone-domain-context"
      >
        {{ payload.domain_context_vi }}
      </p>
    </header>

    <div
      class="rounded-2xl bg-retry-50 border-2 border-retry-300 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
      data-testid="milestone-guest-invite"
      v-if="!canSave"
    >
      <p class="text-base leading-relaxed text-retry-900">
        Đăng nhập và chọn hồ sơ bé để lưu lại những quan sát này và xem lại sau.
        Bạn vẫn có thể xem qua các mô tả bên dưới.
      </p>
      <NuxtLink
        class="min-h-16 px-4 py-2 rounded-xl border-2 border-brand-600 bg-surface-0 text-brand-700 font-bold text-sm inline-flex items-center gap-1.5 shrink-0"
        data-testid="milestone-login-link"
        to="/login"
      >
        <span>Đăng nhập để lưu</span>
      </NuxtLink>
    </div>

    <p
      class="rounded-2xl border-2 border-retry-300 bg-retry-50 p-3 text-base text-retry-900"
      data-testid="milestone-history-error"
      role="status"
      v-if="historyError"
    >
      {{ historyError }}
    </p>

    <ul class="space-y-6">
      <li
        class="rounded-3xl border-[3px] border-surface-200 bg-surface-0 p-4 sm:p-5 space-y-4"
        v-for="item in payload.observations"
        :key="item.observation_key"
        :data-testid="`milestone-item-${item.observation_key}`"
      >
        <h3
          class="font-heading text-lg sm:text-xl font-bold leading-relaxed text-surface-900"
        >
          {{ item.behavior_vi }}
        </h3>

        <p
          class="text-sm font-semibold text-surface-700"
          v-if="lastText(item.observation_key)"
          :data-testid="`milestone-last-${item.observation_key}`"
        >
          {{ lastText(item.observation_key) }}
        </p>

        <fieldset class="grid gap-3 sm:grid-cols-3 min-w-0 border-0 p-0 m-0">
          <legend class="sr-only">Mức quan sát: {{ item.behavior_vi }}</legend>
          <button
            class="min-h-16 min-w-16 px-4 py-3 rounded-2xl border-[3px] text-left flex flex-col gap-1 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
            type="button"
            v-for="level in MILESTONE_LEVELS"
            :key="level"
            :aria-pressed="selectedLevel(item.observation_key) === level"
            :class="
              selectedLevel(item.observation_key) === level
                ? 'border-cta-700 bg-cta-50 text-surface-900'
                : 'border-surface-300 bg-surface-50 text-surface-800'
            "
            :data-testid="`milestone-level-${item.observation_key}-${level}`"
            :disabled="isSaving(item.observation_key)"
            @click="handleSelectLevel(item.observation_key, level)"
          >
            <span class="font-heading text-base font-bold">{{ LEVEL_LABELS[level] }}</span>
            <span class="text-sm leading-snug font-normal">{{
              describeLevel(item, level)
            }}</span>
          </button>
        </fieldset>

        <div aria-live="polite">
          <p
            class="text-base font-semibold text-success-900"
            v-if="savedKeys.includes(item.observation_key)"
            :data-testid="`milestone-saved-${item.observation_key}`"
          >
            Đã lưu: {{ LEVEL_LABELS[selectedLevel(item.observation_key) ?? "not_yet"] }}
          </p>
        </div>
        <p
          class="text-base font-semibold text-retry-900"
          role="alert"
          v-if="errors[item.observation_key]"
          :data-testid="`milestone-error-${item.observation_key}`"
        >
          {{ errors[item.observation_key] }}
        </p>
      </li>
    </ul>

    <!-- Không điểm số, không tổng hợp: "Tiếp tục" luôn bấm được -->
    <footer
      class="flex flex-wrap items-center justify-end gap-4 pt-4 border-t-2 border-surface-100"
    >
      <button
        class="w-full sm:w-auto min-h-16 min-w-16 px-8 py-4 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center justify-center gap-3 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="milestone-continue-btn"
        type="button"
        @click="handleContinue"
      >
        <span>Tiếp tục</span>
        <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-arrow-right" />
      </button>
    </footer>
  </section>
</template>

<script lang="ts" setup>
  import {
    MILESTONE_LEVELS,
    type MilestoneCheckActivity,
    type MilestoneLevel,
    type MilestoneObservationItem,
  } from "@mindkid/curriculum";
  import { normalizeApiError } from "@mindkid/errors/client";
  import { computed, onMounted, reactive, ref, watch } from "vue";
  import type {
    ListMilestoneObservationsResponse,
    MilestoneObservationDto,
    RecordMilestoneObservationResponse,
  } from "#shared/types/curriculum-v2";
  import { useApi } from "~/composables/use-api";
  import { playCurriculumSound } from "~/utils/curriculum-sound";

  const LEVEL_LABELS: Record<MilestoneLevel, string> = {
    not_yet: "Chưa thấy",
    with_prompt: "Cần gợi ý",
    confident: "Tự tin làm được",
  };

  const props = withDefaults(
    defineProps<{
      activity: MilestoneCheckActivity;
      childUuid?: string | null;
      isGuest?: boolean;
    }>(),
    { childUuid: null, isGuest: true }
  );

  const emit = defineEmits<{
    complete: [activityKey: string];
  }>();

  const api = useApi();

  const payload = computed(() => props.activity.payload);
  const canSave = computed<boolean>(
    () => !props.isGuest && Boolean(props.childUuid)
  );

  interface LastObservation {
    readonly level: MilestoneLevel;
    readonly observedAt: string;
  }

  const lastByKey = reactive<Record<string, LastObservation>>({});
  const chosenByKey = reactive<Record<string, MilestoneLevel>>({});
  const errors = reactive<Record<string, string>>({});
  const savingKeys = ref<string[]>([]);
  const savedKeys = ref<string[]>([]);
  const historyError = ref<string>("");
  let loadToken = 0;

  function resetState(): void {
    for (const key of Object.keys(lastByKey)) {
      delete lastByKey[key];
    }
    for (const key of Object.keys(chosenByKey)) {
      delete chosenByKey[key];
    }
    for (const key of Object.keys(errors)) {
      delete errors[key];
    }
    savingKeys.value = [];
    savedKeys.value = [];
    historyError.value = "";
  }

  function describeLevel(
    item: MilestoneObservationItem,
    level: MilestoneLevel
  ): string {
    if (level === "not_yet") {
      return item.levels.not_yet_vi;
    }
    if (level === "with_prompt") {
      return item.levels.with_prompt_vi;
    }
    return item.levels.confident_vi;
  }

  function selectedLevel(observationKey: string): MilestoneLevel | null {
    return chosenByKey[observationKey] ?? null;
  }

  function isSaving(observationKey: string): boolean {
    return savingKeys.value.includes(observationKey);
  }

  function formatDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    return date.toLocaleDateString("vi-VN");
  }

  function lastText(observationKey: string): string {
    const last = lastByKey[observationKey];
    if (!last) {
      return "";
    }
    const when = formatDate(last.observedAt);
    return when
      ? `Lần trước: ${LEVEL_LABELS[last.level]} · ${when}`
      : `Lần trước: ${LEVEL_LABELS[last.level]}`;
  }

  function applyHistory(rows: readonly MilestoneObservationDto[]): void {
    for (const row of rows) {
      if (
        row.activity_key === props.activity.key &&
        row.observation_key &&
        row.level &&
        // Bản ghi vừa lưu trong phiên này luôn mới hơn lịch sử tải muộn.
        !savedKeys.value.includes(row.observation_key)
      ) {
        lastByKey[row.observation_key] = {
          level: row.level,
          observedAt: row.observed_at,
        };
      }
    }
  }

  async function loadHistory(): Promise<void> {
    loadToken += 1;
    const token = loadToken;
    resetState();
    if (!(canSave.value && props.childUuid)) {
      return;
    }
    try {
      const response = await api<ListMilestoneObservationsResponse>(
        `/api/users/children/${encodeURIComponent(props.childUuid)}/milestone-observations`
      );
      if (token === loadToken) {
        applyHistory(response.observations);
      }
    } catch {
      if (token === loadToken) {
        historyError.value =
          "Chưa tải được lần quan sát trước. Bạn vẫn có thể ghi nhận lần này.";
      }
    }
  }

  async function handleSelectLevel(
    observationKey: string,
    level: MilestoneLevel
  ): Promise<void> {
    playCurriculumSound("tap");
    if (!(canSave.value && props.childUuid) || isSaving(observationKey)) {
      return;
    }
    const token = loadToken;
    savingKeys.value = [...savingKeys.value, observationKey];
    delete errors[observationKey];
    try {
      const response = await api<RecordMilestoneObservationResponse>(
        `/api/users/children/${encodeURIComponent(props.childUuid)}/milestone-observations`,
        {
          method: "POST",
          body: {
            activity_key: props.activity.key,
            observation_key: observationKey,
            level,
          },
        }
      );
      if (token !== loadToken) {
        return;
      }
      const savedLevel = response.observation.level ?? level;
      chosenByKey[observationKey] = savedLevel;
      // Giữ "Lần trước" khớp với "Đã lưu" vừa ghi nhận.
      lastByKey[observationKey] = {
        level: savedLevel,
        observedAt: response.observation.observed_at,
      };
      savedKeys.value = savedKeys.value.includes(observationKey)
        ? savedKeys.value
        : [...savedKeys.value, observationKey];
    } catch (err) {
      if (token === loadToken) {
        errors[observationKey] =
          normalizeApiError(err).message ||
          "Chưa lưu được quan sát. Bạn thử chạm lại nhé.";
      }
    } finally {
      if (token === loadToken) {
        savingKeys.value = savingKeys.value.filter(
          (key) => key !== observationKey
        );
      }
    }
  }

  function handleContinue(): void {
    emit("complete", props.activity.key);
  }

  onMounted(() => {
    void loadHistory();
  });

  watch(
    () => [props.activity.key, props.childUuid, props.isGuest] as const,
    () => {
      void loadHistory();
    }
  );
</script>
