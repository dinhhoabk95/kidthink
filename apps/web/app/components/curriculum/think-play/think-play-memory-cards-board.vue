<template>
  <div class="space-y-4" data-testid="think-play-memory-cards-board">
    <div class="flex items-center justify-between gap-2 text-base font-bold text-surface-700">
      <span>Lật 2 thẻ để tìm cặp giống nhau</span>
      <span class="tabular-nums text-brand-700" data-testid="memory-progress">
        Đã tìm {{ foundPairIds.length }} / {{ totalPairs }} cặp
      </span>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      <button
        class="min-h-16 min-w-16 p-3 rounded-3xl border-4 flex flex-col items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
        type="button"
        v-for="card in cards"
        :key="card.cardId"
        :aria-label="isFaceUp(card) ? card.item.label : 'Thẻ úp'"
        :class="resolveCardClass(card)"
        :data-face="isFaceUp(card) ? 'up' : 'down'"
        :data-testid="`memory-card-${card.cardId}`"
        :disabled="foundPairIds.includes(card.pairId)"
        @click="handleTapCard(card)"
      >
        <template v-if="isFaceUp(card)">
          <ThinkPlayVisual
            size="sm"
            :alt-text="card.item.label"
            :fallback="card.item.fallback"
            :image-asset-key="card.item.image_asset_key"
            :item-key="card.cardId"
            :show-fallback-label="false"
          />
          <span class="font-heading text-base font-bold text-center leading-snug">
            {{ card.item.label }}
          </span>
        </template>
        <UIcon
          aria-hidden="true"
          class="w-8 h-8 text-brand-600"
          name="i-lucide-help-circle"
          v-else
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

  interface MemoryCard {
    readonly cardId: string;
    readonly pairId: string;
    readonly item: ThinkPlayItem;
  }

  const props = defineProps<{
    activityKey: string;
    items: readonly ThinkPlayItem[];
  }>();

  const emit = defineEmits<{
    "step-correct": [item: ThinkPlayItem];
    "gentle-retry": [item: ThinkPlayItem];
    solved: [];
  }>();

  const flippedIds = ref<string[]>([]);
  const foundPairIds = ref<string[]>([]);

  // Có match_key: mỗi item là một thẻ, cặp = hai item trỏ nhau.
  // Không có match_key: mỗi item nhân đôi thành 2 thẻ giống hệt.
  const orderedCards = computed<readonly MemoryCard[]>(() => {
    const hasPairs = props.items.some((item) => item.match_key !== undefined);
    if (hasPairs) {
      return props.items.map((item) => ({
        cardId: item.item_key,
        pairId: [item.item_key, item.match_key ?? item.item_key]
          .sort()
          .join("+"),
        item,
      }));
    }
    return props.items.flatMap((item) => [
      { cardId: `${item.item_key}-a`, pairId: item.item_key, item },
      { cardId: `${item.item_key}-b`, pairId: item.item_key, item },
    ]);
  });

  // Bố cục tất định, không để các cặp kề nhau hoặc đối xứng gương.
  function revealsPairs(arranged: readonly MemoryCard[]): boolean {
    const last = arranged.length - 1;
    const adjacent = arranged.every(
      (card, i) => arranged[i % 2 === 0 ? i + 1 : i - 1]?.pairId === card.pairId
    );
    const mirrored = arranged.every(
      (card, i) => arranged[last - i]?.pairId === card.pairId
    );
    return adjacent || mirrored;
  }

  const cards = computed<readonly MemoryCard[]>(() =>
    seededShuffle(orderedCards.value, props.activityKey, {
      isRevealing: revealsPairs,
    })
  );

  const totalPairs = computed<number>(() =>
    Math.max(1, Math.floor(cards.value.length / 2))
  );

  watch(
    () => props.activityKey,
    () => {
      flippedIds.value = [];
      foundPairIds.value = [];
    }
  );

  function isFaceUp(card: MemoryCard): boolean {
    return (
      flippedIds.value.includes(card.cardId) ||
      foundPairIds.value.includes(card.pairId)
    );
  }

  function resolveCardClass(card: MemoryCard): string {
    if (foundPairIds.value.includes(card.pairId)) {
      return "bg-success-50 border-success-400 text-surface-900";
    }
    if (flippedIds.value.includes(card.cardId)) {
      return flippedIds.value.length === 2
        ? "bg-retry-50 border-retry-400 text-retry-900"
        : "bg-brand-50 border-brand-500 text-brand-900";
    }
    return "bg-brand-100 border-brand-300 text-brand-800";
  }

  function findCard(cardId: string): MemoryCard | undefined {
    return cards.value.find((card) => card.cardId === cardId);
  }

  function handleTapCard(card: MemoryCard): void {
    if (foundPairIds.value.includes(card.pairId)) {
      return;
    }
    // Hai thẻ sai vẫn mở cho tới lần chạm kế tiếp — không có hẹn giờ úp lại.
    if (flippedIds.value.length >= 2) {
      flippedIds.value = [];
    }
    if (flippedIds.value.includes(card.cardId)) {
      return;
    }
    flippedIds.value = [...flippedIds.value, card.cardId];
    if (flippedIds.value.length < 2) {
      return;
    }

    const first = findCard(flippedIds.value[0] ?? "");
    if (first && first.pairId === card.pairId) {
      foundPairIds.value = [...foundPairIds.value, card.pairId];
      flippedIds.value = [];
      emit("step-correct", card.item);
      if (foundPairIds.value.length >= totalPairs.value) {
        emit("solved");
      }
      return;
    }
    emit("gentle-retry", card.item);
  }
</script>

