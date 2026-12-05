<template>
  <section
    class="space-y-4 rounded-2xl border-2 border-surface-200 bg-white p-5 md:p-6"
    data-testid="keepsake-manager"
  >
    <div class="space-y-1">
      <h2 class="font-bold font-heading text-lg text-surface-900">
        Tủ kỷ niệm trên thiết bị này
      </h2>
      <p class="text-base text-surface-600">
        Tranh, bản thu và ảnh do bé tạo chỉ nằm trên thiết bị này. MindKid không
        tải chúng lên máy chủ. Bạn có thể xoá từng mục hoặc xoá toàn bộ.
      </p>
    </div>

    <p
      class="rounded-xl bg-warning-50 p-4 font-semibold text-base text-warning-800"
      data-testid="keepsake-error"
      role="alert"
      v-if="errorMessage"
    >
      {{ errorMessage }}
    </p>

    <p
      class="rounded-xl bg-surface-50 p-4 text-base text-surface-600"
      data-testid="keepsake-empty"
      v-else-if="loaded && items.length === 0"
    >
      Chưa có gì trong tủ kỷ niệm.
    </p>

    <ul class="space-y-2" data-testid="keepsake-list" v-else >
      <li
        class="flex items-center justify-between gap-3 rounded-xl border border-surface-200 bg-surface-50 p-3"
        v-for="item in items"
        :key="item.id"
        :data-testid="`keepsake-item-${item.id}`"
      >
        <span class="min-w-0 text-base text-surface-800">
          {{ KIND_LABELS[item.kind] }} · {{ formatDate(item.createdAt) }} ·
          {{ formatSize(item.sizeBytes) }}
        </span>
        <button
          class="min-h-11 shrink-0 rounded-xl border border-danger-300 bg-white px-4 py-2 font-semibold text-danger-700 text-sm hover:bg-danger-50"
          type="button"
          :data-testid="`keepsake-delete-${item.id}`"
          @click="removeOne(item.id)"
        >
          Xoá
        </button>
      </li>
    </ul>

    <div class="flex flex-wrap items-center gap-3" v-if="items.length > 0">
      <button
        class="min-h-11 rounded-xl border border-danger-300 bg-white px-5 py-2 font-semibold text-danger-700 text-sm hover:bg-danger-50"
        data-testid="keepsake-clear"
        type="button"
        v-if="!confirmingClear"
        @click="confirmingClear = true"
      >
        Xoá toàn bộ tủ kỷ niệm
      </button>
      <template v-else>
        <span class="font-semibold text-base text-danger-800">
          Xoá hết {{ items.length }} mục? Không thể khôi phục.
        </span>
        <button
          class="min-h-11 rounded-xl bg-danger-600 px-5 py-2 font-semibold text-sm text-white hover:bg-danger-700"
          data-testid="keepsake-clear-confirm"
          type="button"
          @click="clearAll"
        >
          Xoá hết
        </button>
        <button
          class="min-h-11 rounded-xl border border-surface-300 bg-white px-5 py-2 font-semibold text-sm text-surface-700"
          data-testid="keepsake-clear-cancel"
          type="button"
          @click="confirmingClear = false"
        >
          Giữ lại
        </button>
      </template>
    </div>
  </section>
</template>

<script lang="ts" setup >
import { onMounted, ref } from "vue";
import { useKeepsakeStore } from "~/composables/use-keepsakes";
import type {
  KeepsakeKind,
  KeepsakeStore,
  KeepsakeSummary,
} from "~/utils/keepsake-store";

const props = defineProps<{ store?: KeepsakeStore }>();

const KIND_LABELS: Readonly<Record<KeepsakeKind, string>> = {
  drawing: "Tranh",
  recording: "Bản thu",
  photo: "Ảnh",
};

const BYTES_PER_KIB = 1024;

const items = ref<readonly KeepsakeSummary[]>([]);
const loaded = ref(false);
const confirmingClear = ref(false);
const errorMessage = ref<string | null>(null);

function activeStore(): KeepsakeStore {
  return props.store ?? useKeepsakeStore();
}

const UNAVAILABLE_MESSAGE =
  "Trình duyệt này không cho mở tủ kỷ niệm (có thể đang ở chế độ riêng tư). Chưa xoá được gì, vui lòng thử lại.";

/** IndexedDB không khả dụng hoặc lỗi: báo cho phụ huynh, không giả vờ đã xoá. */
async function guarded(action: () => Promise<void>): Promise<void> {
  try {
    await action();
    errorMessage.value = null;
  } catch {
    errorMessage.value = UNAVAILABLE_MESSAGE;
  }
}

function refresh(): Promise<void> {
  return guarded(async () => {
    items.value = await activeStore().list();
    loaded.value = true;
  });
}

function removeOne(id: string): Promise<void> {
  return guarded(async () => {
    await activeStore().remove(id);
    items.value = await activeStore().list();
  });
}

function clearAll(): Promise<void> {
  return guarded(async () => {
    await activeStore().removeAll();
    confirmingClear.value = false;
    items.value = await activeStore().list();
  });
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("vi-VN");
}

function formatSize(bytes: number): string {
  return bytes < BYTES_PER_KIB * BYTES_PER_KIB
    ? `${Math.max(1, Math.round(bytes / BYTES_PER_KIB))} KB`
    : `${(bytes / (BYTES_PER_KIB * BYTES_PER_KIB)).toFixed(1)} MB`;
}

onMounted(refresh);
</script>
