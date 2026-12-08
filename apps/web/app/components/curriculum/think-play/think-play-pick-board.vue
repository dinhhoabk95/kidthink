<template>
  <div class="space-y-4" data-testid="think-play-pick-board">
    <div class="flex items-center justify-between gap-2 text-base font-bold text-surface-700">
      <span>Chạm chọn đáp án phù hợp</span>
      <span class="tabular-nums text-brand-700" data-testid="pick-progress">
        Đã chọn {{ pickedTargetKeys.length }} / {{ targetItems.length }}
      </span>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <button
        class="min-h-16 min-w-16 p-4 rounded-3xl border-4 text-left flex flex-col items-center gap-3 transition-transform duration-150 active:translate-y-1 cursor-pointer"
        type="button"
        v-for="item in items"
        :key="item.item_key"
        :aria-pressed="pickedTargetKeys.includes(item.item_key)"
        :class="resolveItemCardClass(item.item_key)"
        :data-testid="`pick-item-${item.item_key}`"
        @click="handleTapItem(item)"
      >
        <ThinkPlayVisual
          size="md"
          :alt-text="item.label"
          :fallback="item.fallback"
          :image-asset-key="item.image_asset_key"
          :item-key="item.item_key"
        />

        <div class="w-full flex items-center justify-between gap-2 pt-1">
          <span class="font-heading text-lg font-bold leading-snug">
            {{ item.label }}
          </span>
          <UIcon
            aria-hidden="true"
            class="w-6 h-6 text-success-700 shrink-0"
            name="i-lucide-check-circle-2"
            v-if="pickedTargetKeys.includes(item.item_key)"
          />
          <UIcon
            aria-hidden="true"
            class="w-6 h-6 text-retry-700 shrink-0"
            name="i-lucide-lightbulb"
            v-else-if="retryItemKey === item.item_key"
          />
        </div>
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type { ThinkPlayItem } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import ThinkPlayVisual from "~/components/curriculum/think-play/think-play-visual.vue";

  const props = defineProps<{
    activityKey: string;
    items: readonly ThinkPlayItem[];
  }>();

  const emit = defineEmits<{
    "step-correct": [item: ThinkPlayItem];
    "gentle-retry": [item: ThinkPlayItem];
    solved: [];
  }>();

  const pickedTargetKeys = ref<string[]>([]);
  const retryItemKey = ref<string | null>(null);
  const hasSolved = ref<boolean>(false);

  const targetItems = computed<readonly ThinkPlayItem[]>(() =>
    props.items.filter((item) => item.is_target === true)
  );

  watch(
    () => props.activityKey,
    () => {
      pickedTargetKeys.value = [];
      retryItemKey.value = null;
      hasSolved.value = false;
    }
  );

  function resolveItemCardClass(itemKey: string): string {
    if (pickedTargetKeys.value.includes(itemKey)) {
      return "bg-success-50 border-success-400 text-surface-900";
    }
    if (retryItemKey.value === itemKey) {
      return "bg-retry-50 border-retry-400 text-retry-900";
    }
    return "bg-surface-0 border-surface-200 text-surface-800";
  }

  function handleTapItem(item: ThinkPlayItem): void {
    if (hasSolved.value) {
      return;
    }
    if (item.is_target !== true) {
      retryItemKey.value = item.item_key;
      emit("gentle-retry", item);
      return;
    }

    retryItemKey.value = null;
    if (!pickedTargetKeys.value.includes(item.item_key)) {
      pickedTargetKeys.value = [...pickedTargetKeys.value, item.item_key];
    }
    emit("step-correct", item);

    if (
      targetItems.value.length > 0 &&
      targetItems.value.every((target) =>
        pickedTargetKeys.value.includes(target.item_key)
      )
    ) {
      hasSolved.value = true;
      emit("solved");
    }
  }
</script>

