import type { ContentThemeCode } from "@mindkid/shared/client";

export type PreschoolAgeBand = "3-4" | "4-5" | "5-6";

export type MoetPreschoolThemeId =
  | "mam_non"
  | "ban_than"
  | "gia_dinh"
  | "nghe_nghiep"
  | "thuc_vat"
  | "dong_vat"
  | "giao_thong"
  | "hien_tuong_tu_nhien"
  | "que_huong"
  | "tieu_hoc";

export interface MoetPreschoolThemeDef {
  readonly order: number;
  readonly id: MoetPreschoolThemeId;
  readonly title_vi: string;
  readonly roadmap_label_vi: string;
  readonly week_start: number;
  readonly week_end: number;
  readonly content_themes_by_band: {
    readonly "3-4": readonly ContentThemeCode[];
    readonly "4-5": readonly ContentThemeCode[];
    readonly "5-6": readonly ContentThemeCode[];
  };
}

export interface MoetPreschoolThemePublic {
  readonly id: MoetPreschoolThemeId;
  readonly order: number;
  readonly title_vi: string;
  readonly roadmap_label_vi: string;
  readonly week_start: number;
  readonly week_end: number;
}

export const MOET_PRESCHOOL_THEMES: readonly MoetPreschoolThemeDef[] = [
  {
    order: 1,
    id: "mam_non",
    title_vi: "Trường mầm non",
    roadmap_label_vi: "Trường mầm non",
    week_start: 1,
    week_end: 3,
    content_themes_by_band: {
      "3-4": ["school"],
      "4-5": ["school"],
      "5-6": ["school"],
    },
  },
  {
    order: 2,
    id: "ban_than",
    title_vi: "Bản thân & Ngũ quan",
    roadmap_label_vi: "Bản thân",
    week_start: 4,
    week_end: 7,
    content_themes_by_band: {
      "3-4": ["body"],
      "4-5": ["body", "food"],
      "5-6": ["body", "school"],
    },
  },
  {
    order: 3,
    id: "gia_dinh",
    title_vi: "Gia đình & Ngôi nhà thân yêu",
    roadmap_label_vi: "Gia đình",
    week_start: 8,
    week_end: 10,
    content_themes_by_band: {
      "3-4": ["family", "home"],
      "4-5": ["family", "home"],
      "5-6": ["family", "home"],
    },
  },
  {
    order: 4,
    id: "nghe_nghiep",
    title_vi: "Nghề nghiệp quanh bé",
    roadmap_label_vi: "Nghề nghiệp",
    week_start: 11,
    week_end: 14,
    content_themes_by_band: {
      "3-4": ["job"],
      "4-5": ["job", "art"],
      "5-6": ["job", "art"],
    },
  },
  {
    order: 5,
    id: "thuc_vat",
    title_vi: "Thế giới thực vật & Quả quê",
    roadmap_label_vi: "Thế giới thực vật",
    week_start: 15,
    week_end: 18,
    content_themes_by_band: {
      "3-4": ["nature", "food"],
      "4-5": ["nature", "food"],
      "5-6": ["nature", "food"],
    },
  },
  {
    order: 6,
    id: "dong_vat",
    title_vi: "Thế giới động vật & Đại dương",
    roadmap_label_vi: "Thế giới động vật",
    week_start: 19,
    week_end: 22,
    content_themes_by_band: {
      "3-4": ["animal", "farm"],
      "4-5": ["animal", "farm", "ocean"],
      "5-6": ["animal", "farm", "ocean"],
    },
  },
  {
    order: 7,
    id: "giao_thong",
    title_vi: "Phương tiện & An toàn giao thông",
    roadmap_label_vi: "Phương tiện giao thông",
    week_start: 23,
    week_end: 25,
    content_themes_by_band: {
      "3-4": ["vehicle"],
      "4-5": ["vehicle"],
      "5-6": ["vehicle"],
    },
  },
  {
    order: 8,
    id: "hien_tuong_tu_nhien",
    title_vi: "Nước, Hiện tượng tự nhiên & Vũ trụ",
    roadmap_label_vi: "Nước & Hiện tượng tự nhiên",
    week_start: 26,
    week_end: 29,
    content_themes_by_band: {
      "3-4": ["weather"],
      "4-5": ["weather", "ocean"],
      "5-6": ["weather", "space", "ocean"],
    },
  },
  {
    order: 9,
    id: "que_huong",
    title_vi: "Quê hương – Đất nước – Bác Hồ",
    roadmap_label_vi: "Quê hương – Đất nước – Bác Hồ",
    week_start: 30,
    week_end: 33,
    content_themes_by_band: {
      "3-4": ["nature", "home"],
      "4-5": ["homeland"],
      "5-6": ["homeland"],
    },
  },
  {
    order: 10,
    id: "tieu_hoc",
    title_vi: "Tết, Lễ hội truyền thống & Hành trang lên lớp",
    roadmap_label_vi: "Tết và mùa lễ hội",
    week_start: 34,
    week_end: 36,
    content_themes_by_band: {
      "3-4": ["family", "food"],
      "4-5": ["festival"],
      "5-6": ["festival", "school"],
    },
  },
];

const MOET_BY_ID = new Map<string, MoetPreschoolThemeDef>(
  MOET_PRESCHOOL_THEMES.map((t) => [t.id, t])
);

const DEFAULT_MOET_THEME: MoetPreschoolThemeDef = {
  order: 1,
  id: "mam_non",
  title_vi: "Trường mầm non",
  roadmap_label_vi: "Trường mầm non",
  week_start: 1,
  week_end: 3,
  content_themes_by_band: {
    "3-4": ["school"],
    "4-5": ["school"],
    "5-6": ["school"],
  },
};

const CUR_PREFIX_REGEX = /^CUR-/;

export function isPreschoolAgeBand(
  value: string | null | undefined
): value is PreschoolAgeBand {
  return value === "3-4" || value === "4-5" || value === "5-6";
}

export function ageYearsToPreschoolBand(
  ageYears: number | null | undefined
): PreschoolAgeBand {
  if (typeof ageYears !== "number" || Number.isNaN(ageYears)) {
    return "4-5";
  }
  if (ageYears <= 3) {
    return "3-4";
  }
  if (ageYears === 4) {
    return "4-5";
  }
  return "5-6";
}

export function getMoetThemeById(
  themeId: string
): MoetPreschoolThemeDef | undefined {
  return MOET_BY_ID.get(themeId);
}

export function getMoetThemeForWeek(
  weekNo: number,
  totalWeeks = 36
): MoetPreschoolThemeDef {
  const safeTotal = totalWeeks > 0 ? totalWeeks : 36;
  const clampedWeek = Math.max(1, Math.min(weekNo, safeTotal));
  const scaledWeek =
    safeTotal === 36
      ? clampedWeek
      : Math.max(1, Math.min(36, Math.ceil((clampedWeek / safeTotal) * 36)));
  const found = MOET_PRESCHOOL_THEMES.find(
    (t) => scaledWeek >= t.week_start && scaledWeek <= t.week_end
  );
  return found ?? MOET_PRESCHOOL_THEMES[0] ?? DEFAULT_MOET_THEME;
}

export function toPublicMoetTheme(
  theme: MoetPreschoolThemeDef,
  weekStartOverride?: number,
  weekEndOverride?: number
): MoetPreschoolThemePublic {
  return {
    id: theme.id,
    order: theme.order,
    title_vi: theme.title_vi,
    roadmap_label_vi: theme.roadmap_label_vi,
    week_start: weekStartOverride ?? theme.week_start,
    week_end: weekEndOverride ?? theme.week_end,
  };
}

export function getPublicMoetThemesForDuration(
  durationWeeks: number
): readonly MoetPreschoolThemePublic[] {
  if (durationWeeks >= 30) {
    return MOET_PRESCHOOL_THEMES.map((t) => toPublicMoetTheme(t));
  }
  return MOET_PRESCHOOL_THEMES.slice(0, 6).map((t, idx) =>
    toPublicMoetTheme(t, idx * 2 + 1, idx * 2 + 2)
  );
}

export function normalizeCurriculumRoadmapCode(code: string): {
  readonly roadmap_code: string;
  readonly curriculum_code: string;
} {
  const trimmed = code.trim();
  const stripped = trimmed.replace(CUR_PREFIX_REGEX, "");
  return {
    roadmap_code: stripped,
    curriculum_code: stripped.startsWith("RM-") ? `CUR-${stripped}` : trimmed,
  };
}
