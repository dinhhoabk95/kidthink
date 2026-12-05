<template>
  <div
    class="inline-flex items-center gap-2 rounded-full border-2 border-danger-300 bg-white px-3 py-1 shadow-sm"
    data-testid="sensor-active-indicator"
    role="status"
    v-if="activeKinds.length > 0"
  >
    <span aria-hidden="true" class="h-3 w-3 animate-pulse rounded-full bg-danger-600" />
    <span class="font-bold text-base text-danger-800">
      {{ label }} đang bật
    </span>
    <button
      class="min-h-16 min-w-16 rounded-full bg-danger-600 px-4 font-bold text-base text-white"
      data-testid="sensor-indicator-stop"
      type="button"
      @click="stopAll"
    >
      Tắt ngay
    </button>
  </div>
</template>

<script lang="ts" setup >
import { computed } from "vue";
import { useSensorConsent } from "~/composables/use-sensor-consent";
import { SENSOR_LABELS, type SensorKind } from "~/utils/sensor-consent";

/**
 * Dấu hiệu cho người lớn khi camera/micro đang chạy, kèm nút tắt ngay
 * (`child-safety-privacy`, "Dấu hiệu đang dùng cảm biến"). Tắt dừng luồng trước,
 * rồi ghi trạng thái đồng ý về "tắt"; hoạt động tự chuyển sang kênh thay thế.
 */
const sensors = useSensorConsent();
const activeKinds = sensors.activeKinds;

const label = computed(() =>
  activeKinds.value.map((kind: SensorKind) => SENSOR_LABELS[kind].title).join(" và ")
);

function stopAll(): void {
  for (const kind of [...activeKinds.value]) {
    sensors.disable(kind);
  }
}
</script>
