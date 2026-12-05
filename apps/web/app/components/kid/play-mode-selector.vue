<template>
  <fieldset
    aria-label="Chọn cách chơi cùng nhau"
    class="flex flex-wrap items-center gap-3 border-0 p-0"
    data-testid="play-mode-selector"
  >
    <button
      class="flex min-h-16 min-w-16 items-center gap-2.5 rounded-2xl border-[3px] px-5 py-3 font-heading text-base font-bold transition-all"
      type="button"
      v-for="option in MODE_OPTIONS"
      :key="option.mode"
      :aria-pressed="modelValue === option.mode"
      :class="modeButtonClass(option.mode)"
      :data-testid="`play-mode-btn-${option.mode}`"
      @click="handleSelect(option.mode)"
    >
      <UIcon aria-hidden="true" class="h-5 w-5 shrink-0" :name="option.icon" />
      <span>{{ option.label }}</span>
    </button>
  </fieldset>
</template>

<script lang="ts" setup>
  export type KidPlayMode = "turn" | "co-op" | "versus";

  type PlayModeSelection =
    | { readonly ok: true; readonly mode: KidPlayMode }
    | { readonly ok: false; readonly suggested: readonly KidPlayMode[] };

  interface ModeOption {
    readonly mode: KidPlayMode;
    readonly label: string;
    readonly icon: string;
  }

  const MODE_OPTIONS: readonly ModeOption[] = [
    { mode: "turn", label: "Chơi theo lượt", icon: "i-lucide-repeat" },
    { mode: "co-op", label: "Cùng hợp tác", icon: "i-lucide-users" },
    { mode: "versus", label: "Chơi song song", icon: "i-lucide-swords" },
  ];

  const props = defineProps<{
    supported: readonly KidPlayMode[];
    modelValue: KidPlayMode;
  }>();

  const emit = defineEmits<{
    "update:modelValue": [mode: KidPlayMode];
    rejected: [suggested: readonly KidPlayMode[]];
  }>();

  function selectPlayMode(
    supported: readonly KidPlayMode[],
    requested: KidPlayMode
  ): PlayModeSelection {
    if (supported.includes(requested)) {
      return { ok: true, mode: requested };
    }
    return { ok: false, suggested: supported };
  }

  function modeButtonClass(mode: KidPlayMode): string {
    if (props.modelValue === mode) {
      return "border-brand-700 bg-brand-600 text-white shadow-[0_4px_0_var(--color-brand-700)]";
    }
    if (props.supported.includes(mode)) {
      return "border-surface-300 bg-white text-surface-800 shadow-[0_4px_0_var(--color-surface-300)] active:translate-y-0.5";
    }
    return "border-surface-200 bg-surface-100 text-surface-500 opacity-60";
  }

  function handleSelect(mode: KidPlayMode): void {
    const decision = selectPlayMode(props.supported, mode);
    if (decision.ok) {
      emit("update:modelValue", decision.mode);
      return;
    }
    emit("rejected", decision.suggested);
  }
</script>
