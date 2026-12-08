<template>
  <div class="space-y-6" data-testid="literacy-trace-blend-board">
    <p class="text-base font-bold text-surface-700">
      Chạm mảnh để nghe, rồi đặt vào hai ô theo thứ tự
    </p>

    <!-- Hai khe ghép: onset rồi rime -->
    <div class="flex items-center justify-center gap-3" data-testid="blend-slots">
      <button
        class="min-h-24 min-w-24 px-5 rounded-3xl border-4 border-dashed font-heading text-5xl font-bold inline-flex items-center justify-center cursor-pointer disabled:cursor-default"
        type="button"
        v-for="slotIndex in SLOT_INDEXES"
        :key="slotIndex"
        :aria-label="slotLabel(slotIndex)"
        :class="slotClass(slotIndex)"
        :data-testid="`blend-slot-${slotIndex}`"
        :disabled="isSolved"
        @click="handleTapSlot(slotIndex)"
      >
        <span v-if="slots[slotIndex] !== null">{{ pieceText(slots[slotIndex]) }}</span>
        <span class="text-surface-400" v-else>?</span>
      </button>
      <UIcon
        aria-hidden="true"
        class="w-8 h-8 text-success-700"
        name="i-lucide-check-circle-2"
        v-if="isSolved"
      />
    </div>

    <p
      class="text-center font-heading text-3xl font-bold text-success-800"
      data-testid="blend-result"
      v-if="isSolved"
    >
      {{ blend.result }}
    </p>

    <!-- Kho mảnh (xáo trộn tất định) -->
    <div class="flex flex-wrap items-center justify-center gap-4" data-testid="blend-pieces">
      <button
        class="min-h-20 min-w-20 px-5 rounded-3xl border-4 border-brand-300 bg-brand-50 text-brand-900 font-heading text-4xl font-bold inline-flex items-center justify-center transition-transform duration-150 active:translate-y-1 cursor-pointer disabled:opacity-40 disabled:cursor-default"
        type="button"
        v-for="pieceId in shuffledPieceIds"
        :key="pieceId"
        :aria-label="`Mảnh ${pieceText(pieceId)}`"
        :data-testid="`blend-piece-${pieceId}`"
        :disabled="isSolved || slots.includes(pieceId)"
        @click="handleTapPiece(pieceId)"
      >
        {{ pieceText(pieceId) }}
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type {
    LiteracyTraceBlend,
    LiteracyTraceDistractorPart,
  } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import { playCurriculumSound, playSpokenText } from "~/utils/curriculum-sound";
  import { seededShuffle } from "~/utils/seeded-shuffle";

  const SLOT_INDEXES: readonly number[] = [0, 1];

  const props = defineProps<{
    activityKey: string;
    blend: LiteracyTraceBlend;
    distractorParts: readonly LiteracyTraceDistractorPart[];
  }>();

  const emit = defineEmits<{
    "gentle-retry": [];
    solved: [];
  }>();

  // Mảnh 0 = onset, 1 = rime, từ 2 trở đi là mảnh gây nhiễu.
  const slots = ref<(number | null)[]>([null, null]);
  const isSolved = ref<boolean>(false);

  interface BlendPiece {
    readonly text: string;
    readonly spoken: string;
  }

  const pieces = computed<readonly BlendPiece[]>(() => [
    { text: props.blend.onset, spoken: props.blend.spoken_onset },
    { text: props.blend.rime, spoken: props.blend.spoken_rime },
    ...props.distractorParts.map((part) => ({
      text: part.text,
      spoken: part.spoken_text,
    })),
  ]);

  const shuffledPieceIds = computed<readonly number[]>(() =>
    seededShuffle(
      pieces.value.map((_piece, index) => index),
      props.activityKey
    )
  );

  watch(
    () => props.activityKey,
    () => {
      slots.value = [null, null];
      isSolved.value = false;
    }
  );

  function pieceText(pieceId: number | null | undefined): string {
    return pieceId === null || pieceId === undefined
      ? ""
      : (pieces.value[pieceId]?.text ?? "");
  }

  function pieceSpoken(pieceId: number): string {
    return pieces.value[pieceId]?.spoken ?? "";
  }

  function slotLabel(slotIndex: number): string {
    const name = slotIndex === 0 ? "đầu" : "vần";
    const current = slots.value[slotIndex];
    return current === null || current === undefined
      ? `Ô ${name} đang trống`
      : `Ô ${name}: ${pieceText(current)}`;
  }

  function slotClass(slotIndex: number): string {
    if (isSolved.value) {
      return "bg-success-50 border-success-400 text-success-900";
    }
    return slots.value[slotIndex] === null
      ? "bg-surface-50 border-surface-300"
      : "bg-brand-50 border-brand-400 text-brand-900";
  }

  function handleTapPiece(pieceId: number): void {
    if (isSolved.value) {
      return;
    }
    const target = slots.value.indexOf(null);
    if (target < 0) {
      return;
    }
    // Mảnh cuối là sự kiện kết thúc, được đọc ở evaluateSlots (parent phát cue).
    // Mảnh đầu: đọc mảnh; không có giọng vi thì phát tap cue.
    const isLastSlot = target === slots.value.length - 1;
    if (
      !isLastSlot &&
      playSpokenText(pieceSpoken(pieceId), undefined, undefined, {
        cueFallback: false,
      }) === "silent"
    ) {
      playCurriculumSound("tap");
    }
    const next = [...slots.value];
    next[target] = pieceId;
    slots.value = next;
    if (next.every((slot) => slot !== null)) {
      evaluateSlots(next);
    }
  }

  function handleTapSlot(slotIndex: number): void {
    if (isSolved.value || slots.value[slotIndex] === null) {
      return;
    }
    const next = [...slots.value];
    next[slotIndex] = null;
    slots.value = next;
  }

  function evaluateSlots(filled: readonly (number | null)[]): void {
    if (filled[0] === 0 && filled[1] === 1) {
      isSolved.value = true;
      playSpokenText(props.blend.spoken_result, undefined, undefined, {
        cueFallback: false,
      });
      emit("solved");
      return;
    }
    // Sai thứ tự hoặc sai mảnh: đọc mảnh vừa đặt, gợi ý nhẹ rồi trả mảnh về kho.
    const lastPiece = filled[1];
    if (lastPiece !== null && lastPiece !== undefined) {
      playSpokenText(pieceSpoken(lastPiece), undefined, undefined, {
        cueFallback: false,
      });
    }
    slots.value = [null, null];
    emit("gentle-retry");
  }
</script>
