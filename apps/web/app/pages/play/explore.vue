<template>
  <div
    class="min-h-screen min-h-dvh bg-surface-100 flex flex-col p-4 sm:p-8 select-none"
  >
    <header
      class="flex flex-wrap items-center justify-between gap-3 max-w-5xl mx-auto w-full mb-6"
    >
      <div class="flex flex-wrap items-center gap-3">
        <KidParentLockButton
          data-testid="explore-parent-lock"
          @unlock="openParentGate('/me')"
        />

        <NuxtLink
          aria-label="Về gian chơi chính"
          class="min-h-16 min-w-16 px-4 rounded-2xl bg-surface-0 border-[3px] border-surface-300 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5"
          data-testid="explore-home-play-link"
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

      <PlayModeSwitcher active-mode="explore" />
    </header>

    <main class="flex-1 flex flex-col w-full max-w-5xl mx-auto">
      <KidChildSelectGate
        v-if="!activeChildId || needsChildSelect"
        @selected="handleChildSelected"
      />

      <FreeExploreView
        v-else
        :child-uuid="activeChildId"
        @no-active-child="handleNoActiveChild"
        @request-upgrade="openParentGate('/me/subscription')"
      />
    </main>

    <ParentGateModal
      v-if="showParentGate"
      :client-only="false"
      @cancel="cancelParentGate"
      @verified="leavePlay"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref } from "vue";
  import FreeExploreView from "~/components/curriculum/free-explore-view.vue";
  import PlayModeSwitcher from "~/components/curriculum/play-mode-switcher.vue";
  import KidChildSelectGate from "~/components/kid/child-select-gate.vue";
  import KidParentLockButton from "~/components/kid/parent-lock-button.vue";
  import ParentGateModal from "~/components/parent-gate-modal.vue";

  definePageMeta({ layout: "kid" });

  const router = useRouter();
  const activeChildCookie = useCookie<string | null>("active_child_id");

  const showParentGate = ref<boolean>(false);
  const pendingAdultRoute = ref<string>("/me");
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

  function openParentGate(targetRoute: string): void {
    pendingAdultRoute.value = targetRoute;
    showParentGate.value = true;
  }

  function cancelParentGate(): void {
    showParentGate.value = false;
    pendingAdultRoute.value = "/me";
  }

  function leavePlay(): void {
    showParentGate.value = false;
    const targetRoute = pendingAdultRoute.value;
    pendingAdultRoute.value = "/me";
    router.push(targetRoute);
  }
</script>
