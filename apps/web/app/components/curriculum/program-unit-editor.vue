<template>
  <section
    aria-label="Chỉnh sửa bài học và hoạt động"
    class="space-y-5 rounded-3xl border-2 border-surface-200 bg-surface-0 p-6 dark:border-surface-700 dark:bg-surface-800"
    data-testid="patch-editor-section"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2
          class="font-heading text-xl font-bold text-surface-900 dark:text-surface-50"
        >
          Chỉnh sửa bài học &amp; hoạt động
        </h2>
        <p class="text-sm text-surface-600 dark:text-surface-300">
          Sắp xếp thứ tự, ẩn/hiện bài, đổi hoạt động hoặc thêm ghi chú dành cho
          người lớn.
        </p>
      </div>

      <button
        class="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-brand-600 bg-brand-600 px-5 py-2.5 text-base font-bold text-surface-0 transition hover:bg-brand-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
        data-testid="save-patch-btn"
        type="button"
        :disabled="savingPatch || !canSave"
        @click="emit('save')"
      >
        <UIcon aria-hidden="true" class="h-4 w-4 shrink-0" name="i-lucide-save" />
        <span>{{ savingPatch ? "Đang lưu..." : "Lưu thay đổi" }}</span>
      </button>
    </div>

    <!-- Visible Units List -->
    <div class="space-y-4" data-testid="visible-units-list">
      <p
        class="text-base text-surface-600 dark:text-surface-300"
        v-if="orderedUnits.length === 0"
      >
        Chưa có bài học nào đang bật. Bạn có thể hiện lại bài đã ẩn hoặc thêm
        bài từ kho tĩnh bên dưới.
      </p>

      <article
        class="space-y-4 rounded-2xl border-2 border-surface-200 bg-surface-50 p-4 dark:border-surface-700 dark:bg-surface-900/40"
        v-for="(entry, index) in orderedUnits"
        :key="entry.unit.key"
        :data-testid="`unit-card-${entry.unit.key}`"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center rounded-full bg-surface-200 px-2.5 py-0.5 text-sm font-bold text-surface-800 tabular-nums dark:bg-surface-700 dark:text-surface-200"
              >
                #{{ index + 1 }}
              </span>
              <span
                class="inline-flex items-center rounded-full bg-success-100 px-2.5 py-0.5 text-sm font-bold text-success-800 dark:bg-success-900/40 dark:text-success-200"
                v-if="entry.is_added_by_patch"
              >
                Bài thêm từ kho
              </span>
            </div>
            <h3
              class="font-heading text-base font-bold text-surface-900 dark:text-surface-50"
            >
              {{ entry.unit.title_vi }}
            </h3>
            <p class="text-sm text-surface-600 dark:text-surface-300">
              {{ entry.unit.summary_vi }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              aria-label="Di chuyển bài lên"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border-2 border-surface-300 bg-surface-0 text-surface-700 transition hover:bg-surface-100 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
              type="button"
              :data-testid="`move-up-${entry.unit.key}`"
              :disabled="index === 0"
              @click="emit('move-unit', index, -1)"
            >
              <UIcon
                aria-hidden="true"
                class="h-5 w-5"
                name="i-lucide-arrow-up"
              />
            </button>
            <button
              aria-label="Di chuyển bài xuống"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border-2 border-surface-300 bg-surface-0 text-surface-700 transition hover:bg-surface-100 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
              type="button"
              :data-testid="`move-down-${entry.unit.key}`"
              :disabled="index === orderedUnits.length - 1"
              @click="emit('move-unit', index, 1)"
            >
              <UIcon
                aria-hidden="true"
                class="h-5 w-5"
                name="i-lucide-arrow-down"
              />
            </button>
            <button
              class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-surface-300 bg-surface-0 px-3 py-2 text-sm font-semibold text-surface-700 transition hover:bg-surface-100 cursor-pointer dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
              type="button"
              :data-testid="`hide-unit-${entry.unit.key}`"
              @click="emit('hide-unit', entry.unit.key)"
            >
              <UIcon
                aria-hidden="true"
                class="h-4 w-4"
                name="i-lucide-eye-off"
              />
              <span>Ẩn bài</span>
            </button>
            <button
              class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-danger-300 bg-danger-50 px-3 py-2 text-sm font-semibold text-danger-800 transition hover:bg-danger-100 cursor-pointer dark:border-danger-700 dark:bg-danger-950/40 dark:text-danger-200"
              type="button"
              v-if="entry.is_added_by_patch"
              :data-testid="`remove-added-unit-${entry.unit.key}`"
              @click="emit('remove-added-unit', entry.unit.key)"
            >
              <UIcon aria-hidden="true" class="h-4 w-4" name="i-lucide-x" />
              <span>Xóa bài thêm</span>
            </button>
          </div>
        </div>

        <!-- Activities Swap -->
        <div class="space-y-2">
          <p
            class="text-sm font-semibold text-surface-700 dark:text-surface-200"
          >
            Hoạt động trong bài
          </p>
          <div
            class="flex flex-col gap-2 rounded-xl bg-surface-0 p-3 sm:flex-row sm:items-center sm:justify-between dark:bg-surface-800"
            v-for="actEntry in entry.activities"
            :key="actEntry.original_activity_key"
          >
            <div class="min-w-0 space-y-0.5">
              <p
                class="text-sm font-bold text-surface-900 dark:text-surface-50"
              >
                {{ actEntry.activity.title_vi }}
              </p>
              <p
                class="text-sm text-brand-700 dark:text-brand-300"
                v-if="actEntry.is_swapped"
              >
                Đã đổi từ:
                {{ resolveActivityTitle(actEntry.original_activity_key) }}
              </p>
            </div>

            <div class="sm:w-72 shrink-0">
              <label
                class="sr-only"
                :for="`swap-${entry.unit.key}-${actEntry.original_activity_key}`"
              >
                Đổi hoạt động {{ actEntry.activity.title_vi }}
              </label>
              <select
                class="min-h-11 w-full rounded-xl border-2 border-surface-300 bg-surface-0 px-3 py-2 text-sm text-surface-900 focus:border-brand-500 focus:outline-none dark:border-surface-600 dark:bg-surface-900 dark:text-surface-50"
                :data-testid="`swap-activity-${entry.unit.key}-${actEntry.original_activity_key}`"
                :id="`swap-${entry.unit.key}-${actEntry.original_activity_key}`"
                :value="
                  draftPatch.swapped_activities[entry.unit.key]?.[
                    actEntry.original_activity_key
                  ] ?? ''
                "
                @change="
                  onSwapSelectChange(
                    entry.unit.key,
                    actEntry.original_activity_key,
                    $event
                  )
                "
              >
                <option value="">
                  Mặc định:
                  {{ resolveActivityTitle(actEntry.original_activity_key) }}
                </option>
                <option
                  v-for="catAct in availableSwapActivities(
                    actEntry.original_activity_key
                  )"
                  :key="catAct.key"
                  :disabled="catAct.locked"
                  :value="catAct.key"
                >
                  {{
                    catAct.locked
                      ? `${catAct.title_vi} (Khóa: ${TIER_LABELS[catAct.access_tier]})`
                      : catAct.title_vi
                  }}
                </option>
              </select>
            </div>
          </div>
        </div>

        <!-- Adult Note -->
        <div class="space-y-1.5">
          <label
            class="block text-sm font-semibold text-surface-700 dark:text-surface-200"
            :for="`adult-note-${entry.unit.key}`"
          >
            Ghi chú cho người lớn (tối đa 500 ký tự)
          </label>
          <textarea
            class="min-h-11 w-full rounded-2xl border-2 border-surface-300 bg-surface-0 px-3.5 py-2.5 text-base text-surface-900 focus:border-brand-500 focus:outline-none dark:border-surface-600 dark:bg-surface-900 dark:text-surface-50"
            maxlength="500"
            placeholder="Ví dụ: Gợi ý bé quan sát thêm ngoài sân trước khi chơi."
            rows="2"
            :data-testid="`adult-note-${entry.unit.key}`"
            :id="`adult-note-${entry.unit.key}`"
            :value="draftPatch.adult_notes[entry.unit.key] ?? ''"
            @input="onAdultNoteTextInput(entry.unit.key, $event)"
          />
        </div>
      </article>
    </div>

    <!-- Hidden Units -->
    <div
      class="space-y-3 border-t border-surface-200 pt-4 dark:border-surface-700"
      data-testid="hidden-units-section"
      v-if="hiddenUnitKeys.length > 0"
    >
      <h3
        class="font-heading text-base font-bold text-surface-900 dark:text-surface-50"
      >
        Bài học đang ẩn ({{ hiddenUnitKeys.length }})
      </h3>
      <div class="flex flex-wrap gap-2">
        <div
          class="inline-flex items-center gap-2 rounded-2xl border border-surface-300 bg-surface-50 px-3.5 py-2 dark:border-surface-600 dark:bg-surface-900/50"
          v-for="hiddenKey in hiddenUnitKeys"
          :key="hiddenKey"
        >
          <span
            class="text-sm font-semibold text-surface-700 dark:text-surface-200"
          >
            {{ resolveUnitTitle(hiddenKey) }}
          </span>
          <button
            class="inline-flex min-h-11 items-center rounded-xl bg-brand-100 px-3 py-1.5 text-sm font-bold text-brand-800 transition hover:bg-brand-200 cursor-pointer dark:bg-brand-900/50 dark:text-brand-200"
            type="button"
            :data-testid="`unhide-unit-${hiddenKey}`"
            @click="emit('unhide-unit', hiddenKey)"
          >
            Hiện lại
          </button>
        </div>
      </div>
    </div>

    <!-- Add Unit from Static Catalog -->
    <div
      class="space-y-3 border-t border-surface-200 pt-4 dark:border-surface-700"
      data-testid="add-unit-section"
    >
      <label
        class="block font-heading text-base font-bold text-surface-900 dark:text-surface-50"
        for="add-unit-select"
      >
        Thêm bài từ kho tĩnh
      </label>
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <select
          class="min-h-11 flex-1 rounded-2xl border-2 border-surface-300 bg-surface-0 px-3.5 py-2 text-base text-surface-900 focus:border-brand-500 focus:outline-none dark:border-surface-600 dark:bg-surface-900 dark:text-surface-50"
          data-testid="add-unit-select"
          id="add-unit-select"
          :value="selectedAddUnitKey"
          @change="onAddUnitSelectChange"
        >
          <option value="">-- Chọn bài học để thêm --</option>
          <option
            v-for="catUnit in availableCatalogUnitsToAdd"
            :key="catUnit.key"
            :disabled="catUnit.locked"
            :value="catUnit.key"
          >
            {{
              catUnit.locked
                ? `${catUnit.title_vi} (Khóa: ${TIER_LABELS[catUnit.access_tier]})`
                : catUnit.title_vi
            }}
          </option>
        </select>

        <button
          class="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-brand-600 bg-surface-0 px-5 py-2 text-sm font-bold text-brand-700 transition hover:bg-brand-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 dark:border-brand-400 dark:bg-surface-900 dark:text-brand-300"
          data-testid="add-unit-btn"
          type="button"
          :disabled="!selectedAddUnitKey"
          @click="emit('add-unit')"
        >
          <UIcon
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            name="i-lucide-plus"
          />
          <span>Thêm bài</span>
        </button>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
  import type {
    AccessTier,
    ProgramPatch,
    ResolvedPlanUnit,
  } from "@mindkid/curriculum";
  import { computed } from "vue";
  import type {
    CustomizerCatalogActivityDto,
    CustomizerCatalogUnitDto,
  } from "#shared/types/curriculum-v2";

  const TIER_LABELS: Record<AccessTier, string> = {
    free: "Miễn phí",
    login: "Đăng nhập",
    standard: "Standard",
    premium: "Premium",
  };

  const props = defineProps<{
    orderedUnits: readonly ResolvedPlanUnit[];
    hiddenUnitKeys: readonly string[];
    draftPatch: ProgramPatch;
    catalogUnits: readonly CustomizerCatalogUnitDto[];
    catalogActivities: readonly CustomizerCatalogActivityDto[];
    availableCatalogUnitsToAdd: readonly CustomizerCatalogUnitDto[];
    selectedAddUnitKey: string;
    savingPatch: boolean;
    canSave: boolean;
  }>();

  const emit = defineEmits<{
    save: [];
    "move-unit": [index: number, delta: -1 | 1];
    "hide-unit": [unitKey: string];
    "unhide-unit": [unitKey: string];
    "remove-added-unit": [unitKey: string];
    "swap-activity": [
      unitKey: string,
      originalActivityKey: string,
      replacementKey: string,
    ];
    "update-adult-note": [unitKey: string, note: string];
    "update:selectedAddUnitKey": [unitKey: string];
    "add-unit": [];
  }>();

  const unitTitleMap = computed<ReadonlyMap<string, string>>(() => {
    const map = new Map<string, string>();
    for (const unit of props.catalogUnits) {
      map.set(unit.key, unit.title_vi);
    }
    return map;
  });

  const activityTitleMap = computed<ReadonlyMap<string, string>>(() => {
    const map = new Map<string, string>();
    for (const act of props.catalogActivities) {
      map.set(act.key, act.title_vi);
    }
    return map;
  });

  function resolveUnitTitle(unitKey: string): string {
    return unitTitleMap.value.get(unitKey) ?? unitKey;
  }

  function resolveActivityTitle(activityKey: string): string {
    return activityTitleMap.value.get(activityKey) ?? activityKey;
  }

  function availableSwapActivities(
    originalKey: string
  ): readonly CustomizerCatalogActivityDto[] {
    return props.catalogActivities.filter((act) => act.key !== originalKey);
  }

  function onSwapSelectChange(
    unitKey: string,
    originalActivityKey: string,
    event: Event
  ): void {
    if (event.target instanceof HTMLSelectElement) {
      emit(
        "swap-activity",
        unitKey,
        originalActivityKey,
        event.target.value
      );
    }
  }

  function onAdultNoteTextInput(unitKey: string, event: Event): void {
    if (event.target instanceof HTMLTextAreaElement) {
      emit("update-adult-note", unitKey, event.target.value);
    }
  }

  function onAddUnitSelectChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      emit("update:selectedAddUnitKey", event.target.value);
    }
  }
</script>
