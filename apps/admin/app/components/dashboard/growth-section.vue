<template>
  <section aria-labelledby="section-growth" class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <UIcon
          class="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0"
          name="i-lucide-trending-up"
        />
        <h2
          class="text-sm font-bold tracking-wide text-surface-900 dark:text-surface-100"
          id="section-growth"
        >
          Chỉ số tăng trưởng (7 ngày)
        </h2>
      </div>
      <NuxtLink
        class="min-h-11 inline-flex items-center text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
        to="/users"
      >
        Quản lý người dùng &rsaquo;
      </NuxtLink>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      <div
        class="p-3.5 rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 space-y-1 shadow-xs min-w-0"
      >
        <div
          class="text-xs text-surface-600 dark:text-surface-300 font-medium truncate"
        >
          User mới (7d)
        </div>
        <div
          class="text-2xl font-bold font-mono tabular-nums text-surface-900 dark:text-surface-100"
        >
          {{ growth.new_users_7d.current }}
        </div>
        <div class="text-xs flex items-center gap-1">
          <span
            class="font-mono font-semibold tabular-nums"
            v-if="growth.new_users_7d.change_percent !== null"
            :class="
              growth.new_users_7d.change_percent >= 0
                ? 'text-success-600 dark:text-success-400'
                : 'text-danger-600 dark:text-danger-400'
            "
          >
            {{ growth.new_users_7d.change_percent >= 0 ? "↑" : "↓" }}
            {{ Math.abs(growth.new_users_7d.change_percent) }}%
          </span>
          <span class="text-surface-500 dark:text-surface-400">
            so với kỳ trước
          </span>
        </div>
      </div>

      <div
        class="p-3.5 rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 space-y-1 shadow-xs min-w-0"
      >
        <div
          class="text-xs text-surface-600 dark:text-surface-300 font-medium truncate"
        >
          User hoạt động (7d)
        </div>
        <div
          class="text-2xl font-bold font-mono tabular-nums text-surface-900 dark:text-surface-100"
        >
          {{ growth.active_users_7d.current }}
        </div>
        <div class="text-xs flex items-center gap-1">
          <span
            class="font-mono font-semibold tabular-nums"
            v-if="growth.active_users_7d.change_percent !== null"
            :class="
              growth.active_users_7d.change_percent >= 0
                ? 'text-success-600 dark:text-success-400'
                : 'text-danger-600 dark:text-danger-400'
            "
          >
            {{ growth.active_users_7d.change_percent >= 0 ? "↑" : "↓" }}
            {{ Math.abs(growth.active_users_7d.change_percent) }}%
          </span>
          <span class="text-surface-500 dark:text-surface-400">
            so với kỳ trước
          </span>
        </div>
      </div>

      <div
        class="p-3.5 rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 space-y-1 shadow-xs min-w-0"
      >
        <div
          class="text-xs text-surface-600 dark:text-surface-300 font-medium truncate"
        >
          Trẻ hoạt động (7d)
        </div>
        <div
          class="text-2xl font-bold font-mono tabular-nums text-surface-900 dark:text-surface-100"
        >
          {{ growth.active_child_profiles.current }}
        </div>
        <div class="text-xs text-surface-500 dark:text-surface-400 truncate">
          Hồ sơ trẻ có phiên học
        </div>
      </div>

      <div
        class="p-3.5 rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 space-y-1 shadow-xs min-w-0"
      >
        <div
          class="text-xs text-surface-600 dark:text-surface-300 font-medium truncate"
        >
          Gói hiệu lực
        </div>
        <div
          class="text-2xl font-bold font-mono tabular-nums text-surface-900 dark:text-surface-100"
        >
          {{ growth.active_subscriptions.current }}
        </div>
        <div class="text-xs text-surface-500 dark:text-surface-400 truncate">
          Standard / Premium
        </div>
      </div>

      <div
        class="p-3.5 rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 space-y-1 shadow-xs min-w-0"
      >
        <div
          class="text-xs text-surface-600 dark:text-surface-300 font-medium flex items-center justify-between gap-1"
        >
          <span class="truncate">Doanh thu tháng</span>
          <span
            class="text-[10px] font-mono px-1.5 py-0.5 rounded-xl bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 shrink-0"
          >
            P2.3
          </span>
        </div>
        <div
          class="text-xl font-bold font-mono tabular-nums text-surface-900 dark:text-surface-100 truncate"
        >
          {{ formatVnd(growth.monthly_revenue.current_vnd) }}
        </div>
        <div class="text-xs text-surface-500 dark:text-surface-400 truncate">
          Đơn approved thực thu
        </div>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
  import { formatVnd } from "~/utils/formatters";

  interface MetricWithComparison {
    current: number;
    prev: number;
    change_percent: number | null;
  }

  defineProps<{
    growth: {
      new_users_7d: MetricWithComparison;
      active_users_7d: MetricWithComparison;
      active_child_profiles: MetricWithComparison;
      active_subscriptions: { current: number };
      monthly_revenue: { current_vnd: number };
    };
  }>();
</script>
