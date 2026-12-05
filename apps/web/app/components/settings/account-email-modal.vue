<template>
  <div
    aria-labelledby="email-modal-title"
    aria-modal="true"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    data-testid="email-modal"
    role="dialog"
    v-if="open"
  >
    <div
      class="w-full max-w-md space-y-4 rounded-2xl border border-surface-200 bg-white p-6 shadow-xl"
    >
      <div class="flex items-center justify-between">
        <h2
          class="font-bold font-heading text-lg text-surface-900"
          id="email-modal-title"
        >
          Đổi địa chỉ email
        </h2>
        <button
          aria-label="Đóng hộp thoại đổi email"
          class="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-surface-500 hover:bg-surface-100"
          data-testid="close-email-modal-btn"
          type="button"
          @click="emit('close')"
        >
          <UIcon class="h-5 w-5" name="i-lucide-x" />
        </button>
      </div>

      <p class="text-base text-surface-600">
        Chúng tôi sẽ gửi liên kết xác thực tới địa chỉ email mới (hiệu lực 24
        giờ). Email hiện tại vẫn giữ nguyên cho đến khi bạn xác nhận.
      </p>

      <form
        class="space-y-4"
        data-testid="email-form"
        @submit.prevent="emit('submit')"
      >
        <div v-for="f in EMAIL_MODAL_FIELDS" :key="f.id">
          <label
            class="mb-1 block font-medium text-sm text-surface-700"
            :for="f.id"
          >
            {{ f.label }}
          </label>
          <input
            class="min-h-11 w-full rounded-xl border-2 border-surface-200 px-3.5 py-2.5 text-base text-surface-900 focus:border-brand-600 focus:outline-none"
            required
            :autocomplete="f.autocomplete"
            :data-testid="f.testId"
            :id="f.id"
            :type="f.type"
            :value="emailForm[f.modelKey]"
            @input="
              emit('update:field', {
                key: f.modelKey,
                value: ($event.target as HTMLInputElement).value,
              })
            "
          >
          <p
            class="mt-1 text-amber-700 text-sm"
            v-if="emailFieldErrors[f.errorKey]"
            :data-testid="f.errorTestId"
          >
            {{ emailFieldErrors[f.errorKey] }}
          </p>
        </div>

        <div v-if="hasTwoFactorEnabled">
          <label
            class="mb-1 block font-medium text-sm text-surface-700"
            for="indexEmailModalTotp"
          >
            Mã xác thực hai lớp (TOTP) *
          </label>
          <input
            autocomplete="one-time-code"
            class="min-h-11 w-full rounded-xl border-2 border-surface-200 px-3.5 py-2.5 text-base font-mono tracking-widest text-surface-900 focus:border-brand-600 focus:outline-none"
            data-testid="email-totp-input"
            id="indexEmailModalTotp"
            inputmode="numeric"
            maxlength="6"
            placeholder="123456"
            required
            type="text"
            :value="emailTotp"
            @input="emit('update:totp', ($event.target as HTMLInputElement).value.trim())"
          >
        </div>

        <p
          class="rounded-xl border border-amber-200 bg-amber-50 p-3 font-medium text-amber-900 text-sm"
          data-testid="email-modal-error"
          v-if="emailModalError"
        >
          {{ emailModalError }}
        </p>

        <div class="flex justify-end gap-3 pt-2">
          <button
            class="min-h-11 rounded-xl border border-surface-300 px-4 py-2 font-semibold text-sm text-surface-700 hover:bg-surface-50"
            type="button"
            @click="emit('close')"
          >
            Huỷ
          </button>
          <button
            class="min-h-11 rounded-xl bg-brand-600 px-5 py-2 font-semibold text-sm text-white hover:bg-brand-700 disabled:opacity-50"
            data-testid="submit-email-btn"
            type="submit"
            :disabled="isSubmittingEmail"
          >
            {{ isSubmittingEmail ? "Đang gửi..." : "Gửi liên kết xác nhận" }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { EMAIL_MODAL_FIELDS } from "~/utils/account-settings-config";

  defineProps<{
    open: boolean;
    emailForm: { newEmail: string; currentPassword: string };
    emailFieldErrors: Record<string, string>;
    emailTotp: string;
    emailModalError: string;
    hasTwoFactorEnabled: boolean;
    isSubmittingEmail: boolean;
  }>();

  const emit = defineEmits<{
    (e: "close" | "submit"): void;
    (
      e: "update:field",
      payload: { key: "newEmail" | "currentPassword"; value: string }
    ): void;
    (e: "update:totp", value: string): void;
  }>();
</script>
