<template>
  <div class="space-y-6" data-testid="think-play-sort-groups-board">
    <div class="flex items-center justify-between gap-2 text-base font-bold text-surface-700">
      <span>Chạm chọn vật rồi chạm giỏ (hoặc kéo thả trực tiếp vào giỏ)</span>
      <span class="tabular-nums text-brand-700" data-testid="sort-groups-progress">
        Đã xếp {{ sortedCount }} / {{ items.length }}
      </span>
    </div>

    <!-- Danh sách các giỏ phân loại (>= 64px) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <button
        class="min-h-16 min-w-16 p-5 rounded-3xl border-4 text-left flex flex-col justify-between gap-4 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
        type="button"
        v-for="(groupName, idx) in groupNames"
        :key="groupName"
        :class="resolveBasketClass(groupName)"
        :data-group="groupName"
        :data-testid="`sort-basket-${idx + 1}`"
        @click="handleTapBasket(groupName)"
        @dragover.prevent
        @drop.prevent="handleDropOnBasket($event, groupName)"
      >
        <div class="w-full flex items-center justify-between gap-2">
          <div class="inline-flex items-center gap-2">
            <UIcon
              aria-hidden="true"
              class="w-6 h-6 text-brand-700 shrink-0"
              name="i-lucide-shopping-basket"
            />
            <span class="font-heading text-xl font-bold text-surface-900">
              {{ groupName }}
            </span>
          </div>
          <span class="px-3 py-1 rounded-full bg-surface-100 text-sm font-bold text-surface-700 tabular-nums">
            {{ getItemsInBasket(groupName).length }}
          </span>
        </div>

        <div
          class="flex flex-wrap gap-2"
          v-if="getItemsInBasket(groupName).length > 0"
        >
          <span
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-0 border-2 border-success-300 text-sm font-bold text-surface-800"
            v-for="placed in getItemsInBasket(groupName)"
            :key="placed.item_key"
          >
            <span aria-hidden="true" class="fallback-symbol">
              {{ placed.fallback.symbol }}
            </span>
            <span>{{ placed.label }}</span>
          </span>
        </div>
        <p class="text-sm font-semibold text-surface-600" v-else>
          Chạm hoặc thả vật thuộc nhóm “{{ groupName }}” vào đây
        </p>
      </button>
    </div>

    <!-- Khay vật chưa phân loại (>= 64px) -->
    <div
      class="space-y-3"
      v-if="unsortedItems.length > 0"
    >
      <p class="text-base font-bold text-surface-800">
        Khay vật cần phân loại
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          class="min-h-16 min-w-16 p-4 rounded-3xl border-4 text-left flex flex-col items-center gap-3 transition-transform duration-150 active:translate-y-1 cursor-pointer"
          draggable="true"
          type="button"
          v-for="item in unsortedItems"
          :key="item.item_key"
          :aria-pressed="selectedItemKey === item.item_key"
          :class="resolveItemClass(item.item_key)"
          :data-testid="`sort-item-${item.item_key}`"
          @click="handleTapItem(item)"
          @dragend="handleDragEnd"
          @dragstart="handleDragStart($event, item)"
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

  const selectedItemKey = ref<string | null>(null);
  const draggedItemKey = ref<string | null>(null);
  const retryBasketGroup = ref<string | null>(null);
  const sortedItemToGroup = ref<Record<string, string>>({});

  const groupNames = computed<readonly string[]>(() => {
    const distinct: string[] = [];
    for (const item of props.items) {
      const grp = item.group?.trim();
      if (grp && !distinct.includes(grp)) {
        distinct.push(grp);
      }
    }
    return distinct;
  });

  const unsortedItems = computed<readonly ThinkPlayItem[]>(() =>
    props.items.filter((item) => !(item.item_key in sortedItemToGroup.value))
  );

  const sortedCount = computed<number>(
    () => Object.keys(sortedItemToGroup.value).length
  );

  watch(
    () => props.activityKey,
    () => {
      selectedItemKey.value = null;
      draggedItemKey.value = null;
      retryBasketGroup.value = null;
      sortedItemToGroup.value = {};
    }
  );

  function getItemsInBasket(groupName: string): readonly ThinkPlayItem[] {
    return props.items.filter(
      (item) => sortedItemToGroup.value[item.item_key] === groupName
    );
  }

  function resolveBasketClass(groupName: string): string {
    if (retryBasketGroup.value === groupName) {
      return "bg-retry-50 border-retry-400 text-retry-900";
    }
    if (selectedItemKey.value !== null || draggedItemKey.value !== null) {
      return "bg-brand-50 border-brand-400 text-surface-900";
    }
    return "bg-surface-50 border-surface-300 text-surface-800";
  }

  function resolveItemClass(itemKey: string): string {
    if (selectedItemKey.value === itemKey) {
      return "bg-brand-50 border-brand-500 text-brand-900";
    }
    return "bg-surface-0 border-surface-200 text-surface-800";
  }

  function handleTapItem(item: ThinkPlayItem): void {
    retryBasketGroup.value = null;
    if (selectedItemKey.value === item.item_key) {
      selectedItemKey.value = null;
      return;
    }
    selectedItemKey.value = item.item_key;
  }

  function handleDragStart(event: DragEvent, item: ThinkPlayItem): void {
    retryBasketGroup.value = null;
    draggedItemKey.value = item.item_key;
    selectedItemKey.value = item.item_key;
    event.dataTransfer?.setData("text/plain", item.item_key);
  }

  function handleDragEnd(): void {
    draggedItemKey.value = null;
  }

  function attemptPlaceIntoBasket(itemKey: string, basketGroup: string): void {
    const candidate = props.items.find((entry) => entry.item_key === itemKey);
    if (!candidate || candidate.item_key in sortedItemToGroup.value) {
      return;
    }

    if (candidate.group?.trim() === basketGroup) {
      retryBasketGroup.value = null;
      selectedItemKey.value = null;
      draggedItemKey.value = null;
      const updated: Record<string, string> = {
        ...sortedItemToGroup.value,
        [candidate.item_key]: basketGroup,
      };
      sortedItemToGroup.value = updated;
      emit("step-correct", candidate);

      if (Object.keys(updated).length >= props.items.length) {
        emit("solved");
      }
      return;
    }

    retryBasketGroup.value = basketGroup;
    selectedItemKey.value = null;
    draggedItemKey.value = null;
    emit("gentle-retry", candidate);
  }

  function handleTapBasket(groupName: string): void {
    if (!selectedItemKey.value) {
      return;
    }
    attemptPlaceIntoBasket(selectedItemKey.value, groupName);
  }

  function handleDropOnBasket(event: DragEvent, groupName: string): void {
    const transferredKey = event.dataTransfer?.getData("text/plain");
    const candidateKey =
      transferredKey && transferredKey.length > 0
        ? transferredKey
        : draggedItemKey.value ?? selectedItemKey.value;
    if (!candidateKey) {
      return;
    }
    attemptPlaceIntoBasket(candidateKey, groupName);
  }
</script>

<style scoped>
  .fallback-symbol {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
