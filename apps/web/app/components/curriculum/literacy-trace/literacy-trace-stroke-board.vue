<template>
  <div class="space-y-4" data-testid="literacy-trace-stroke-board">
    <div class="flex flex-wrap items-center justify-between gap-2 text-base font-bold text-surface-700">
      <span data-testid="stroke-direction">
        {{ currentStroke ? currentStroke.direction_vi : "Bé đã tô xong các nét!" }}
      </span>
      <span class="tabular-nums text-brand-700" data-testid="stroke-progress">
        Nét {{ Math.min(strokeIndex + 1, strokes.length) }} / {{ strokes.length }}
      </span>
    </div>

    <!-- Ô ly dẫn hướng: chạm/kéo bằng Pointer Events -->
    <svg
      class="w-full max-w-xl mx-auto rounded-3xl border-4 border-brand-200 bg-surface-0 select-none"
      data-testid="stroke-board-svg"
      role="img"
      style="touch-action: none"
      ref="svgRef"
      :aria-label="`Ô ly ${guide.cols} cột ${guide.rows} hàng để tô nét`"
      :viewBox="`0 0 ${guide.cols * CELL} ${guide.rows * CELL}`"
      @pointercancel="handlePointerCancel"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <title>{{ `Ô ly ${guide.cols} cột ${guide.rows} hàng` }}</title>
      <!-- Dòng kẻ ngang (đậm) và đường giữa ô (nét đứt) -->
      <template v-for="row in guide.rows + 1" :key="`h-${row}`">
        <line
          class="stroke-brand-300"
          stroke-width="2"
          :x1="0"
          :x2="guide.cols * CELL"
          :y1="(row - 1) * CELL"
          :y2="(row - 1) * CELL"
        />
        <line
          class="stroke-surface-300"
          stroke-dasharray="6 8"
          stroke-width="1.5"
          v-if="row <= guide.rows"
          :x1="0"
          :x2="guide.cols * CELL"
          :y1="(row - 0.5) * CELL"
          :y2="(row - 0.5) * CELL"
        />
      </template>
      <line
        class="stroke-surface-200"
        stroke-width="1"
        v-for="col in guide.cols + 1"
        :key="`v-${col}`"
        :x1="(col - 1) * CELL"
        :x2="(col - 1) * CELL"
        :y1="0"
        :y2="guide.rows * CELL"
      />

      <!-- Nét mẫu: đã tô xong (đặc) / sắp tô (đứt) -->
      <polyline
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
        v-for="(stroke, idx) in strokes"
        :key="stroke.stroke_key"
        :class="idx < strokeIndex ? 'stroke-success-500' : 'stroke-brand-300'"
        :data-testid="`stroke-guide-${stroke.stroke_key}`"
        :points="toSvgPoints(stroke.points)"
        :stroke-dasharray="idx < strokeIndex ? undefined : '4 14'"
        :stroke-width="idx < strokeIndex ? 16 : 12"
      />

      <!-- Chấm bắt đầu + mũi tên chiều tô của nét hiện tại -->
      <template v-if="currentStroke">
        <polygon
          class="fill-brand-600"
          data-testid="stroke-arrow"
          :points="arrowPoints"
        />
        <circle
          class="fill-success-500 stroke-success-700"
          data-testid="stroke-start-dot"
          r="16"
          stroke-width="4"
          :cx="startPoint.x * CELL"
          :cy="startPoint.y * CELL"
        />
      </template>

      <!-- Nét bé đang tô -->
      <polyline
        class="stroke-cta-600"
        data-testid="stroke-user-path"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="10"
        v-if="userPath.length > 1"
        :points="toSvgPoints(userPath)"
      />
    </svg>

    <div class="flex flex-wrap items-center justify-center gap-4" v-if="showAssist">
      <button
        class="min-h-16 min-w-16 px-6 py-3 rounded-2xl border-[3px] border-brand-700 bg-brand-600 text-surface-0 font-heading text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2.5 shadow-sm transition-transform duration-150 active:translate-y-1 cursor-pointer"
        data-testid="stroke-assist-btn"
        type="button"
        @click="handleAssist"
      >
        <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-hand-heart" />
        <span>Cùng tô mẫu</span>
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type {
    LiteracyTraceGuide,
    LiteracyTraceStroke,
    TracePoint,
  } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";
  import {
    type CellPoint,
    MIN_STROKE_ATTEMPT_LENGTH,
    matchStrokeCheckpoints,
    pathLength,
  } from "~/utils/stroke-trace";
  import { clientToViewBox } from "~/utils/svg-pointer";

  const CELL = 80;
  const ASSIST_AFTER_ATTEMPTS = 3;
  const ARROW_SIZE = 22;

  const props = defineProps<{
    activityKey: string;
    guide: LiteracyTraceGuide;
    strokes: readonly LiteracyTraceStroke[];
  }>();

  const emit = defineEmits<{
    "step-correct": [stroke: LiteracyTraceStroke];
    "gentle-retry": [stroke: LiteracyTraceStroke];
    assist: [stroke: LiteracyTraceStroke];
    solved: [];
  }>();

  const svgRef = ref<SVGSVGElement | null>(null);
  const strokeIndex = ref<number>(0);
  const failedAttempts = ref<number>(0);
  const userPath = ref<CellPoint[]>([]);
  const isDrawing = ref<boolean>(false);
  const activePointerId = ref<number | null>(null);

  const currentStroke = computed<LiteracyTraceStroke | undefined>(
    () => props.strokes[strokeIndex.value]
  );

  const startPoint = computed<TracePoint>(
    () => currentStroke.value?.points[0] ?? { x: 0, y: 0 }
  );

  const showAssist = computed<boolean>(
    () =>
      currentStroke.value !== undefined &&
      failedAttempts.value >= ASSIST_AFTER_ATTEMPTS
  );

  // Mũi tên nhỏ đặt cuối đoạn đầu tiên để chỉ chiều tô chuẩn.
  const arrowPoints = computed<string>(() => {
    const points = currentStroke.value?.points ?? [];
    const from = points[0];
    const to = points[1];
    if (!(from && to)) {
      return "";
    }
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const reach = Math.min(length, 0.7) * CELL;
    const tipX = from.x * CELL + Math.cos(angle) * reach;
    const tipY = from.y * CELL + Math.sin(angle) * reach;
    const wing = (offset: number): string =>
      `${tipX - Math.cos(angle + offset) * ARROW_SIZE},${tipY - Math.sin(angle + offset) * ARROW_SIZE}`;
    return `${tipX},${tipY} ${wing(0.5)} ${wing(-0.5)}`;
  });

  watch(
    () => props.activityKey,
    () => {
      strokeIndex.value = 0;
      failedAttempts.value = 0;
      userPath.value = [];
      isDrawing.value = false;
      activePointerId.value = null;
    }
  );

  function toSvgPoints(points: readonly CellPoint[]): string {
    return points.map((p) => `${p.x * CELL},${p.y * CELL}`).join(" ");
  }

  // Toạ độ màn hình -> đơn vị ô qua getScreenCTM (fallback: client = viewBox px).
  function toCellPoint(event: PointerEvent): CellPoint {
    const point = clientToViewBox(svgRef.value, event.clientX, event.clientY);
    return { x: point.x / CELL, y: point.y / CELL };
  }

  function resetGesture(): void {
    isDrawing.value = false;
    activePointerId.value = null;
    userPath.value = [];
  }

  function handlePointerDown(event: PointerEvent): void {
    // Chỉ nhận con trỏ chính; ngón thứ hai / lòng bàn tay khi đang tô bị bỏ qua.
    if (!currentStroke.value || isDrawing.value || !event.isPrimary) {
      return;
    }
    isDrawing.value = true;
    activePointerId.value = event.pointerId;
    userPath.value = [toCellPoint(event)];
    const target = event.currentTarget;
    if (
      target instanceof Element &&
      typeof target.setPointerCapture === "function"
    ) {
      try {
        target.setPointerCapture(event.pointerId);
      } catch {
        // Con trỏ đã hết hiệu lực: bỏ qua, nét vẫn tô được.
      }
    }
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!isDrawing.value || event.pointerId !== activePointerId.value) {
      return;
    }
    userPath.value = [...userPath.value, toCellPoint(event)];
  }

  function handlePointerUp(event: PointerEvent): void {
    const stroke = currentStroke.value;
    if (
      !(isDrawing.value && stroke) ||
      event.pointerId !== activePointerId.value
    ) {
      return;
    }
    const path = userPath.value;
    resetGesture();
    if (pathLength(path) < MIN_STROKE_ATTEMPT_LENGTH) {
      return;
    }
    if (matchStrokeCheckpoints(path, stroke.points).completed) {
      if (advanceStroke()) {
        emit("solved");
      } else {
        emit("step-correct", stroke);
      }
      return;
    }
    failedAttempts.value += 1;
    emit("gentle-retry", stroke);
  }

  // Hệ thống huỷ cử chỉ (cuộn, cuộc gọi...): không chấm điểm, không tính lượt hỏng.
  function handlePointerCancel(event: PointerEvent): void {
    if (event.pointerId !== activePointerId.value) {
      return;
    }
    resetGesture();
  }

  function handleAssist(): void {
    const stroke = currentStroke.value;
    if (!stroke) {
      return;
    }
    if (advanceStroke()) {
      emit("solved");
    } else {
      emit("assist", stroke);
    }
  }

  /** Sang nét kế tiếp; trả true nếu vừa xong nét cuối. */
  function advanceStroke(): boolean {
    strokeIndex.value += 1;
    failedAttempts.value = 0;
    userPath.value = [];
    return strokeIndex.value >= props.strokes.length;
  }
</script>
