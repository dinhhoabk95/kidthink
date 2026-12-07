<template>
  <div class="space-y-6">
    <!-- Section 1: Quota & Fork from 8 static programs -->
    <section
      aria-label="Tạo bản tùy chỉnh từ khung có sẵn"
      class="space-y-4 rounded-3xl border-2 border-surface-200 bg-surface-0 p-6 dark:border-surface-700 dark:bg-surface-800"
      data-testid="fork-section"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="space-y-1">
          <h2
            class="font-heading text-xl font-bold text-surface-900 dark:text-surface-50"
          >
            Tạo lộ trình tùy chỉnh (Fork)
          </h2>
          <p class="text-base text-surface-600 dark:text-surface-300">
            Chọn một khung chuẩn để nhân bản và điều chỉnh theo nhịp riêng của
            bé.
          </p>
        </div>

        <span
          class="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-bold text-brand-800 tabular-nums dark:bg-brand-950/50 dark:text-brand-200"
          data-testid="quota-badge"
        >
          <UIcon
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            name="i-lucide-layers"
          />
          <span v-if="quota.is_unlimited || quota.limit === null">
            Đã tạo {{ quota.used }} lộ trình tùy chỉnh (Không giới hạn)
          </span>
          <span v-else>
            Đã tạo {{ quota.used }}/{{ quota.limit }} lộ trình tùy chỉnh
          </span>
        </span>
      </div>

      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-warning-400 bg-warning-50 p-4 dark:border-warning-600 dark:bg-warning-950/40"
        data-testid="quota-limit-callout"
        v-if="!quota.can_create"
      >
        <p class="text-sm font-semibold text-warning-900 dark:text-warning-200">
          Bạn đã dùng hết số lượng lộ trình tùy chỉnh của gói hiện tại.
        </p>
        <NuxtLink
          class="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-cta px-4 py-2 text-sm font-bold text-surface-0 transition hover:bg-cta-hover"
          data-testid="quota-upgrade-link"
          to="/pricing"
        >
          <UIcon
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            name="i-lucide-sparkles"
          />
          <span>Nâng cấp gói</span>
        </NuxtLink>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-1.5">
          <label
            class="block text-sm font-semibold text-surface-700 dark:text-surface-200"
            for="fork-base-select"
          >
            Khung chương trình gốc
          </label>
          <select
            class="min-h-11 w-full rounded-2xl border-2 border-surface-300 bg-surface-0 px-3.5 py-2 text-base text-surface-900 focus:border-brand-500 focus:outline-none dark:border-surface-600 dark:bg-surface-900 dark:text-surface-50"
            data-testid="fork-base-select"
            id="fork-base-select"
            :value="forkBaseKey"
            @change="onBaseChange"
          >
            <option v-for="bp in basePrograms" :key="bp.key" :value="bp.key">
              {{ bp.name_vi }}
            </option>
          </select>
        </div>

        <div class="space-y-1.5">
          <label
            class="block text-sm font-semibold text-surface-700 dark:text-surface-200"
            for="fork-title-input"
          >
            Tên lộ trình tùy chỉnh (không bắt buộc)
          </label>
          <input
            class="min-h-11 w-full rounded-2xl border-2 border-surface-300 bg-surface-0 px-3.5 py-2 text-base text-surface-900 focus:border-brand-500 focus:outline-none dark:border-surface-600 dark:bg-surface-900 dark:text-surface-50"
            data-testid="fork-title-input"
            id="fork-title-input"
            maxlength="120"
            placeholder="Ví dụ: Lộ trình buổi tối của Bơ"
            type="text"
            :value="forkTitle"
            @input="onForkTitleInput"
          />
        </div>
      </div>

      <div class="flex justify-end">
        <button
          class="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-brand-600 bg-brand-600 px-5 py-2.5 text-base font-bold text-surface-0 transition hover:bg-brand-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          data-testid="fork-submit-btn"
          type="button"
          :disabled="!quota.can_create || creatingFork || !forkBaseKey"
          @click="emit('fork')"
        >
          <UIcon
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            name="i-lucide-git-fork"
          />
          <span>
            {{
              creatingFork
                ? "Đang tạo bản tùy chỉnh..."
                : "Tạo bản tùy chỉnh (Fork)"
            }}
          </span>
        </button>
      </div>
    </section>

    <!-- Section 2: Saved UserPrograms selector + Rename + Delete -->
    <section
      aria-label="Danh sách lộ trình tùy chỉnh đã lưu"
      class="space-y-4 rounded-3xl border-2 border-surface-200 bg-surface-0 p-6 dark:border-surface-700 dark:bg-surface-800"
      data-testid="saved-programs-section"
    >
      <h2
        class="font-heading text-xl font-bold text-surface-900 dark:text-surface-50"
      >
        Lộ trình đã tạo ({{ programs.length }})
      </h2>

      <p
        class="text-base text-surface-600 dark:text-surface-300"
        data-testid="no-programs-empty"
        v-if="programs.length === 0"
      >
        Bạn chưa có lộ trình tùy chỉnh nào. Hãy chọn một khung ở trên và nhấn
        "Tạo bản tùy chỉnh (Fork)" để bắt đầu.
      </p>

      <div class="grid gap-3 sm:grid-cols-2" v-else>
        <button
          class="flex min-h-11 flex-col items-start justify-between gap-1.5 rounded-2xl border-2 p-4 text-left transition cursor-pointer"
          type="button"
          v-for="prog in programs"
          :key="prog.uuid"
          :class="
            prog.uuid === selectedProgramUuid
              ? 'border-brand-600 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-950/30'
              : 'border-surface-200 bg-surface-50 hover:border-surface-300 dark:border-surface-700 dark:bg-surface-900/40 dark:hover:border-surface-600'
          "
          :data-testid="`select-program-${prog.uuid}`"
          @click="emit('select-program', prog.uuid)"
        >
          <div class="flex w-full items-center justify-between gap-2">
            <span
              class="font-heading text-base font-bold text-surface-900 dark:text-surface-50"
            >
              {{ prog.title }}
            </span>
            <span
              class="inline-flex items-center rounded-full bg-brand-100 px-2.5 py-0.5 text-sm font-bold text-brand-800 dark:bg-brand-900/50 dark:text-brand-200"
              v-if="prog.uuid === selectedProgramUuid"
            >
              Đang chỉnh
            </span>
          </div>
          <span class="text-sm text-surface-600 dark:text-surface-300">
            Gốc: {{ prog.base_program_name_vi }} ·
            {{ prog.active_children.length }} bé đang dùng
          </span>
        </button>
      </div>

      <div
        class="flex flex-col gap-3 border-t border-surface-200 pt-4 sm:flex-row sm:items-end dark:border-surface-700"
        v-if="hasSelectedProgram"
      >
        <div class="flex-1 space-y-1.5">
          <label
            class="block text-sm font-semibold text-surface-700 dark:text-surface-200"
            for="program-title-input"
          >
            Tên lộ trình đang chỉnh
          </label>
          <input
            class="min-h-11 w-full rounded-2xl border-2 border-surface-300 bg-surface-0 px-3.5 py-2 text-base text-surface-900 focus:border-brand-500 focus:outline-none dark:border-surface-600 dark:bg-surface-900 dark:text-surface-50"
            data-testid="program-title-input"
            id="program-title-input"
            maxlength="120"
            type="text"
            :value="draftTitle"
            @input="onDraftTitleInput"
          />
        </div>

        <button
          class="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-danger-300 bg-danger-50 px-4 py-2 text-sm font-bold text-danger-800 transition hover:bg-danger-100 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 dark:border-danger-700 dark:bg-danger-950/40 dark:text-danger-200"
          data-testid="delete-program-btn"
          type="button"
          :disabled="deletingProgram"
          @click="emit('delete')"
        >
          <UIcon
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            name="i-lucide-trash-2"
          />
          <span>{{ deletingProgram ? "Đang xóa..." : "Xóa lộ trình" }}</span>
        </button>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
  import type { ProgramBlueprint, ProgramKey } from "@mindkid/curriculum";
  import type {
    UserProgramQuotaDto,
    UserProgramSummaryDto,
  } from "#shared/types/curriculum-v2";

  defineProps<{
    quota: UserProgramQuotaDto;
    basePrograms: readonly ProgramBlueprint[];
    programs: readonly UserProgramSummaryDto[];
    selectedProgramUuid: string;
    hasSelectedProgram: boolean;
    forkBaseKey: ProgramKey | "";
    forkTitle: string;
    draftTitle: string;
    creatingFork: boolean;
    deletingProgram: boolean;
  }>();

  const emit = defineEmits<{
    "update:forkBaseKey": [value: ProgramKey | ""];
    "update:forkTitle": [value: string];
    "update:draftTitle": [value: string];
    fork: [];
    "select-program": [uuid: string];
    delete: [];
  }>();

  function onBaseChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      emit("update:forkBaseKey", event.target.value as ProgramKey | "");
    }
  }

  function onForkTitleInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      emit("update:forkTitle", event.target.value);
    }
  }

  function onDraftTitleInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      emit("update:draftTitle", event.target.value);
    }
  }
</script>
