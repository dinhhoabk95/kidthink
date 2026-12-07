<template>
  <section
    aria-label="Thông báo quyền truy cập bài học"
    class="bg-surface-0 border-4 border-brand-200 rounded-3xl p-6 sm:p-8 shadow-sm max-w-2xl mx-auto space-y-6"
    data-testid="locked-unit-prompt"
    :data-access-tier="accessTier"
  >
    <div class="flex flex-wrap items-center gap-3">
      <div
        class="w-14 h-14 rounded-2xl bg-brand-50 border-2 border-brand-200 flex items-center justify-center shrink-0"
      >
        <UIcon
          aria-hidden="true"
          class="w-7 h-7 text-brand-700"
          :name="tierContent.icon"
        />
      </div>
      <div class="space-y-1 flex-1 min-w-0">
        <span
          class="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold"
          data-testid="locked-tier-badge"
          :class="tierContent.badgeClass"
        >
          {{ tierContent.badgeLabel }}
        </span>
        <h2
          class="font-heading text-2xl sm:text-3xl font-bold leading-snug text-surface-900"
          data-testid="locked-prompt-title"
        >
          {{ tierContent.heading }}
        </h2>
      </div>
    </div>

    <div
      class="rounded-2xl bg-surface-50 border-2 border-surface-200 p-4 space-y-1.5"
      v-if="unitTitle"
    >
      <p class="text-sm font-bold text-brand-700" v-if="ageStageLabel">
        {{ ageStageLabel }}
      </p>
      <p
        class="font-heading text-xl font-bold text-surface-900"
        data-testid="locked-unit-title"
      >
        {{ unitTitle }}
      </p>
      <p class="text-base leading-relaxed text-surface-700" v-if="unitSummary">
        {{ unitSummary }}
      </p>
    </div>

    <div
      class="rounded-2xl bg-brand-50 border-2 border-brand-200 p-4 space-y-2"
      data-testid="locked-adult-only-notice"
      v-if="isAuthenticated"
    >
      <span
        class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-100 text-brand-800 text-sm font-bold"
      >
        <UIcon
          aria-hidden="true"
          class="w-4 h-4 shrink-0"
          name="i-lucide-shield-check"
        />
        <span>Dành cho người lớn</span>
      </span>
      <p class="text-base leading-relaxed text-brand-900">
        {{ tierContent.description }}
      </p>
    </div>

    <p
      class="text-base leading-relaxed text-surface-700"
      data-testid="locked-prompt-description"
      v-else
    >
      {{ tierContent.description }}
    </p>

    <ul class="space-y-2.5">
      <li
        class="flex items-start gap-2.5 text-base leading-relaxed text-surface-800"
        v-for="(benefit, idx) in tierContent.benefits"
        :key="`benefit-${idx}`"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 mt-1 text-brand-600 shrink-0"
          name="i-lucide-check-circle-2"
        />
        <span>{{ benefit }}</span>
      </li>
    </ul>

    <div class="flex flex-wrap items-center gap-3 pt-2" v-if="isAuthenticated">
      <button
        class="min-h-16 min-w-16 px-6 py-3 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
        data-testid="locked-back-btn"
        type="button"
        @click="emit('back')"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-arrow-left"
        />
        <span>{{ backLabel }}</span>
      </button>

      <button
        class="min-h-16 min-w-16 px-6 py-3 rounded-2xl border-[3px] border-brand-300 bg-brand-50 text-brand-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5 cursor-pointer"
        data-testid="locked-adult-upgrade-btn"
        type="button"
        @click="emit('request-upgrade')"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-lock"
        />
        <span>Phụ huynh xem gói nâng cấp</span>
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-3 pt-2" v-else>
      <NuxtLink
        class="min-h-12 min-w-12 px-6 py-3 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-transform duration-150 active:translate-y-0.5"
        data-testid="locked-cta-register"
        to="/register"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-user-plus"
        />
        <span>{{ tierContent.primaryCtaLabel }}</span>
      </NuxtLink>

      <NuxtLink
        class="min-h-12 min-w-12 px-6 py-3 rounded-2xl border-[3px] border-brand-300 bg-brand-50 text-brand-800 font-heading text-base font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-0.5"
        data-testid="locked-cta-login"
        to="/login"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-log-in"
        />
        <span>Đã có tài khoản? Đăng nhập</span>
      </NuxtLink>

      <NuxtLink
        class="min-h-12 min-w-12 px-5 py-3 rounded-2xl border-2 border-surface-300 bg-surface-0 text-surface-700 font-semibold text-base inline-flex items-center justify-center gap-2"
        data-testid="locked-back-curriculum"
        to="/curriculum"
        v-if="showBackToOverview"
      >
        <UIcon
          aria-hidden="true"
          class="w-5 h-5 shrink-0"
          name="i-lucide-arrow-left"
        />
        <span>Quay lại tổng quan chương trình</span>
      </NuxtLink>
    </div>
  </section>
</template>

<script lang="ts" setup >
  import type { AccessTier } from "@mindkid/curriculum";
  import { computed } from "vue";

  interface TierCopy {
    readonly badgeLabel: string;
    readonly badgeClass: string;
    readonly heading: string;
    readonly description: string;
    readonly primaryCtaLabel: string;
    readonly icon: string;
    readonly benefits: readonly string[];
  }

  const TIER_COPY_MAP: Record<AccessTier, TierCopy> = {
    free: {
      badgeLabel: "Chơi thử miễn phí",
      badgeClass: "bg-success-100 text-success-800",
      heading: "Tạo tài khoản miễn phí để lưu hành trình của bé",
      description:
        "Bài học này đang mở cho khách chơi thử. Khi tạo tài khoản miễn phí, bố mẹ có thể lưu tiến độ riêng cho bé và chọn khung chương trình phù hợp.",
      primaryCtaLabel: "Đăng ký miễn phí",
      icon: "i-lucide-sparkles",
      benefits: [
        "Lưu tiến độ học–chơi riêng cho từng hồ sơ bé.",
        "Cá nhân hóa 1 lộ trình riêng từ 8 khung đề xuất.",
      ],
    },
    login: {
      badgeLabel: "Miễn phí khi đăng nhập",
      badgeClass: "bg-brand-100 text-brand-800",
      heading: "Đăng ký tài khoản miễn phí để mở bài học này",
      description:
        "Bài học này dành miễn phí cho gia đình và cô giáo đã đăng nhập. Tạo tài khoản trong vài giây để mở khóa ngay mà không mất phí.",
      primaryCtaLabel: "Đăng ký tài khoản miễn phí",
      icon: "i-lucide-lock-open",
      benefits: [
        "Mở ngay toàn bộ bài học bậc tài khoản miễn phí.",
        "Lưu tiến độ riêng cho hồ sơ bé, không áp lực điểm số.",
        "Tùy biến 1 lộ trình cá nhân (Fork & Tweak) từ 8 khung đề xuất.",
      ],
    },
    standard: {
      badgeLabel: "Gói Tiêu chuẩn",
      badgeClass: "bg-retry-100 text-retry-900",
      heading: "Mở khóa bài học với gói Tiêu chuẩn",
      description:
        "Bài học này nằm trong lộ trình Tiêu chuẩn với chuỗi hoạt động chuyên sâu theo 12 chủ đề cốt lõi GDMN Việt Nam và nhiều lộ trình cá nhân hóa.",
      primaryCtaLabel: "Đăng ký & khám phá gói Tiêu chuẩn",
      icon: "i-lucide-award",
      benefits: [
        "Mở trọn vẹn mạch Biết → Nghĩ & Tạo → Sống cho 12 chủ đề cốt lõi.",
        "Mở rộng hạn mức tạo nhiều lộ trình cá nhân cho nhiều bé hoặc nhóm trẻ.",
        "Theo dõi độ cân bằng 10 nhóm nội dung và 7 phẩm chất xuyên lĩnh vực.",
      ],
    },
    premium: {
      badgeLabel: "Gói Chuyên sâu",
      badgeClass: "bg-cta-100 text-cta-800",
      heading: "Mở khóa bài học nâng cao với gói Chuyên sâu",
      description:
        "Bài học này thuộc gói Chuyên sâu bao gồm đầy đủ 30 chủ đề 3 vòng, STEAM thực hành, Tiền tiểu học GDPT 2018 và kho hoạt động mở rộng.",
      primaryCtaLabel: "Đăng ký & nâng cấp gói Chuyên sâu",
      icon: "i-lucide-crown",
      benefits: [
        "Mở toàn bộ 30 chủ đề 3 vòng và đủ 8 khung chương trình đề xuất.",
        "Truy cập đầy đủ bài học Tiền tiểu học, STEAM và tư duy mở rộng.",
        "Tạo không giới hạn lộ trình cá nhân và dùng chung cho nhiều hồ sơ bé.",
      ],
    },
  };

  const props = withDefaults(
    defineProps<{
      accessTier: AccessTier;
      unitTitle?: string;
      unitSummary?: string;
      ageStageLabel?: string;
      showBackToOverview?: boolean;
      isAuthenticated?: boolean;
      backLabel?: string;
    }>(),
    {
      unitTitle: undefined,
      unitSummary: undefined,
      ageStageLabel: undefined,
      showBackToOverview: false,
      isAuthenticated: false,
      backLabel: "Quay lại khám phá",
    }
  );

  const emit = defineEmits<{
    "request-upgrade": [];
    back: [];
  }>();

  const tierContent = computed<TierCopy>(() => TIER_COPY_MAP[props.accessTier]);
</script>
