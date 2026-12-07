<template>
  <div
    class="min-h-screen min-h-dvh bg-surface-100 flex flex-col p-4 sm:p-8 select-none"
  >
    <header
      class="flex flex-wrap items-center justify-between gap-3 max-w-5xl mx-auto w-full mb-6"
    >
      <div class="flex flex-wrap items-center gap-3">
        <KidParentLockButton
          data-testid="today-parent-lock"
          @unlock="showParentGate = true"
        />

        <NuxtLink
          aria-label="Về gian chơi chính"
          class="min-h-16 min-w-16 px-4 rounded-2xl bg-surface-0 border-[3px] border-surface-300 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5"
          data-testid="today-home-play-link"
          to="/play"
        >
          <UIcon
            aria-hidden="true"
            class="w-6 h-6 shrink-0 text-brand-600"
            name="i-lucide-home"
          />
          <span>Gian chơi</span>
        </NuxtLink>
      </div>

      <div
        class="bg-brand-50 border-[3px] border-brand-200 px-5 py-2.5 rounded-2xl flex items-center gap-2"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 text-brand-700 shrink-0"
          name="i-lucide-sun"
        />
        <span class="font-heading font-bold text-brand-900 text-lg">
          Hôm nay của bé
        </span>
      </div>
    </header>

    <main class="flex-1 flex flex-col w-full max-w-5xl mx-auto">
      <KidChildSelectGate
        v-if="!activeChildId || needsChildSelect"
        @selected="handleChildSelected"
      />

      <TodayPlayView
        v-else
        :child-uuid="activeChildId"
        @no-active-child="handleNoActiveChild"
      />
    </main>

    <ParentGateModal
      v-if="showParentGate"
      :client-only="false"
      @cancel="showParentGate = false"
      @verified="leavePlay"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref } from "vue";
  import TodayPlayView from "~/components/curriculum/today-play-view.vue";
  import KidChildSelectGate from "~/components/kid/child-select-gate.vue";
  import KidParentLockButton from "~/components/kid/parent-lock-button.vue";
  import ParentGateModal from "~/components/parent-gate-modal.vue";

  definePageMeta({ layout: "kid" });

  const router = useRouter();
  const activeChildCookie = useCookie<string | null>("active_child_id");

  const showParentGate = ref<boolean>(false);
  const needsChildSelect = ref<boolean>(false);

  const activeChildId = computed<string | null>(() => {
    const raw = activeChildCookie.value;
    if (typeof raw !== "string" || raw.trim().length === 0) {
      return null;
    }
    return raw.trim();
  });

  function handleChildSelected(): void {
    needsChildSelect.value = false;
  }

  function handleNoActiveChild(): void {
    needsChildSelect.value = true;
  }

  function leavePlay(): void {
    showParentGate.value = false;
    router.push("/me");
  }
</script>
