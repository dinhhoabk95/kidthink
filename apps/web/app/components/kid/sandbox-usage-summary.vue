<template>
  <section
    aria-label="Tổng kết góc sáng tạo tự do"
    class="w-full max-w-md space-y-5 rounded-3xl border-4 border-surface-200 bg-white p-6 text-surface-900 shadow-xl"
    data-testid="sandbox-usage-summary"
  >
    <div class="flex items-center gap-3">
      <div
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700"
      >
        <UIcon aria-hidden="true" class="h-6 w-6" name="i-lucide-palette" />
      </div>
      <div>
        <h2 class="font-heading text-xl font-bold text-surface-900">
          Hoạt động tự do vừa qua
        </h2>
        <p class="text-base text-surface-600">
          Ghi nhận ẩn danh thời gian và công cụ bé đã thử
        </p>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div class="rounded-2xl border-2 border-surface-200 bg-surface-50 p-3.5">
        <p class="text-sm font-semibold text-surface-600">Thời gian chơi</p>
        <p
          class="font-heading text-xl font-bold text-surface-900 tabular-nums"
          data-testid="sandbox-summary-duration"
        >
          {{ formattedDuration }}
        </p>
      </div>
      <div class="rounded-2xl border-2 border-surface-200 bg-surface-50 p-3.5">
        <p class="text-sm font-semibold text-surface-600">Số thao tác</p>
        <p
          class="font-heading text-xl font-bold text-surface-900 tabular-nums"
          data-testid="sandbox-summary-actions"
        >
          {{ report.actionCount }}
        </p>
      </div>
    </div>

    <div class="space-y-2" v-if="toolEntries.length > 0">
      <p class="font-heading text-base font-bold text-surface-800">
        Công cụ đã dùng
      </p>
      <ul class="space-y-1.5" data-testid="sandbox-summary-tools">
        <li
          class="flex items-center justify-between rounded-xl border border-surface-200 bg-surface-50 px-3.5 py-2 text-base"
          v-for="[tool, count] in toolEntries"
          :key="tool"
        >
          <span class="font-semibold text-surface-800">{{ tool }}</span>
          <span class="font-bold text-brand-700 tabular-nums">{{ count }}</span>
        </li>
      </ul>
    </div>

    <button
      class="flex min-h-16 min-w-16 w-full items-center justify-center rounded-2xl border-[3px] border-brand-700 bg-brand-600 px-6 font-heading text-lg font-bold text-white shadow-[0_4px_0_var(--color-brand-700)] transition-all active:translate-y-0.5 active:shadow-[0_2px_0_var(--color-brand-700)]"
      data-testid="sandbox-summary-close-btn"
      type="button"
      @click="emit('close')"
    >
      Đóng
    </button>
  </section>
</template>

<script lang="ts" setup>
  import { computed } from "vue";

  export interface SandboxUsageReportData {
    readonly durationMs: number;
    readonly actionCount: number;
    readonly toolCounts: Readonly<Record<string, number>>;
  }

  const props = defineProps<{
    report: SandboxUsageReportData;
  }>();

  const emit = defineEmits<{
    close: [];
  }>();

  const formattedDuration = computed<string>(() => {
    const totalSeconds = Math.max(0, Math.round(props.report.durationMs / 1000));
    if (totalSeconds < 60) {
      return `${totalSeconds} giây`;
    }
    const minutes = Math.round(totalSeconds / 60);
    return `${minutes} phút`;
  });

  const toolEntries = computed<readonly [string, number][]>(() =>
    Object.entries(props.report.toolCounts)
  );
</script>
