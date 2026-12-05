<template>
  <section
    aria-label="Bộ lọc thư viện theo lĩnh vực, độ tuổi và cảm biến"
    class="space-y-3 rounded-2xl border-2 border-surface-200 bg-surface-50 p-4 dark:border-surface-700 dark:bg-surface-800/60"
    data-testid="library-filter-bar"
  >
    <!-- 8 Lĩnh vực phát triển (Domains) -->
    <div class="space-y-1.5">
      <span
        class="block text-sm font-bold text-surface-700 dark:text-surface-200"
      >
        Lĩnh vực
      </span>
      <div class="flex flex-wrap gap-2" data-testid="library-domain-filters">
        <button
          class="min-h-11 rounded-xl px-3.5 py-2 text-sm font-bold transition-colors"
          type="button"
          v-for="domain in DOMAIN_OPTIONS"
          :key="domain.key"
          :aria-pressed="modelValue.domains.includes(domain.key)"
          :class="
            modelValue.domains.includes(domain.key)
              ? 'bg-brand-600 text-white shadow-sm'
              : 'border border-surface-200 bg-white text-surface-700 hover:bg-surface-100 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-200 dark:hover:bg-surface-700'
          "
          :data-testid="`filter-domain-${domain.key}`"
          @click="toggleDomain(domain.key)"
        >
          {{ domain.label }}
        </button>
      </div>
    </div>

    <!-- 4 Hồ sơ tuổi & Nút gạt Không cần camera -->
    <div
      class="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="space-y-1.5">
        <span
          class="block text-sm font-bold text-surface-700 dark:text-surface-200"
        >
          Hồ sơ tuổi
        </span>
        <div
          class="flex flex-wrap gap-2"
          data-testid="library-profile-filters"
        >
          <button
            class="min-h-11 rounded-xl px-3.5 py-2 text-sm font-bold transition-colors"
            type="button"
            v-for="profile in AGE_PROFILE_OPTIONS"
            :key="profile.key"
            :aria-pressed="modelValue.profile === profile.key"
            :class="
              modelValue.profile === profile.key
                ? 'bg-surface-900 text-white dark:bg-surface-100 dark:text-surface-900'
                : 'border border-surface-200 bg-white text-surface-700 hover:bg-surface-100 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-200 dark:hover:bg-surface-700'
            "
            :data-testid="`filter-profile-${profile.key}`"
            @click="toggleProfile(profile.key)"
          >
            {{ profile.label }}
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 sm:self-end">
        <button
          class="flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 py-2 text-sm font-bold transition-colors"
          data-testid="filter-exclude-camera-btn"
          type="button"
          :aria-pressed="modelValue.excludeCamera"
          :class="
            modelValue.excludeCamera
              ? 'border-brand-600 bg-brand-50 text-brand-800 dark:border-brand-400 dark:bg-brand-950/50 dark:text-brand-200'
              : 'border-surface-200 bg-white text-surface-700 hover:bg-surface-100 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-200 dark:hover:bg-surface-700'
          "
          @click="toggleExcludeCamera"
        >
          <UIcon aria-hidden="true" class="h-4 w-4" name="i-lucide-camera-off" />
          <span>Không cần camera</span>
        </button>

        <button
          class="min-h-11 rounded-xl px-3.5 py-2 text-sm font-bold text-surface-600 hover:bg-surface-200 dark:text-surface-300 dark:hover:bg-surface-700"
          data-testid="filter-reset-btn"
          type="button"
          v-if="hasActiveFilters"
          @click="resetFilters"
        >
          Xoá bộ lọc
        </button>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
  import type { AgeProfile } from "@mindkid/shared/age-bands";
  import { computed } from "vue";

  export type LibraryDomainKey =
    | "physical"
    | "cognition"
    | "mathematics"
    | "language"
    | "arts"
    | "discovery"
    | "social-emotional"
    | "life-skills";

  export interface LibraryFilterState {
    readonly domains: readonly LibraryDomainKey[];
    readonly profile: AgeProfile | null;
    readonly excludeCamera: boolean;
  }

  interface DomainOption {
    readonly key: LibraryDomainKey;
    readonly label: string;
  }

  interface AgeProfileOption {
    readonly key: AgeProfile;
    readonly label: string;
  }

  const DOMAIN_OPTIONS: readonly DomainOption[] = [
    { key: "physical", label: "Thể chất" },
    { key: "cognition", label: "Nhận thức" },
    { key: "mathematics", label: "Toán học" },
    { key: "language", label: "Ngôn ngữ" },
    { key: "arts", label: "Nghệ thuật" },
    { key: "discovery", label: "Khám phá" },
    { key: "social-emotional", label: "Cảm xúc - Xã hội" },
    { key: "life-skills", label: "Kỹ năng sống" },
  ];

  const AGE_PROFILE_OPTIONS: readonly AgeProfileOption[] = [
    { key: "toddler", label: "Nhà trẻ (2–3 tuổi)" },
    { key: "young-preschool", label: "Mầm (3–4 tuổi)" },
    { key: "middle-preschool", label: "Chồi (4–5 tuổi)" },
    { key: "pre-k", label: "Lá (5–6 tuổi)" },
  ];

  const props = defineProps<{
    modelValue: LibraryFilterState;
  }>();

  const emit = defineEmits<{
    "update:modelValue": [value: LibraryFilterState];
  }>();

  const hasActiveFilters = computed<boolean>(
    () =>
      props.modelValue.domains.length > 0 ||
      props.modelValue.profile !== null ||
      props.modelValue.excludeCamera
  );

  function toggleDomain(domain: LibraryDomainKey): void {
    const exists = props.modelValue.domains.includes(domain);
    const nextDomains = exists
      ? props.modelValue.domains.filter((item) => item !== domain)
      : [...props.modelValue.domains, domain];
    emit("update:modelValue", {
      ...props.modelValue,
      domains: nextDomains,
    });
  }

  function toggleProfile(profile: AgeProfile): void {
    emit("update:modelValue", {
      ...props.modelValue,
      profile: props.modelValue.profile === profile ? null : profile,
    });
  }

  function toggleExcludeCamera(): void {
    emit("update:modelValue", {
      ...props.modelValue,
      excludeCamera: !props.modelValue.excludeCamera,
    });
  }

  function resetFilters(): void {
    emit("update:modelValue", {
      domains: [],
      profile: null,
      excludeCamera: false,
    });
  }
</script>
