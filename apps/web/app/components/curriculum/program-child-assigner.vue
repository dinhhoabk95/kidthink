<template>
  <section
    aria-label="Áp dụng lộ trình cho các bé"
    class="space-y-4 rounded-3xl border-2 border-surface-200 bg-surface-0 p-6 dark:border-surface-700 dark:bg-surface-800"
    data-testid="multi-child-section"
  >
    <div class="space-y-1">
      <h2
        class="font-heading text-xl font-bold text-surface-900 dark:text-surface-50"
      >
        Áp dụng lộ trình này cho các bé
      </h2>
      <p class="text-base text-surface-600 dark:text-surface-300">
        Một lộ trình tùy chỉnh có thể dùng chung cho nhiều bé, nhưng tiến độ học
        tập của mỗi bé luôn tách biệt.
      </p>
    </div>

    <p
      class="text-base text-surface-600 dark:text-surface-300"
      v-if="activeChildren.length === 0"
    >
      Bạn chưa có hồ sơ bé đang hoạt động. Hãy thêm hồ sơ bé ở trang Tài khoản.
    </p>

    <div class="grid gap-3 sm:grid-cols-2" v-else>
      <label
        class="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border-2 p-3.5 transition"
        v-for="child in activeChildren"
        :key="child.uuid"
        :class="
          selectedChildUuids.includes(child.uuid)
            ? 'border-brand-600 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-950/30'
            : 'border-surface-200 bg-surface-50 dark:border-surface-700 dark:bg-surface-900/40'
        "
        :data-testid="`child-checkbox-label-${child.uuid}`"
      >
        <input
          class="h-5 w-5 rounded accent-brand-600"
          type="checkbox"
          :checked="selectedChildUuids.includes(child.uuid)"
          :data-testid="`child-checkbox-${child.uuid}`"
          @change="emit('toggle-child', child.uuid)"
        />
        <span class="text-base font-bold text-surface-900 dark:text-surface-50">
          {{ child.display_name }}
        </span>
      </label>
    </div>

    <div
      class="space-y-2 rounded-2xl border-2 border-success-400 bg-success-50 p-4 text-sm font-semibold text-success-900 dark:border-success-700 dark:bg-success-950/40 dark:text-success-200"
      data-testid="assign-success-banner"
      role="status"
      v-if="assignSuccessMessage"
    >
      <p>{{ assignSuccessMessage }}</p>
      <ul
        class="list-disc space-y-1 pl-4 text-brand-800 dark:text-brand-200"
        v-if="assignAgeNotes.length > 0"
      >
        <li v-for="(note, idx) in assignAgeNotes" :key="idx">{{ note }}</li>
      </ul>
      <div class="pt-1">
        <NuxtLink
          class="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-cta px-4 py-2 text-sm font-bold text-surface-0 transition hover:bg-cta-hover"
          data-testid="assign-go-today-link"
          to="/play/today"
        >
          <UIcon
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            name="i-lucide-sun"
          />
          <span>Vào Hôm nay của bé</span>
        </NuxtLink>
      </div>
    </div>

    <div class="flex justify-end">
      <button
        class="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-cta px-5 py-2.5 text-base font-bold text-surface-0 transition hover:bg-cta-hover cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
        data-testid="apply-children-btn"
        type="button"
        :disabled="assigningChildren || selectedChildUuids.length === 0"
        @click="emit('assign')"
      >
        <UIcon
          aria-hidden="true"
          class="h-4 w-4 shrink-0"
          name="i-lucide-check-circle-2"
        />
        <span>
          {{
            assigningChildren ? "Đang áp dụng..." : "Áp dụng cho các bé đã chọn"
          }}
        </span>
      </button>
    </div>
  </section>
</template>

<script lang="ts" setup>
  import type { ChildSummaryDto } from "#shared/types/curriculum-v2";

  defineProps<{
    activeChildren: readonly ChildSummaryDto[];
    selectedChildUuids: readonly string[];
    assigningChildren: boolean;
    assignSuccessMessage: string;
    assignAgeNotes: readonly string[];
  }>();

  const emit = defineEmits<{
    "toggle-child": [childUuid: string];
    assign: [];
  }>();
</script>
