<template>
  <div class="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
    <div class="border-surface-200 border-b pb-4">
      <NuxtLink
        class="mb-2 inline-flex min-h-11 items-center gap-1 font-semibold text-brand-600 text-sm hover:text-brand-700"
        to="/me/settings"
      >
        <UIcon class="h-4 w-4" name="i-lucide-arrow-left" />
        Quay lại Cài đặt
      </NuxtLink>
      <h1 class="font-bold font-heading text-2xl text-surface-900 md:text-3xl">
        Camera, micro và tủ kỷ niệm
      </h1>
      <p class="mt-1 text-base text-surface-600">
        Cài đặt này áp dụng riêng cho thiết bị đang dùng. Mọi dữ liệu cảm biến
        và sản phẩm của bé ở lại trên thiết bị.
      </p>
    </div>

    <SensorConsentCard />
    <KeepsakeManager />
  </div>
</template>

<script lang="ts" setup >
import KeepsakeManager from "~/components/keepsake-manager.vue";
import SensorConsentCard from "~/components/sensor-consent-card.vue";

definePageMeta({ middleware: ["user-auth"] });
</script>
