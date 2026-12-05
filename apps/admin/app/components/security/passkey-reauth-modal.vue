<template>
  <div
    aria-labelledby="admin-passkey-reauth-title"
    aria-modal="true"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-950/60 backdrop-blur-sm"
    role="dialog"
    v-if="open"
  >
    <div
      class="w-full max-w-md bg-white dark:bg-surface-900 rounded-3xl border-4 border-surface-200 dark:border-surface-700 p-6 shadow-2xl space-y-4"
    >
      <div class="flex items-center justify-between gap-2">
        <h3
          class="text-lg font-bold font-heading text-surface-900 dark:text-surface-100"
          id="admin-passkey-reauth-title"
        >
          Xác thực lại thao tác Passkey
        </h3>
        <button
          aria-label="Đóng hộp thoại xác thực"
          class="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800"
          type="button"
          @click="emit('close')"
        >
          <UIcon class="w-5 h-5" name="i-lucide-x" />
        </button>
      </div>

      <p class="text-sm text-surface-600 dark:text-surface-300">
        Vui lòng xác thực lại bằng mật khẩu hoặc mã TOTP 6 số để thêm/xoá Passkey
        quản trị.
      </p>

      <form class="space-y-4" @submit.prevent="emit('submit')">
        <div>
          <label
            class="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1"
            for="adminPasskeyReauthPassword"
          >
            Mật khẩu quản trị
          </label>
          <input
            autocomplete="current-password"
            class="w-full min-h-11 px-3.5 py-2 rounded-2xl border-2 border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-base text-surface-900 dark:text-surface-100"
            id="adminPasskeyReauthPassword"
            type="password"
            :value="password"
            @input="emit('update:password', ($event.target as HTMLInputElement).value)"
          >
        </div>

        <div v-if="isMfaEnabled">
          <label
            class="block text-sm font-bold text-surface-700 dark:text-surface-300 mb-1"
            for="adminPasskeyReauthTotp"
          >
            Hoặc mã TOTP 6 số
          </label>
          <input
            autocomplete="one-time-code"
            class="w-full min-h-11 px-3.5 py-2 rounded-2xl border-2 border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-base font-mono tracking-widest text-surface-900 dark:text-surface-100"
            id="adminPasskeyReauthTotp"
            inputmode="numeric"
            maxlength="6"
            placeholder="123456"
            type="text"
            :value="totp"
            @input="emit('update:totp', ($event.target as HTMLInputElement).value.trim())"
          >
        </div>

        <p
          class="text-sm font-semibold text-danger-600 dark:text-danger-400"
          v-if="errorMessage"
        >
          {{ errorMessage }}
        </p>

        <div class="flex justify-end gap-3 pt-2">
          <button
            class="min-h-11 px-4 py-2 rounded-2xl border-2 border-surface-200 dark:border-surface-700 text-sm font-bold text-surface-700 dark:text-surface-200"
            type="button"
            @click="emit('close')"
          >
            Huỷ
          </button>
          <button
            class="min-h-11 px-5 py-2 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold font-heading disabled:opacity-50"
            type="submit"
            :disabled="isBusy || (!password.trim() && totp.length !== 6)"
          >
            {{ isBusy ? "Đang xác thực..." : "Xác nhận & Tiếp tục" }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script lang="ts" setup>
  defineProps<{
    open: boolean;
    password: string;
    totp: string;
    errorMessage: string;
    isMfaEnabled: boolean;
    isBusy: boolean;
  }>();

  const emit = defineEmits<{
    (e: "close" | "submit"): void;
    (e: "update:password" | "update:totp", value: string): void;
  }>();
</script>
