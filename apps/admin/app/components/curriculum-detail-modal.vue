<template>
  <div
    aria-modal="true"
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    data-testid="curriculum-detail-modal"
    role="dialog"
    v-if="item"
  >
    <button
      aria-label="Đóng chi tiết khung chương trình"
      class="fixed inset-0 bg-surface-950/60 backdrop-blur-xs cursor-default"
      tabindex="-1"
      type="button"
      @click="emit('close')"
    />
    <div
      class="relative z-10 w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-surface-900 border-2 border-surface-200 dark:border-surface-700 shadow-2xl p-6 space-y-6"
    >
      <div
        class="flex items-start justify-between gap-4 border-b border-surface-200 dark:border-surface-800 pb-4"
      >
        <div class="space-y-1.5 min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="font-mono text-sm font-bold px-2.5 py-0.5 rounded-full bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300"
            >
              {{ item.code }}
            </span>
            <span
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-bold bg-warning-100 dark:bg-warning-900/50 text-warning-900 dark:text-warning-200"
              v-if="isToanDien"
            >
              <UIcon aria-hidden="true" class="w-4 h-4" name="i-lucide-sparkles" />
              <span>{{ detailBadgeLabel }}</span>
            </span>
            <span
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-bold bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-200"
              v-else
            >
              <span>{{ detailBadgeLabel }}</span>
            </span>
          </div>
          <h2
            class="text-xl font-bold font-heading text-surface-900 dark:text-white leading-snug"
          >
            {{ item.title }}
          </h2>
          <p
            class="text-base text-surface-600 dark:text-surface-300 leading-relaxed"
            v-if="item.description"
          >
            {{ item.description }}
          </p>
        </div>

        <button
          aria-label="Đóng chi tiết khung chương trình"
          class="min-h-11 min-w-11 rounded-2xl bg-surface-100 hover:bg-surface-200 dark:bg-surface-800 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-200 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          type="button"
          @click="emit('close')"
        >
          <UIcon aria-hidden="true" class="w-5 h-5" name="i-lucide-x" />
        </button>
      </div>

      <!-- Thông số cấu trúc -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
        <div
          class="p-3.5 rounded-2xl bg-surface-50 dark:bg-surface-800/70 border border-surface-200 dark:border-surface-700"
        >
          <span class="block text-sm text-surface-500 dark:text-surface-400">
            Nhóm tuổi
          </span>
          <span class="font-bold text-base text-surface-900 dark:text-white">
            {{ ageBandLabel }}
          </span>
        </div>
        <div
          class="p-3.5 rounded-2xl bg-surface-50 dark:bg-surface-800/70 border border-surface-200 dark:border-surface-700"
        >
          <span class="block text-sm text-surface-500 dark:text-surface-400">
            Thời lượng
          </span>
          <span class="font-bold text-base text-surface-900 dark:text-white">
            {{ item.duration_weeks ?? item.durationWeeks ?? 0 }} tuần
          </span>
        </div>
        <div
          class="p-3.5 rounded-2xl bg-surface-50 dark:bg-surface-800/70 border border-surface-200 dark:border-surface-700"
        >
          <span class="block text-sm text-surface-500 dark:text-surface-400">
            Nhịp độ
          </span>
          <span class="font-bold text-base text-surface-900 dark:text-white">
            {{ item.sessions_per_week ?? item.sessionsPerWeek ?? 0 }} buổi/tuần
          </span>
        </div>
        <div
          class="p-3.5 rounded-2xl bg-surface-50 dark:bg-surface-800/70 border border-surface-200 dark:border-surface-700"
        >
          <span class="block text-sm text-surface-500 dark:text-surface-400">
            Quyền truy cập
          </span>
          <span class="font-bold text-base text-brand-700 dark:text-brand-300">
            {{ item.access_tier || item.accessTier || "standard" }}
          </span>
        </div>
      </div>

      <!-- Khung 6 miền năng lực & 10 chủ đề Bộ GD và ĐT -->
      <div class="space-y-4">
        <div
          class="p-4 rounded-2xl border border-brand-200 dark:border-brand-800/70 bg-brand-50/40 dark:bg-brand-950/20 space-y-2.5"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3
              class="font-bold text-base text-surface-900 dark:text-white flex items-center gap-2"
            >
              <UIcon
                aria-hidden="true"
                class="w-4 h-4 text-brand-600 dark:text-brand-400"
                name="i-lucide-layers"
              />
              <span>Cân bằng 6 miền năng lực tư duy (C1–C6)</span>
            </h3>
            <span class="text-sm text-surface-600 dark:text-surface-300">
              Lộ trình theo chuẩn phát triển lứa tuổi 3–6
            </span>
          </div>
        </div>

        <div
          class="p-4 rounded-2xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 space-y-3"
          v-if="resolvedMoetThemes.length > 0"
        >
          <h3
            class="font-bold text-base text-surface-900 dark:text-white flex items-center gap-2"
          >
            <UIcon
              aria-hidden="true"
              class="w-4 h-4 text-brand-600 dark:text-brand-400"
              name="i-lucide-calendar-days"
            />
            <span>10 chủ đề Giáo dục Mầm non Việt Nam</span>
          </h3>
          <div class="flex flex-wrap gap-2">
            <span
              class="px-3 py-1 rounded-full bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-sm text-surface-800 dark:text-surface-200 tabular-nums"
              v-for="theme in resolvedMoetThemes"
              :key="theme"
            >
              {{ theme }}
            </span>
          </div>
        </div>
      </div>

      <div
        class="flex justify-end pt-2 border-t border-surface-200 dark:border-surface-800"
      >
        <button
          class="min-h-11 px-5 py-2.5 rounded-2xl bg-surface-100 hover:bg-surface-200 dark:bg-surface-800 dark:hover:bg-surface-700 text-surface-800 dark:text-surface-100 text-sm font-bold transition-colors cursor-pointer"
          type="button"
          @click="emit('close')"
        >
          Đóng
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed } from "vue";

  export interface AdminMoetThemeEntry {
    readonly id?: string;
    readonly title_vi?: string;
    readonly roadmap_label_vi?: string;
    readonly week_start?: number;
    readonly week_end?: number;
  }

  export interface AdminCurriculumRecord {
    readonly id: number;
    readonly code: string;
    readonly program_type?: string;
    readonly programType?: string;
    readonly target_age_min?: number;
    readonly target_age_max?: number;
    readonly targetAgeMin?: number;
    readonly targetAgeMax?: number;
    readonly duration_weeks?: number;
    readonly durationWeeks?: number;
    readonly sessions_per_week?: number;
    readonly sessionsPerWeek?: number;
    readonly title: string;
    readonly description?: string | null;
    readonly access_tier?: string;
    readonly accessTier?: string;
    readonly roadmap_code?: string;
    readonly moet_themes?: readonly (string | AdminMoetThemeEntry)[];
  }

  const FALLBACK_MOET_THEMES: readonly string[] = [
    "Tuần 1–3 · Trường mầm non",
    "Tuần 4–7 · Bản thân và Ngũ quan",
    "Tuần 8–10 · Gia đình thân yêu",
    "Tuần 11–14 · Nghề nghiệp quanh bé",
    "Tuần 15–18 · Thế giới thực vật",
    "Tuần 19–22 · Thế giới động vật",
    "Tuần 23–25 · Giao thông",
    "Tuần 26–29 · Nước và Hiện tượng tự nhiên",
    "Tuần 30–33 · Quê hương – Đất nước",
    "Tuần 34–36 · Tết và Lễ hội truyền thống",
  ];

  const props = defineProps<{
    item: AdminCurriculumRecord | null;
  }>();

  const emit = defineEmits<{
    close: [];
  }>();

  const isToanDien = computed<boolean>(() =>
    Boolean(props.item?.code.toLowerCase().includes("toan-dien"))
  );

  const detailBadgeLabel = computed<string>(() => {
    const item = props.item;
    if (!item) {
      return "Lộ trình Cơ bản";
    }
    const duration = item.duration_weeks ?? item.durationWeeks ?? 12;
    if (isToanDien.value) {
      return duration >= 30
        ? "Toàn diện 36w · Năm học"
        : "Chuyên sâu 12w · 5 buổi/tuần";
    }
    return duration >= 30
      ? "Cơ bản 36w · Năm học"
      : "Cơ bản 12w · Học kỳ";
  });

  const ageBandLabel = computed<string>(() => {
    const item = props.item;
    if (!item) {
      return "";
    }
    const min = item.target_age_min ?? item.targetAgeMin ?? 3;
    const max = item.target_age_max ?? item.targetAgeMax ?? 6;
    if (min === 3 && max === 4) {
      return "Mầm (3–4 tuổi)";
    }
    if (min === 4 && max === 5) {
      return "Chồi (4–5 tuổi)";
    }
    if (min === 5 && max === 6) {
      return "Lá (5–6 tuổi)";
    }
    return `${min}–${max} tuổi`;
  });

  const resolvedMoetThemes = computed<readonly string[]>(() => {
    const raw = props.item?.moet_themes;
    if (raw && raw.length > 0) {
      const formatted = raw.map((entry) => {
        if (typeof entry === "string") {
          return entry;
        }
        const range =
          entry.week_start && entry.week_end
            ? `Tuần ${entry.week_start}–${entry.week_end} · `
            : "";
        return `${range}${entry.title_vi ?? entry.roadmap_label_vi ?? entry.id ?? ""}`;
      });
      return formatted.filter((s) => s.length > 0);
    }
    const duration =
      props.item?.duration_weeks ?? props.item?.durationWeeks ?? 12;
    return duration >= 30 ? FALLBACK_MOET_THEMES : FALLBACK_MOET_THEMES.slice(0, 6);
  });
</script>

<style scoped></style>
