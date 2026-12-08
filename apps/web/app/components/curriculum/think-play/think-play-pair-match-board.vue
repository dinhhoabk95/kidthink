<template>
  <div class="space-y-4" data-testid="think-play-pair-match-board">
    <div class="flex items-center justify-between gap-2 text-base font-bold text-surface-700">
      <span>Chạm lần lượt 2 thẻ tương ứng để ghép đôi</span>
      <span class="tabular-nums text-brand-700" data-testid="pair-match-progress">
        Đã ghép {{ Math.floor(matchedKeys.length / 2) }} / {{ totalPairs }} cặp
      </span>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <button
        class="min-h-16 min-w-16 p-4 rounded-3xl border-4 text-left flex items-center gap-4 transition-transform duration-150 active:translate-y-1 cursor-pointer"
        type="button"
        v-for="item in shuffledItems"
        :key="item.item_key"
        :aria-pressed="isCardSelected(item.item_key)"
        :class="resolveCardClass(item.item_key)"
        :data-testid="`pair-item-${item.item_key}`"
        :disabled="matchedKeys.includes(item.item_key)"
        @click="handleTapCard(item)"
      >
        <ThinkPlayVisual
          size="sm"
          :alt-text="item.label"
          :fallback="item.fallback"
          :image-asset-key="item.image_asset_key"
          :item-key="item.item_key"
          :show-fallback-label="false"
        />

        <div class="flex-1 min-w-0 space-y-0.5">
          <p class="font-heading text-lg font-bold leading-snug">
            {{ item.label }}
          </p>
          <p class="text-sm font-semibold text-surface-600">
            {{ resolveStatusLabel(item.item_key) }}
          </p>
        </div>

        <UIcon
          aria-hidden="true"
          class="w-6 h-6 text-success-700 shrink-0"
          name="i-lucide-link-2"
          v-if="matchedKeys.includes(item.item_key)"
        />
        <UIcon
          aria-hidden="true"
          class="w-6 h-6 text-brand-700 shrink-0"
          name="i-lucide-hand"
          v-else-if="selectedKey === item.item_key"
        />
        <UIcon
          aria-hidden="true"
          class="w-6 h-6 text-retry-700 shrink-0"
          name="i-lucide-lightbulb"
          v-else-if="retryKeys.includes(item.item_key)"
        />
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

  const selectedKey = ref<string | null>(null);
  const matchedKeys = ref<string[]>([]);
  const retryKeys = ref<string[]>([]);

  const totalPairs = computed<number>(() =>
    Math.max(1, Math.floor(props.items.length / 2))
  );

  // Bố cục tất định, không để mỗi hàng (2 thẻ) là một cặp đúng.
  function revealsRowPairs(arranged: readonly ThinkPlayItem[]): boolean {
    for (let i = 0; i + 1 < arranged.length; i += 2) {
      const left = arranged[i];
      const right = arranged[i + 1];
      if (left && right && areItemsMatched(left, right)) {
        return true;
      }
    }
    return false;
  }

  const shuffledItems = computed<readonly ThinkPlayItem[]>(() =>
    seededShuffle(props.items, props.activityKey, {
      isRevealing: revealsRowPairs,
    })
  );

  watch(
    () => props.activityKey,
    () => {
      selectedKey.value = null;
      matchedKeys.value = [];
      retryKeys.value = [];
    }
  );

  function isCardSelected(itemKey: string): boolean {
    return selectedKey.value === itemKey;
  }

  function resolveStatusLabel(itemKey: string): string {
    if (matchedKeys.value.includes(itemKey)) {
      return "Đã ghép đúng cặp";
    }
    if (selectedKey.value === itemKey) {
      return "Đang chọn — chạm thẻ ghép đôi";
    }
    if (retryKeys.value.includes(itemKey)) {
      return "Thử ghép cặp khác nhé";
    }
    return "Chạm để chọn";
  }

  function resolveCardClass(itemKey: string): string {
    if (matchedKeys.value.includes(itemKey)) {
      return "bg-success-50 border-success-400 text-surface-900";
    }
    if (selectedKey.value === itemKey) {
      return "bg-brand-50 border-brand-500 text-brand-900";
    }
    if (retryKeys.value.includes(itemKey)) {
      return "bg-retry-50 border-retry-400 text-retry-900";
    }
    return "bg-surface-0 border-surface-200 text-surface-800";
  }

  function areItemsMatched(first: ThinkPlayItem, second: ThinkPlayItem): boolean {
    return (
      first.match_key === second.item_key || second.match_key === first.item_key
    );
  }

  function handleTapCard(item: ThinkPlayItem): void {
    if (matchedKeys.value.includes(item.item_key)) {
      return;
    }

    retryKeys.value = [];

    if (selectedKey.value === null) {
      selectedKey.value = item.item_key;
      return;
    }

    if (selectedKey.value === item.item_key) {
      selectedKey.value = null;
      return;
    }

    const firstItem = props.items.find(
      (candidate) => candidate.item_key === selectedKey.value
    );
    if (!firstItem) {
      selectedKey.value = item.item_key;
      return;
    }

    if (areItemsMatched(firstItem, item)) {
      const updated = [...matchedKeys.value, firstItem.item_key, item.item_key];
      matchedKeys.value = updated;
      selectedKey.value = null;
      emit("step-correct", item);

      if (updated.length >= props.items.length) {
        emit("solved");
      }
      return;
    }

    retryKeys.value = [firstItem.item_key, item.item_key];
    selectedKey.value = null;
    emit("gentle-retry", item);
  }
</script>

