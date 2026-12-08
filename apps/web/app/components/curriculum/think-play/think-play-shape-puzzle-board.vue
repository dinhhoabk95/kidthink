<template>
  <div class="space-y-6" data-testid="think-play-shape-puzzle-board">
    <div class="flex items-center justify-between gap-2 text-base font-bold text-surface-700">
      <span>Chạm một mảnh rồi chạm chỗ bóng khớp với mảnh đó</span>
      <span class="tabular-nums text-brand-700" data-testid="puzzle-progress">
        Đã ghép {{ placedKeys.length }} / {{ items.length }}
      </span>
    </div>

    <!-- Các chỗ bóng (silhouette SVG) -->
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      <button
        class="min-h-16 min-w-16 rounded-3xl border-4 p-2 flex items-center justify-center transition-transform duration-150 active:translate-y-1 cursor-pointer"
        type="button"
        v-for="slot in items"
        :key="slot.item_key"
        :aria-label="
          placedKeys.includes(slot.item_key)
            ? `${slot.label} đã ghép`
            : `Chỗ bóng của ${slot.label}`
        "
        :class="resolveSlotClass(slot.item_key)"
        :data-testid="`puzzle-slot-${slot.item_key}`"
        :disabled="placedKeys.includes(slot.item_key)"
        @click="handleTapSlot(slot)"
      >
        <ThinkPlayVisual
          size="md"
          :alt-text="slot.label"
          :fallback="slot.fallback"
          :image-asset-key="slot.image_asset_key"
          :item-key="`slot-${slot.item_key}`"
          :show-fallback-label="false"
          :silhouette-only="!placedKeys.includes(slot.item_key)"
        />
      </button>
    </div>

    <div class="space-y-3" v-if="trayItems.length > 0">
      <p class="text-base font-bold text-surface-800">Khay mảnh ghép</p>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        <button
          class="min-h-16 min-w-16 p-3 rounded-3xl border-4 flex flex-col items-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
          type="button"
          v-for="piece in trayItems"
          :key="piece.item_key"
          :aria-pressed="selectedKey === piece.item_key"
          :class="
            selectedKey === piece.item_key
              ? 'bg-brand-50 border-brand-500 text-brand-900'
              : 'bg-surface-0 border-surface-200 text-surface-800'
          "
          :data-testid="`puzzle-piece-${piece.item_key}`"
          @click="handleTapPiece(piece)"
        >
          <ThinkPlayVisual
            size="sm"
            :alt-text="piece.label"
            :fallback="piece.fallback"
            :image-asset-key="piece.image_asset_key"
            :item-key="piece.item_key"
            :show-fallback-label="false"
          />
          <span class="font-heading text-base font-bold text-center leading-snug">
            {{ piece.label }}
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
  const retrySlotKey = ref<string | null>(null);
  const placedKeys = ref<string[]>([]);

  const shuffledPieces = computed<readonly ThinkPlayItem[]>(() =>
    seededShuffle(props.items, props.activityKey)
  );

  const trayItems = computed<readonly ThinkPlayItem[]>(() =>
    shuffledPieces.value.filter((item) => !placedKeys.value.includes(item.item_key))
  );

  watch(
    () => props.activityKey,
    () => {
      selectedKey.value = null;
      retrySlotKey.value = null;
      placedKeys.value = [];
    }
  );

  function resolveSlotClass(itemKey: string): string {
    if (placedKeys.value.includes(itemKey)) {
      return "bg-success-50 border-success-400";
    }
    if (retrySlotKey.value === itemKey) {
      return "bg-retry-50 border-retry-400";
    }
    return "bg-surface-50 border-dashed border-surface-300";
  }

  function handleTapPiece(piece: ThinkPlayItem): void {
    retrySlotKey.value = null;
    selectedKey.value = selectedKey.value === piece.item_key ? null : piece.item_key;
  }

  function handleTapSlot(slot: ThinkPlayItem): void {
    if (selectedKey.value === null) {
      return;
    }
    const piece = props.items.find((item) => item.item_key === selectedKey.value);
    if (!piece) {
      return;
    }
    if (piece.item_key !== slot.item_key) {
      retrySlotKey.value = slot.item_key;
      selectedKey.value = null;
      emit("gentle-retry", piece);
      return;
    }
    retrySlotKey.value = null;
    selectedKey.value = null;
    placedKeys.value = [...placedKeys.value, piece.item_key];
    emit("step-correct", piece);
    if (placedKeys.value.length >= props.items.length) {
      emit("solved");
    }
  }
</script>

