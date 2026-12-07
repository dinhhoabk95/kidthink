<template>
  <div class="max-w-5xl mx-auto space-y-6" data-testid="me-programs-page">
    <div
      class="flex flex-wrap items-center justify-between gap-4 border-b border-surface-200 pb-4 dark:border-surface-700"
    >
      <div class="space-y-1">
        <h1
          class="font-heading text-2xl font-bold text-surface-900 dark:text-surface-50"
        >
          Lộ trình học–chơi của tôi
        </h1>
        <p class="text-base text-surface-600 dark:text-surface-300">
          Nhân bản, sắp xếp, đổi hoạt động và áp dụng một lộ trình tùy chỉnh
          cho nhiều bé.
        </p>
      </div>

      <NuxtLink
        class="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-surface-200 bg-surface-0 px-4 py-2 text-sm font-bold text-surface-700 transition hover:bg-surface-100 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-200 dark:hover:bg-surface-700"
        data-testid="back-to-me-link"
        to="/me"
      >
        <UIcon
          aria-hidden="true"
          class="h-4 w-4 shrink-0"
          name="i-lucide-arrow-left"
        />
        <span>Về tài khoản</span>
      </NuxtLink>
    </div>

    <ProgramCustomizer />
  </div>
</template>

<script lang="ts" setup>
  import ProgramCustomizer from "~/components/curriculum/program-customizer.vue";

  definePageMeta({
    layout: "account",
    middleware: ["user-auth"],
  });
</script>
