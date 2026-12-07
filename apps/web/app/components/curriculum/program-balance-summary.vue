<template>
  <section
    aria-label="Phân bổ cân bằng lộ trình"
    class="space-y-4 rounded-3xl border-2 border-surface-200 bg-surface-50 p-5 dark:border-surface-700 dark:bg-surface-900/50"
    data-testid="program-balance-summary"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <UIcon
          aria-hidden="true"
          class="h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400"
          name="i-lucide-pie-chart"
        />
        <h3
          class="font-heading text-base font-bold text-surface-900 dark:text-surface-50"
        >
          Cân bằng 10 lĩnh vực &amp; 7 phẩm chất
        </h3>
      </div>

      <span
        class="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-800 tabular-nums dark:bg-brand-950/50 dark:text-brand-200"
        data-testid="balance-coverage-pill"
      >
        {{ balance.total_units }} bài · {{ balance.covered_domain_count }}/10
        lĩnh vực · {{ balance.covered_disposition_count }}/7 phẩm chất
      </span>
    </div>

    <div
      class="space-y-2 rounded-2xl border-2 border-warning-400 bg-warning-50 p-4 text-sm text-warning-900 dark:border-warning-600 dark:bg-warning-950/40 dark:text-warning-200"
      data-testid="balance-warning"
      role="status"
      v-if="balance.warnings.length > 0"
    >
      <div class="flex items-start gap-2">
        <UIcon
          aria-hidden="true"
          class="mt-0.5 h-5 w-5 shrink-0 text-warning-600 dark:text-warning-400"
          name="i-lucide-alert-triangle"
        />
        <div class="space-y-1">
          <p class="font-bold">Gợi ý cân bằng (không chặn lưu):</p>
          <ul class="list-disc space-y-1 pl-4">
            <li
              v-for="(warning, idx) in balance.warnings"
              :key="`${warning.code}-${warning.domain_key ?? idx}`"
            >
              {{ warning.message_vi }}
            </li>
          </ul>
          <p class="text-sm text-warning-800 dark:text-warning-300">
            Bạn vẫn có thể lưu và áp dụng lộ trình bất kỳ lúc nào.
          </p>
        </div>
      </div>
    </div>

    <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      <div
        class="flex items-center justify-between gap-2 rounded-2xl border border-surface-200 bg-surface-0 px-3.5 py-2.5 dark:border-surface-700 dark:bg-surface-800"
        v-for="domain in DOMAINS"
        :key="domain.key"
        :data-testid="`balance-domain-${domain.key}`"
      >
        <span
          class="text-sm font-semibold text-surface-700 dark:text-surface-200"
        >
          {{ domain.short_name_vi }}
        </span>
        <span
          class="inline-flex min-w-8 items-center justify-center rounded-xl px-2 py-0.5 text-sm font-bold tabular-nums"
          :class="
            balance.domain_counts[domain.key] > 0
              ? 'bg-brand-100 text-brand-800 dark:bg-brand-900/50 dark:text-brand-200'
              : 'bg-surface-100 text-surface-600 dark:bg-surface-700 dark:text-surface-300'
          "
        >
          {{ balance.domain_counts[domain.key] }}
        </span>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
  import { type BalanceMetrics, DOMAINS } from "@mindkid/curriculum";

  defineProps<{
    balance: BalanceMetrics;
  }>();
</script>
