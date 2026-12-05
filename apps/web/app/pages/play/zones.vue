<template>
  <div
    class="min-h-screen min-h-dvh bg-surface-100 flex flex-col p-4 sm:p-8 select-none"
  >
    <header class="max-w-4xl mx-auto w-full mb-6 flex items-center gap-3">
      <KidParentLockButton
        data-testid="play-zones-parent-lock"
        @unlock="showParentGate = true"
      />
      <KidMascot pose="idle" :size="56" />
      <h1
        class="font-heading font-bold text-brand-800 text-xl leading-relaxed"
      >
        Bé muốn chơi ở đâu?
      </h1>
    </header>

    <main class="max-w-4xl mx-auto w-full flex-1">
      <KidChildSelectGate
        v-if="!activeChild"
        @selected="refreshChildren"
      />
      <KidZoneMap
        v-else
        :profile="ageProfile"
        @select="openZone"
      />
    </main>

    <ParentGateModal
      v-if="showParentGate"
      :client-only="true"
      @cancel="showParentGate = false"
      @verified="leavePlay"
    />
  </div>
</template>

<script lang="ts" setup>
  import { type AgeProfile, deriveAgeProfile } from "@mindkid/shared/age-bands";
  import type { ZoneKey } from "@mindkid/taxonomy/zones";
  import { computed, ref } from "vue";
  import { useRouter } from "#imports";
  import { useKidProfile } from "~/composables/play/use-kid-profile";

  // Bản đồ zone là điều hướng chính mới của bé (change `product-map`); chạy song song
  // với `/play` cho tới khi chuyển hẳn (cờ tính năng ở `design.md`, rủi ro "hai hệ điều hướng").
  definePageMeta({ layout: "kid" });

  const DEFAULT_PROFILE: AgeProfile = "young-preschool";

  const router = useRouter();
  const { activeChild, refreshChildren } = useKidProfile();
  const showParentGate = ref(false);

  const ageProfile = computed<AgeProfile>(() => {
    const child = activeChild.value;
    return (child && deriveAgeProfile(child.birth_year)) || DEFAULT_PROFILE;
  });

  function openZone(zone: ZoneKey): void {
    router.push({ path: "/play", query: { zone } });
  }

  function leavePlay(): void {
    showParentGate.value = false;
    router.push("/");
  }
</script>
