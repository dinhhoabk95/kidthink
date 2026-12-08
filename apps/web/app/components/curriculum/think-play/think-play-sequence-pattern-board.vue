<template>
  <div class="space-y-6" data-testid="think-play-sequence-pattern-board">
    <div class="flex items-center justify-between gap-2 text-base font-bold text-surface-700">
      <span>Chạm lần lượt từng thẻ theo đúng thứ tự</span>
      <span class="tabular-nums text-brand-700" data-testid="sequence-progress">
        Đã xếp {{ placedCount }} / {{ orderedItems.length }}
      </span>
    </div>

    <!-- Các ô thứ tự (không phạt, không đếm ngược) -->
    <ol class="flex flex-wrap gap-3" data-testid="sequence-slots">
      <li
        class="min-h-16 min-w-16 px-3 py-2 rounded-2xl border-4 flex items-center justify-center gap-2"
        v-for="(item, slotIndex) in orderedItems"
        :key="item.item_key"
        :class="
          slotIndex < placedCount
            ? 'bg-success-50 border-success-400 text-surface-900'
            : 'bg-surface-100 border-dashed border-surface-300 text-surface-500'
        "
        :data-testid="`sequence-slot-${slotIndex + 1}`"
      >
        <template v-if="slotIndex < placedCount">
          <span aria-hidden="true" class="fallback-symbol text-2xl">
            {{ item.fallback.symbol }}
          </span>
          <span class="font-heading text-base font-bold">{{ item.label }}</span>
        </template>
        <span class="font-heading text-lg font-bold tabular-nums" v-else>
          {{ slotIndex + 1 }}
        </span>
      </li>
    </ol>

    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      <button
        class="min-h-16 min-w-16 p-4 rounded-3xl border-4 flex flex-col items-center gap-3 transition-transform duration-150 active:translate-y-1 cursor-pointer"
        type="button"
        v-for="item in trayItems"
        :key="item.item_key"
        :class="
          retryItemKey === item.item_key
            ? 'bg-retry-50 border-retry-400 text-retry-900'
            : 'bg-surface-0 border-surface-200 text-surface-800'
        "
        :data-testid="`sequence-item-${item.item_key}`"
        @click="handleTapItem(item)"
      >
        <ThinkPlayVisual
          size="sm"
          :alt-text="item.label"
          :fallback="item.fallback"
          :image-asset-key="item.image_asset_key"
          :item-key="item.item_key"
          :show-fallback-label="false"
        />
        <span class="font-heading text-base font-bold text-center leading-snug">
          {{ item.label }}
        </span>
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type { ThinkPlayItem } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import ThinkPlayVisual from "~/components/curriculum/think-play/think-play-visual.vue";
  import { seededShuffle } from "~/utils/seeded-shuffle";

  const props = defineProps<{
    activityKey: string;
    items: readonly ThinkPlayItem[];
  }>();

  const emit = defineEmits<{
    "step-correct": [item: ThinkPlayItem];
    "gentle-retry": [item: ThinkPlayItem];
    solved: [];
  }>();

  const placedCount = ref<number>(0);
  const retryItemKey = ref<string | null>(null);

  const orderedItems = computed<readonly ThinkPlayItem[]>(() =>
    [...props.items].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
  );

  // Khay xáo trộn tất định (theo activityKey), không trùng thứ tự đúng hay đảo ngược.
  const shuffledItems = computed<readonly ThinkPlayItem[]>(() =>
    seededShuffle(orderedItems.value, props.activityKey)
  );

  const trayItems = computed<readonly ThinkPlayItem[]>(() => {
    const placedKeys = new Set(
      orderedItems.value
        .slice(0, placedCount.value)
        .map((placed) => placed.item_key)
    );
    return shuffledItems.value.filter((entry) => !placedKeys.has(entry.item_key));
  });

  watch(
    () => props.activityKey,
    () => {
      placedCount.value = 0;
      retryItemKey.value = null;
    }
  );

  function handleTapItem(item: ThinkPlayItem): void {
    const expected = orderedItems.value[placedCount.value];
    if (!expected || expected.item_key !== item.item_key) {
      retryItemKey.value = item.item_key;
      emit("gentle-retry", item);
      return;
    }
    retryItemKey.value = null;
    placedCount.value += 1;
    emit("step-correct", item);
    if (placedCount.value >= orderedItems.value.length) {
      emit("solved");
    }
  }
</script>

<style scoped>
  .fallback-symbol {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
