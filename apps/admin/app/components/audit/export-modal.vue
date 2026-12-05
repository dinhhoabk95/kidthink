<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-900/60 backdrop-blur-sm"
    v-if="open"
  >
    <div
      aria-labelledby="audit-export-modal-title"
      aria-modal="true"
      class="w-full max-w-lg bg-white dark:bg-surface-800 rounded-3xl border-4 border-surface-200 dark:border-surface-700 p-6 shadow-2xl space-y-4"
      role="dialog"
    >
      <div class="flex items-center justify-between gap-2">
        <h2
          class="text-lg font-bold text-surface-900 dark:text-white"
          id="audit-export-modal-title"
        >
          Xuất nhật ký kiểm toán CSV
        </h2>
        <button
          aria-label="Đóng hộp thoại xuất CSV"
          class="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-700"
          type="button"
          @click="emit('close')"
        >
          <UIcon class="w-5 h-5" name="i-lucide-x" />
        </button>
      </div>

      <p class="text-sm text-surface-600 dark:text-surface-300">
        Mọi lượt xuất dữ liệu kiểm toán được ghi nhận vào nhật ký (tối đa 5
        lượt/ngày). Bắt buộc nhập lý do tối thiểu 10 ký tự.
      </p>

      <form class="space-y-4" @submit.prevent="emit('submit')">
        <div>
          <label
            class="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1.5"
            for="audit-export-reason"
          >
            Lý do xuất dữ liệu *
          </label>
          <textarea
            class="w-full min-h-24 p-3 text-base rounded-2xl border-2 border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white focus:border-brand-500 focus:outline-none"
            id="audit-export-reason"
            minlength="10"
            placeholder="Ví dụ: Kiểm tra đối soát sự kiện thanh toán định kỳ tháng này..."
            required
            rows="3"
            :value="reason"
            @input="emit('update:reason', ($event.target as HTMLTextAreaElement).value)"
          />
        </div>

        <div>
          <label
            class="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1.5"
            for="audit-export-reauth-password"
          >
            Mật khẩu xác thực lại
            <span v-if="!needsReauth">(nếu chưa xác thực gần đây)</span>
            <span v-else>*</span>
          </label>
          <input
            autocomplete="current-password"
            class="w-full min-h-11 px-3.5 py-2.5 text-base rounded-2xl border-2 border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white focus:border-brand-500 focus:outline-none"
            id="audit-export-reauth-password"
            placeholder="Nhập mật khẩu quản trị viên..."
            type="password"
            :required="needsReauth"
            :value="reauthPassword"
            @input="emit('update:reauthPassword', ($event.target as HTMLInputElement).value)"
          >
        </div>

        <p
          class="text-sm text-danger-600 dark:text-danger-400 font-semibold"
          role="alert"
          v-if="errorMessage"
        >
          {{ errorMessage }}
        </p>

        <div class="flex items-center justify-end gap-3 pt-2">
          <button
            class="min-h-11 min-w-11 px-4 py-2.5 rounded-2xl text-surface-700 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-700 font-semibold text-sm inline-flex items-center justify-center"
            type="button"
            @click="emit('close')"
          >
            Huỷ
          </button>
          <button
            class="min-h-11 min-w-11 px-5 py-2.5 rounded-2xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center"
            type="submit"
            :disabled="isExporting || reason.trim().length < 10 || (needsReauth && !reauthPassword.trim())"
          >
            {{ isExporting ? "Đang tải..." : "Xác nhận & Tải CSV" }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script lang="ts" setup>
  defineProps<{
    open: boolean;
    reason: string;
    reauthPassword: string;
    needsReauth: boolean;
    errorMessage: string;
    isExporting: boolean;
  }>();

  const emit = defineEmits<{
    (e: "close" | "submit"): void;
    (e: "update:reason" | "update:reauthPassword", value: string): void;
  }>();
</script>
