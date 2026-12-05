<template>
  <section
    class="space-y-4 rounded-2xl border-2 border-surface-200 bg-white p-5 md:p-6"
    data-testid="sensor-consent-card"
  >
    <div class="space-y-1">
      <h2 class="font-bold font-heading text-lg text-surface-900">
        Camera và micro của bé
      </h2>
      <p class="text-base text-surface-600">
        Mặc định tắt. Chỉ bật khi bạn đồng ý. Hình ảnh và âm thanh được xử lý
        ngay trên thiết bị này, không gửi đi, không lưu lại. Bạn có thể tắt bất
        cứ lúc nào, và mọi trò chơi vẫn chơi được khi tắt.
      </p>
    </div>

    <ul class="space-y-3">
      <li
        class="flex flex-col gap-3 rounded-xl border border-surface-200 bg-surface-50 p-4 sm:flex-row sm:items-center sm:justify-between"
        v-for="kind in SENSOR_KINDS"
        :key="kind"
        :data-testid="`sensor-row-${kind}`"
      >
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-semibold text-base text-surface-900">
              {{ SENSOR_LABELS[kind].title }}
            </span>
            <span
              class="rounded-full px-3 py-1 font-bold text-sm"
              :class="
                consent[kind]
                  ? 'bg-success-100 text-success-800'
                  : 'bg-surface-200 text-surface-700'
              "
              :data-testid="`sensor-status-${kind}`"
            >
              {{ consent[kind] ? "Đang bật" : "Đang tắt" }}
            </span>
          </div>
          <p class="text-base text-surface-600">
            {{ SENSOR_LABELS[kind].description }}
          </p>
          <p
            class="font-semibold text-base text-warning-800"
            role="status"
            v-if="consent[kind] && outcome[kind] === 'denied'"
            :data-testid="`sensor-denied-${kind}`"
          >
            Trình duyệt chưa cho phép. Các trò chơi sẽ tự chuyển sang cách chơi
            không cần {{ SENSOR_LABELS[kind].title.toLowerCase() }}.
          </p>
        </div>

        <button
          class="min-h-11 shrink-0 rounded-xl px-5 py-2 font-semibold text-sm transition-colors"
          type="button"
          :aria-pressed="consent[kind]"
          :class="
            consent[kind]
              ? 'border border-danger-300 bg-white text-danger-700 hover:bg-danger-50'
              : 'bg-brand-600 text-white hover:bg-brand-700'
          "
          :data-testid="`sensor-toggle-${kind}`"
          @click="toggle(kind)"
        >
          {{
            consent[kind]
              ? `Tắt ${SENSOR_LABELS[kind].title.toLowerCase()}`
              : `Bật ${SENSOR_LABELS[kind].title.toLowerCase()}`
          }}
        </button>
      </li>
    </ul>

    <ParentGateModal
      client-only
      v-if="pendingKind"
      :require-fresh="true"
      @cancel="pendingKind = null"
      @verified="confirmEnable"
    />
  </section>
</template>

<script lang="ts" setup >
import { onMounted, reactive, ref } from "vue";
import ParentGateModal from "~/components/parent-gate-modal.vue";
import { useSensorConsent } from "~/composables/use-sensor-consent";
import {
  SENSOR_KINDS,
  SENSOR_LABELS,
  type SensorKind,
} from "~/utils/sensor-consent";
import type { SensorPermissionResult } from "~/utils/sensor-permission";

const sensors = useSensorConsent();
const consent = sensors.consent;
const pendingKind = ref<SensorKind | null>(null);
const outcome = reactive<Record<SensorKind, SensorPermissionResult | null>>({
  camera: null,
  microphone: null,
});

onMounted(() => {
  sensors.load();
});

function toggle(kind: SensorKind): void {
  if (consent.value[kind]) {
    // Tắt luôn có hiệu lực ngay, không cần cổng phụ huynh.
    sensors.disable(kind);
    outcome[kind] = null;
    return;
  }
  // Bật phải qua cổng phụ huynh.
  pendingKind.value = kind;
}

async function confirmEnable(): Promise<void> {
  const kind = pendingKind.value;
  pendingKind.value = null;
  if (!kind) {
    return;
  }
  outcome[kind] = await sensors.enable(kind);
}
</script>
