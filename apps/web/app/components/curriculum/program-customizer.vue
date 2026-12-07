<template>
  <div class="space-y-6" data-testid="program-customizer">
    <!-- Loading -->
    <div
      class="rounded-3xl border-2 border-surface-200 bg-surface-0 p-8 text-center text-surface-600 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-300"
      data-testid="customizer-loading"
      v-if="loading"
    >
      <UIcon
        aria-hidden="true"
        class="mx-auto mb-2 h-6 w-6 animate-spin text-brand-600 dark:text-brand-400"
        name="i-lucide-loader-2"
      />
      <p class="text-base font-semibold">
        Đang tải danh sách lộ trình tùy chỉnh...
      </p>
    </div>

    <!-- Load Error -->
    <div
      class="space-y-3 rounded-3xl border-2 border-danger-300 bg-danger-50 p-6 text-center dark:border-danger-700 dark:bg-danger-950/30"
      data-testid="customizer-load-error"
      role="alert"
      v-else-if="loadError"
    >
      <p class="text-base font-semibold text-danger-900 dark:text-danger-200">
        {{ loadError }}
      </p>
      <button
        class="inline-flex min-h-11 items-center justify-center rounded-2xl border-2 border-brand-600 bg-brand-600 px-5 py-2 text-sm font-bold text-surface-0 cursor-pointer"
        type="button"
        @click="loadData()"
      >
        Thử tải lại
      </button>
    </div>

    <template v-else-if="data">
      <!-- Action Error Banner -->
      <div
        class="rounded-2xl border-2 border-danger-300 bg-danger-50 p-4 text-sm font-semibold text-danger-900 dark:border-danger-700 dark:bg-danger-950/40 dark:text-danger-200"
        data-testid="customizer-action-error"
        role="alert"
        v-if="actionError"
      >
        {{ actionError }}
      </div>

      <!-- Action Success Banner -->
      <div
        class="rounded-2xl border-2 border-success-400 bg-success-50 p-4 text-sm font-semibold text-success-900 dark:border-success-700 dark:bg-success-950/40 dark:text-success-200"
        data-testid="customizer-action-success"
        role="status"
        v-if="actionSuccess"
      >
        {{ actionSuccess }}
      </div>

      <ProgramForkPanel
        v-model:draft-title="draftTitle"
        v-model:fork-base-key="forkBaseKey"
        v-model:fork-title="forkTitle"
        :base-programs="data.base_programs"
        :creating-fork="creatingFork"
        :deleting-program="deletingProgram"
        :has-selected-program="Boolean(selectedProgram)"
        :programs="data.programs"
        :quota="data.quota"
        :selected-program-uuid="selectedProgramUuid"
        @delete="handleDeleteProgram"
        @fork="handleForkProgram"
        @select-program="selectProgram"
      />

      <template v-if="selectedProgram && resolvedPlan">
        <ProgramBalanceSummary :balance="liveBalance" />

        <ProgramUnitEditor
          v-model:selected-add-unit-key="selectedAddUnitKey"
          :available-catalog-units-to-add="availableCatalogUnitsToAdd"
          :can-save="draftTitle.trim().length > 0"
          :catalog-activities="data.catalog_activities"
          :catalog-units="data.catalog_units"
          :draft-patch="draftPatch"
          :hidden-unit-keys="resolvedPlan.hidden_unit_keys"
          :ordered-units="resolvedPlan.ordered_units"
          :saving-patch="savingPatch"
          @add-unit="addUnitFromCatalog"
          @hide-unit="hideUnit"
          @move-unit="moveUnit"
          @remove-added-unit="removeAddedUnit"
          @save="handleSavePatch"
          @swap-activity="swapActivity"
          @unhide-unit="unhideUnit"
          @update-adult-note="updateAdultNote"
        />

        <ProgramChildAssigner
          :active-children="activeChildren"
          :assign-age-notes="assignAgeNotes"
          :assign-success-message="assignSuccessMessage"
          :assigning-children="assigningChildren"
          :selected-child-uuids="selectedChildUuids"
          @assign="handleAssignChildren"
          @toggle-child="toggleChildSelection"
        />
      </template>
    </template>
  </div>
</template>

<script lang="ts" setup>
  import {
    type BalanceMetrics,
    type ProgramBlueprint,
    type ProgramKey,
    type ProgramPatch,
    type ResolvedChildPlan,
    resolveChildPlan,
  } from "@mindkid/curriculum";
  import { normalizeApiError } from "@mindkid/errors/client";
  import { computed, onMounted, ref } from "vue";
  import type {
    AssignChildProgramPlanResponse,
    ChildSummaryDto,
    CreateUserProgramResponse,
    CustomizerCatalogUnitDto,
    DeleteUserProgramResponse,
    UpdateUserProgramResponse,
    UserCurriculumProgramsResponse,
    UserProgramSummaryDto,
  } from "#shared/types/curriculum-v2";
  import ProgramBalanceSummary from "~/components/curriculum/program-balance-summary.vue";
  import ProgramChildAssigner from "~/components/curriculum/program-child-assigner.vue";
  import ProgramForkPanel from "~/components/curriculum/program-fork-panel.vue";
  import ProgramUnitEditor from "~/components/curriculum/program-unit-editor.vue";
  import { useApi } from "~/composables/use-api";

  function createEmptyPatch(): ProgramPatch {
    return {
      hidden_unit_keys: [],
      reordered_unit_keys: [],
      swapped_activities: {},
      added_unit_keys: [],
      adult_notes: {},
    };
  }

  function clonePatch(patch: ProgramPatch): ProgramPatch {
    const clonedSwaps: Record<string, Record<string, string>> = {};
    for (const [unitKey, swapMap] of Object.entries(patch.swapped_activities)) {
      clonedSwaps[unitKey] = { ...swapMap };
    }
    return {
      hidden_unit_keys: [...patch.hidden_unit_keys],
      reordered_unit_keys: [...patch.reordered_unit_keys],
      swapped_activities: clonedSwaps,
      added_unit_keys: [...patch.added_unit_keys],
      adult_notes: { ...patch.adult_notes },
      ...(patch.weekly_target === undefined
        ? {}
        : { weekly_target: patch.weekly_target }),
    };
  }

  const api = useApi();

  const loading = ref<boolean>(true);
  const loadError = ref<string>("");
  const actionError = ref<string>("");
  const actionSuccess = ref<string>("");

  const data = ref<UserCurriculumProgramsResponse | null>(null);
  const forkBaseKey = ref<ProgramKey | "">("");
  const forkTitle = ref<string>("");
  const creatingFork = ref<boolean>(false);

  const selectedProgramUuid = ref<string>("");
  const draftTitle = ref<string>("");
  const draftPatch = ref<ProgramPatch>(createEmptyPatch());
  const selectedAddUnitKey = ref<string>("");
  const savingPatch = ref<boolean>(false);
  const deletingProgram = ref<boolean>(false);

  const selectedChildUuids = ref<string[]>([]);
  const assigningChildren = ref<boolean>(false);
  const assignSuccessMessage = ref<string>("");
  const assignAgeNotes = ref<string[]>([]);

  const selectedProgram = computed<UserProgramSummaryDto | null>(() => {
    if (!(data.value && selectedProgramUuid.value)) {
      return null;
    }
    return (
      data.value.programs.find(
        (prog) => prog.uuid === selectedProgramUuid.value
      ) ?? null
    );
  });

  const selectedBlueprint = computed<ProgramBlueprint | null>(() => {
    if (!(data.value && selectedProgram.value)) {
      return null;
    }
    return (
      data.value.base_programs.find(
        (bp) => bp.key === selectedProgram.value?.base_program_key
      ) ?? null
    );
  });

  const resolvedPlan = computed<ResolvedChildPlan | null>(() => {
    if (!selectedBlueprint.value) {
      return null;
    }
    return resolveChildPlan(selectedBlueprint.value, draftPatch.value, []);
  });

  const liveBalance = computed<BalanceMetrics>(() => {
    if (resolvedPlan.value) {
      return resolvedPlan.value.balance;
    }
    if (selectedProgram.value) {
      return selectedProgram.value.balance;
    }
    return {
      total_units: 0,
      total_activities: 0,
      domain_counts: {
        mathematics: 0,
        "thinking-ef": 0,
        "vietnamese-language": 0,
        "english-play": 0,
        "science-steam": 0,
        "world-culture": 0,
        "music-rhythm": 0,
        "visual-arts": 0,
        "physical-health": 0,
        "sel-life-skills": 0,
      },
      disposition_counts: {
        curiosity: 0,
        "growth-mindset": 0,
        persistence: 0,
        creativity: 0,
        reflectiveness: 0,
        "empathy-agency": 0,
        multiliteracy: 0,
      },
      activity_kind_counts: {
        "explore-card": 0,
        "story-rhyme": 0,
        "think-play": 0,
        "literacy-trace": 0,
        "creative-lab": 0,
        "inquiry-dialogue": 0,
        "real-world": 0,
        "milestone-check": 0,
      },
      covered_domain_count: 0,
      covered_disposition_count: 0,
      warnings: [],
    };
  });

  const availableCatalogUnitsToAdd = computed<
    readonly CustomizerCatalogUnitDto[]
  >(() => {
    if (!(data.value && selectedBlueprint.value)) {
      return [];
    }
    const existingKeys = new Set<string>([
      ...selectedBlueprint.value.unit_keys,
      ...draftPatch.value.added_unit_keys,
    ]);
    return data.value.catalog_units.filter((u) => !existingKeys.has(u.key));
  });

  const activeChildren = computed<readonly ChildSummaryDto[]>(() => {
    return (data.value?.children ?? []).filter((c) => c.status === "active");
  });

  function hydrateEditorFromProgram(prog: UserProgramSummaryDto): void {
    selectedProgramUuid.value = prog.uuid;
    draftTitle.value = prog.title;
    draftPatch.value = clonePatch(prog.patch);
    selectedAddUnitKey.value = "";
    selectedChildUuids.value = prog.active_children.map((c) => c.uuid);
  }

  function selectProgram(uuid: string): void {
    const found = data.value?.programs.find((p) => p.uuid === uuid);
    if (!found) {
      return;
    }
    actionError.value = "";
    actionSuccess.value = "";
    assignSuccessMessage.value = "";
    assignAgeNotes.value = [];
    hydrateEditorFromProgram(found);
  }

  async function loadData(options: { silent?: boolean } = {}): Promise<void> {
    if (!options.silent) {
      loading.value = true;
    }
    loadError.value = "";
    try {
      const res = await api<UserCurriculumProgramsResponse>(
        "/api/users/curriculum/programs"
      );
      if (!(res && Array.isArray(res.base_programs))) {
        data.value = null;
        return;
      }
      data.value = res;
      if (!forkBaseKey.value && res.base_programs.length > 0) {
        const firstProgram = res.base_programs[0];
        if (firstProgram) {
          forkBaseKey.value = firstProgram.key;
        }
      }
      const currentMatch = res.programs.find(
        (p) => p.uuid === selectedProgramUuid.value
      );
      const targetProgram = currentMatch ?? res.programs[0] ?? null;
      if (targetProgram) {
        hydrateEditorFromProgram(targetProgram);
      } else {
        selectedProgramUuid.value = "";
        draftTitle.value = "";
        draftPatch.value = createEmptyPatch();
        selectedChildUuids.value = [];
      }
    } catch (err) {
      loadError.value =
        normalizeApiError(err).message ||
        "Không tải được danh sách lộ trình tùy chỉnh.";
    } finally {
      loading.value = false;
    }
  }

  async function handleForkProgram(): Promise<void> {
    if (!(forkBaseKey.value && data.value?.quota.can_create)) {
      return;
    }
    actionError.value = "";
    actionSuccess.value = "";
    assignSuccessMessage.value = "";
    creatingFork.value = true;
    try {
      const trimmedTitle = forkTitle.value.trim();
      const res = await api<CreateUserProgramResponse>(
        "/api/users/curriculum/programs",
        {
          method: "POST",
          body: {
            base_program_key: forkBaseKey.value,
            ...(trimmedTitle.length > 0 ? { title: trimmedTitle } : {}),
          },
        }
      );
      forkTitle.value = "";
      selectedProgramUuid.value = res.program.uuid;
      await loadData({ silent: true });
      actionSuccess.value = `Đã tạo lộ trình tùy chỉnh "${res.program.title}".`;
    } catch (err) {
      actionError.value =
        normalizeApiError(err).message || "Chưa thể tạo lộ trình tùy chỉnh.";
    } finally {
      creatingFork.value = false;
    }
  }

  async function handleSavePatch(): Promise<void> {
    if (!selectedProgram.value) {
      return;
    }
    const trimmedTitle = draftTitle.value.trim();
    if (!trimmedTitle) {
      return;
    }
    actionError.value = "";
    actionSuccess.value = "";
    savingPatch.value = true;
    try {
      const res = await api<UpdateUserProgramResponse>(
        `/api/users/curriculum/programs/${encodeURIComponent(selectedProgram.value.uuid)}`,
        {
          method: "PATCH",
          body: {
            title: trimmedTitle,
            patch: draftPatch.value,
          },
        }
      );
      await loadData({ silent: true });
      actionSuccess.value = `Đã lưu thay đổi cho "${res.program.title}".`;
    } catch (err) {
      actionError.value =
        normalizeApiError(err).message || "Chưa thể lưu thay đổi lộ trình.";
    } finally {
      savingPatch.value = false;
    }
  }

  async function handleDeleteProgram(): Promise<void> {
    if (!selectedProgram.value) {
      return;
    }
    actionError.value = "";
    actionSuccess.value = "";
    assignSuccessMessage.value = "";
    deletingProgram.value = true;
    try {
      const targetUuid = selectedProgram.value.uuid;
      await api<DeleteUserProgramResponse>(
        `/api/users/curriculum/programs/${encodeURIComponent(targetUuid)}`,
        {
          method: "DELETE",
        }
      );
      selectedProgramUuid.value = "";
      await loadData({ silent: true });
      actionSuccess.value = "Đã xóa lộ trình tùy chỉnh.";
    } catch (err) {
      actionError.value =
        normalizeApiError(err).message || "Chưa thể xóa lộ trình tùy chỉnh.";
    } finally {
      deletingProgram.value = false;
    }
  }

  function moveUnit(index: number, delta: -1 | 1): void {
    if (!resolvedPlan.value) {
      return;
    }
    const currentOrder = resolvedPlan.value.ordered_units.map(
      (u) => u.unit.key
    );
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= currentOrder.length) {
      return;
    }
    const nextOrder = [...currentOrder];
    const currentItem = nextOrder[index];
    const swapItem = nextOrder[targetIndex];
    if (!(currentItem && swapItem)) {
      return;
    }
    nextOrder[index] = swapItem;
    nextOrder[targetIndex] = currentItem;
    draftPatch.value = {
      ...draftPatch.value,
      reordered_unit_keys: nextOrder,
    };
  }

  function hideUnit(unitKey: string): void {
    if (draftPatch.value.hidden_unit_keys.includes(unitKey)) {
      return;
    }
    draftPatch.value = {
      ...draftPatch.value,
      hidden_unit_keys: [...draftPatch.value.hidden_unit_keys, unitKey],
    };
  }

  function unhideUnit(unitKey: string): void {
    draftPatch.value = {
      ...draftPatch.value,
      hidden_unit_keys: draftPatch.value.hidden_unit_keys.filter(
        (key) => key !== unitKey
      ),
    };
  }

  function addUnitFromCatalog(): void {
    const unitKey = selectedAddUnitKey.value;
    if (!unitKey || draftPatch.value.added_unit_keys.includes(unitKey)) {
      return;
    }
    draftPatch.value = {
      ...draftPatch.value,
      added_unit_keys: [...draftPatch.value.added_unit_keys, unitKey],
    };
    selectedAddUnitKey.value = "";
  }

  function removeAddedUnit(unitKey: string): void {
    const nextSwapped = { ...draftPatch.value.swapped_activities };
    delete nextSwapped[unitKey];
    const nextNotes = { ...draftPatch.value.adult_notes };
    delete nextNotes[unitKey];
    draftPatch.value = {
      ...draftPatch.value,
      added_unit_keys: draftPatch.value.added_unit_keys.filter(
        (key) => key !== unitKey
      ),
      hidden_unit_keys: draftPatch.value.hidden_unit_keys.filter(
        (key) => key !== unitKey
      ),
      reordered_unit_keys: draftPatch.value.reordered_unit_keys.filter(
        (key) => key !== unitKey
      ),
      swapped_activities: nextSwapped,
      adult_notes: nextNotes,
    };
  }

  function swapActivity(
    unitKey: string,
    originalActivityKey: string,
    replacementKey: string
  ): void {
    const nextSwapped: Record<string, Record<string, string>> = {};
    for (const [k, v] of Object.entries(draftPatch.value.swapped_activities)) {
      nextSwapped[k] = { ...v };
    }
    if (!replacementKey || replacementKey === originalActivityKey) {
      if (nextSwapped[unitKey]) {
        delete nextSwapped[unitKey][originalActivityKey];
        if (Object.keys(nextSwapped[unitKey]).length === 0) {
          delete nextSwapped[unitKey];
        }
      }
    } else {
      nextSwapped[unitKey] = {
        ...(nextSwapped[unitKey] ?? {}),
        [originalActivityKey]: replacementKey,
      };
    }
    draftPatch.value = {
      ...draftPatch.value,
      swapped_activities: nextSwapped,
    };
  }

  function updateAdultNote(unitKey: string, note: string): void {
    const rawValue = note.slice(0, 500);
    const nextNotes = { ...draftPatch.value.adult_notes };
    if (rawValue.trim().length === 0) {
      delete nextNotes[unitKey];
    } else {
      nextNotes[unitKey] = rawValue;
    }
    draftPatch.value = {
      ...draftPatch.value,
      adult_notes: nextNotes,
    };
  }

  function toggleChildSelection(childUuid: string): void {
    if (selectedChildUuids.value.includes(childUuid)) {
      selectedChildUuids.value = selectedChildUuids.value.filter(
        (id) => id !== childUuid
      );
    } else {
      selectedChildUuids.value = [...selectedChildUuids.value, childUuid];
    }
  }

  async function handleAssignChildren(): Promise<void> {
    if (!selectedProgram.value || selectedChildUuids.value.length === 0) {
      return;
    }
    const targetProgram = selectedProgram.value;
    actionError.value = "";
    assignSuccessMessage.value = "";
    assignAgeNotes.value = [];
    assigningChildren.value = true;
    try {
      const responses = await Promise.all(
        selectedChildUuids.value.map((childUuid) =>
          api<AssignChildProgramPlanResponse>(
            `/api/users/children/${encodeURIComponent(childUuid)}/program-plan`,
            {
              method: "PUT",
              body: {
                source_type: "user_program",
                user_program_uuid: targetProgram.uuid,
              },
            }
          )
        )
      );
      assignAgeNotes.value = responses
        .map((res) => res?.age_note_vi ?? null)
        .filter((note): note is string => note !== null);
      assignSuccessMessage.value = `Đã áp dụng lộ trình "${targetProgram.title}" cho ${selectedChildUuids.value.length} bé.`;
      await loadData({ silent: true });
    } catch (err) {
      actionError.value =
        normalizeApiError(err).message ||
        "Chưa thể áp dụng lộ trình cho các bé đã chọn.";
    } finally {
      assigningChildren.value = false;
    }
  }

  onMounted(() => {
    loadData();
  });
</script>
