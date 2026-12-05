<template>
  <div
    aria-modal="true"
    class="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/60 p-4 backdrop-blur-sm select-none"
    role="dialog"
    ref="dialogRef"
    :aria-label="'Thông báo hạn mức giờ chơi của bé'"
  >
    <div
      class="w-full max-w-lg rounded-3xl border-4 border-surface-200 bg-white p-6 sm:p-8 shadow-2xl space-y-6 text-center"
    >
      <!-- Mascot Gấu Con vẫy tay chào bé (`BR-HPL-04`) -->
      <div class="flex justify-center">
        <div class="relative">
          <KidMascot pose="idle" :size="80" />
          <UIcon
            aria-hidden="true"
            class="absolute -top-2 -right-2 w-7 h-7 text-amber-400 fill-current"
            name="i-lucide-star"
          />
        </div>
      </div>

      <!-- Lời nhắn tiếng Việt ấm áp, không mang giọng trách hay đếm ngược -->
      <div class="space-y-2">
        <h2
          class="font-heading text-2xl sm:text-3xl font-bold text-surface-900"
        >
          Hôm nay bé chơi giỏi lắm rồi!
        </h2>
        <p class="text-surface-600 text-base sm:text-lg leading-relaxed">
          Bé đã học tập và vui chơi thật chăm chỉ. Giờ là lúc để đôi mắt và cơ
          thể cùng nghỉ ngơi nhé!
        </p>
      </div>

      <!-- Gợi ý 2 hoạt động ngoài màn hình (Offline Activities - `BR-HPL-04`, §7.3) -->
      <div class="space-y-3 text-left">
        <p class="font-heading font-bold text-surface-700 text-base">
          Gợi ý hoạt động vui nhộn ngoài màn hình:
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            class="p-3.5 rounded-2xl border-2 border-brand-200 bg-brand-50/50 flex items-start gap-3"
            data-testid="offscreen-activity-card"
            v-for="act in offlineActivities"
            :key="act.id"
          >
            <span
              class="text-2xl shrink-0"
              role="img"
              :aria-label="act.title_vi"
            >
              <BrandEmoji decorative :emoji="act.emoji" />
            </span>
            <div>
              <h3 class="font-heading font-bold text-brand-900 text-base">
                {{ act.title_vi }}
              </h3>
              <p class="text-base text-surface-600 mt-0.5">
                {{ act.summary_vi }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Phụ huynh đã qua Parent Gate: Bảng chọn cấp thêm giờ -->
      <div
        class="p-4 rounded-2xl border-2 border-warning-300 bg-warning-50 space-y-3"
        v-if="showParentExtendOptions"
      >
        <p class="font-heading font-bold text-warning-900 text-base">
          Phụ huynh muốn cho bé chơi thêm bao nhiêu phút?
        </p>
        <div class="flex items-center justify-center gap-3">
          <button
            class="min-h-16 min-w-16 px-5 rounded-2xl bg-warning-400 text-surface-900 font-heading font-bold text-base border-2 border-warning-500 shadow-[0_2px_0_var(--color-warning-600)] active:translate-y-0.5 transition-all disabled:opacity-50"
            data-testid="grant-15-mins-btn"
            type="button"
            :disabled="isSubmitting"
            @click="handleGrantTime(15)"
          >
            +15 phút
          </button>
          <button
            class="min-h-16 min-w-16 px-5 rounded-2xl bg-cta-600 text-white font-heading font-bold text-base border-2 border-cta-700 shadow-[0_2px_0_var(--color-cta-800)] active:translate-y-0.5 transition-all disabled:opacity-50"
            data-testid="grant-30-mins-btn"
            type="button"
            :disabled="isSubmitting"
            @click="handleGrantTime(30)"
          >
            +30 phút
          </button>
        </div>
        <p
          class="text-base text-warning-800 font-semibold"
          v-if="grantErrorMessage"
        >
          {{ grantErrorMessage }}
        </p>
      </div>

      <!-- Nút hành động duy nhất dẫn qua ParentGateModal (§7.3, BR-HPL-04, sàn touch >= 64px) -->
      <div
        class="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2"
        v-if="!showParentExtendOptions"
      >
        <button
          class="w-full sm:w-auto min-h-16 min-w-16 px-6 rounded-2xl bg-white text-brand-700 font-heading font-bold text-lg border-[3px] border-brand-300 shadow-[0_4px_0_var(--color-brand-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-brand-300)] transition-all flex items-center justify-center gap-2"
          data-testid="play-limit-ask-parent-btn"
          type="button"
          @click="showParentGate = true"
        >
          <UIcon class="w-6 h-6 text-brand-600" name="i-lucide-lock" />
          <span>Xin ba mẹ thêm giờ</span>
        </button>
      </div>
    </div>

    <!-- Parent Gate Modal (Bảo vệ luồng xin thêm giờ của người lớn, xác thực token HMAC qua server) -->
    <ParentGateModal
      trigger="extend_play_time"
      v-if="showParentGate"
      :client-only="false"
      @cancel="showParentGate = false"
      @verified="onParentGateVerified"
    />
  </div>
</template>

<script lang="ts" setup>
  import { normalizeApiError } from "@mindkid/errors/client";
  import type { AgeProfile } from "@mindkid/shared/age-bands";
  import {
    type OffscreenActivityCard,
    pickOffscreenActivities,
  } from "@mindkid/shared/offscreen-activities";
  import BrandEmoji from "@mindkid/ui/brand-emoji";
  import { computed, ref } from "vue";
  import KidMascot from "~/components/kid/mascot.vue";
  import ParentGateModal from "~/components/parent-gate-modal.vue";
  import { useFocusTrap } from "~/composables/play/use-focus-trap";
  import { useApi } from "~/composables/use-api";
  import { useCsrfHeaders } from "~/composables/use-csrf-fetch";

  const props = withDefaults(
    defineProps<{
      childUuid?: string;
      ageProfile?: AgeProfile;
    }>(),
    {
      childUuid: "",
      ageProfile: undefined,
    }
  );

  const emit = defineEmits<{
    (e: "leave"): void;
    (e: "granted", minutes: number): void;
  }>();

  const dialogRef = ref<HTMLElement | null>(null);
  useFocusTrap(dialogRef, ref(true), {
    onEscape: () => emit("leave"),
  });

  const api = useApi();
  const showParentGate = ref(false);
  const showParentExtendOptions = ref(false);
  const parentGateToken = ref<string>("");
  const isSubmitting = ref(false);
  const grantErrorMessage = ref<string | null>(null);

  const { headers: getCsrfHeaders } = useCsrfHeaders();

  const offlineActivities = computed<readonly OffscreenActivityCard[]>(() =>
    pickOffscreenActivities(props.ageProfile, 2)
  );

  function onParentGateVerified(token?: string): void {
    showParentGate.value = false;
    if (token) {
      parentGateToken.value = token;
      showParentExtendOptions.value = true;
    }
  }

  async function handleGrantTime(minutes: number): Promise<void> {
    if (!(props.childUuid && parentGateToken.value)) {
      grantErrorMessage.value =
        "Chưa xác định được hồ sơ bé hoặc phiên xác nhận. Vui lòng thử lại!";
      return;
    }
    isSubmitting.value = true;
    grantErrorMessage.value = null;

    try {
      await api(`/api/users/children/${props.childUuid}/grant-extra-time`, {
        method: "POST",
        headers: getCsrfHeaders(),
        body: {
          minutes,
          gate_token: parentGateToken.value,
        },
      });

      emit("granted", minutes);
    } catch (err) {
      const normalized = normalizeApiError(err);
      grantErrorMessage.value =
        normalized.message ||
        "Chưa thể cấp thêm giờ lúc này. Vui lòng thử lại!";
    } finally {
      isSubmitting.value = false;
    }
  }
</script>
