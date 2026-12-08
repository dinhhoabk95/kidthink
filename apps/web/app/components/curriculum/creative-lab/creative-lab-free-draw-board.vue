<template>
  <div class="space-y-4" data-testid="creative-lab-free-draw-board">
    <div class="flex flex-wrap items-center gap-3" data-testid="draw-toolbar">
      <button
        class="min-h-16 min-w-16 rounded-full border-4 inline-flex items-center justify-center cursor-pointer transition-transform duration-150 active:translate-y-0.5"
        type="button"
        v-for="token in paletteTokens"
        :key="token"
        :aria-label="`Chọn màu ${PALETTE_LABEL_VI[token]}`"
        :aria-pressed="activeToken === token"
        :class="[
          PALETTE_CLASS_MAP[token].swatch,
          activeToken === token ? 'ring-4 ring-surface-900' : '',
        ]"
        :data-testid="`draw-color-${token}`"
        @click="activeToken = token"
      />

      <span aria-hidden="true" class="w-px h-10 bg-surface-300" />

      <button
        class="min-h-16 min-w-16 rounded-2xl border-4 border-surface-300 bg-surface-0 inline-flex items-center justify-center cursor-pointer"
        type="button"
        v-for="size in brushSizes"
        :key="size"
        :aria-label="`Cỡ bút ${size}`"
        :aria-pressed="activeSize === size"
        :class="activeSize === size ? 'border-surface-900 bg-surface-100' : ''"
        :data-testid="`draw-size-${size}`"
        @click="activeSize = size"
      >
        <span
          class="rounded-full bg-surface-800 block"
          :style="{ width: `${Math.min(size, 28)}px`, height: `${Math.min(size, 28)}px` }"
        />
      </button>

      <button
        class="min-h-16 min-w-16 px-5 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
        data-testid="draw-clear-btn"
        type="button"
        @click="handleClear"
      >
        <UIcon aria-hidden="true" class="w-5 h-5 shrink-0" name="i-lucide-eraser" />
        <span>Xoá hết</span>
      </button>
    </div>

    <svg
      aria-label="Bảng vẽ tự do của bé"
      class="w-full rounded-3xl border-4 border-brand-200 bg-surface-0 select-none"
      data-testid="draw-canvas"
      role="img"
      style="touch-action: none"
      ref="svgRef"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      @pointercancel="handlePointerCancel"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <title>Bảng vẽ tự do của bé</title>
      <text
        class="fallback-symbol"
        dominant-baseline="central"
        font-size="160"
        opacity="0.12"
        text-anchor="middle"
        v-if="backgroundSymbol"
        :x="WIDTH / 2"
        :y="HEIGHT / 2"
      >
        {{ backgroundSymbol }}
      </text>
      <polyline
        data-testid="draw-stroke"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
        v-for="(stroke, idx) in strokes"
        :key="idx"
        :class="PALETTE_CLASS_MAP[stroke.token].stroke"
        :points="stroke.points"
        :stroke-width="stroke.size"
      />
    </svg>
  </div>
</template>

<script lang="ts" setup>
  import type { FallbackPaletteToken } from "@mindkid/curriculum";
  import { ref, watch } from "vue";
  import {
    PALETTE_CLASS_MAP,
    PALETTE_LABEL_VI,
  } from "~/utils/curriculum-palette";
  import { clientToViewBox } from "~/utils/svg-pointer";

  const WIDTH = 600;
  const HEIGHT = 400;

  interface DrawnStroke {
    token: FallbackPaletteToken;
    size: number;
    points: string;
  }

  const props = defineProps<{
    activityKey: string;
    paletteTokens: readonly FallbackPaletteToken[];
    brushSizes: readonly number[];
    backgroundSymbol?: string | undefined;
  }>();

  const svgRef = ref<SVGSVGElement | null>(null);
  const strokes = ref<DrawnStroke[]>([]);
  const isDrawing = ref<boolean>(false);
  const activePointerId = ref<number | null>(null);
  const activeToken = ref<FallbackPaletteToken>(
    props.paletteTokens[0] ?? "sky-blue"
  );
  const activeSize = ref<number>(props.brushSizes[0] ?? 8);

  watch(
    () => props.activityKey,
    () => {
      strokes.value = [];
      isDrawing.value = false;
      activePointerId.value = null;
      activeToken.value = props.paletteTokens[0] ?? "sky-blue";
      activeSize.value = props.brushSizes[0] ?? 8;
    }
  );

  function toCanvasPoint(event: PointerEvent): string {
    const point = clientToViewBox(svgRef.value, event.clientX, event.clientY);
    return `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
  }

  function handlePointerDown(event: PointerEvent): void {
    // Chỉ nhận con trỏ chính; ngón thứ hai / lòng bàn tay khi đang vẽ bị bỏ qua.
    if (isDrawing.value || !event.isPrimary) {
      return;
    }
    isDrawing.value = true;
    activePointerId.value = event.pointerId;
    const point = toCanvasPoint(event);
    // Chạm đơn vẽ thành một chấm nhỏ.
    strokes.value = [
      ...strokes.value,
      {
        token: activeToken.value,
        size: activeSize.value,
        points: `${point} ${point}`,
      },
    ];
    const target = event.currentTarget;
    if (
      target instanceof Element &&
      typeof target.setPointerCapture === "function"
    ) {
      try {
        target.setPointerCapture(event.pointerId);
      } catch {
        // Con trỏ đã hết hiệu lực: bỏ qua, nét vẫn vẽ được.
      }
    }
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!isDrawing.value || event.pointerId !== activePointerId.value) {
      return;
    }
    const last = strokes.value.at(-1);
    if (!last) {
      return;
    }
    last.points = `${last.points} ${toCanvasPoint(event)}`;
  }

  function endGesture(event: PointerEvent): void {
    if (event.pointerId !== activePointerId.value) {
      return;
    }
    isDrawing.value = false;
    activePointerId.value = null;
  }

  function handlePointerUp(event: PointerEvent): void {
    endGesture(event);
  }

  // Cử chỉ bị huỷ: giữ nét đã vẽ, chỉ nhả con trỏ để bé vẽ tiếp được.
  function handlePointerCancel(event: PointerEvent): void {
    endGesture(event);
  }

  function handleClear(): void {
    strokes.value = [];
    isDrawing.value = false;
    activePointerId.value = null;
  }
</script>

<style scoped>
  .fallback-symbol {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
