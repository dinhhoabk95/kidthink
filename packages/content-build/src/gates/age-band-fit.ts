import fs from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { AGE_BANDS } from "@mindkid/shared";
import { z } from "zod";
import { ALL_SEED_LEVELS } from "#src/catalog";

export const SEED_LEVELS_CORPUS = ALL_SEED_LEVELS;

/**
 * Band của cổng: ba band legacy cộng `toddler` (2-3 tuổi, spec `age-profiles`).
 * `toddler` không có band legacy tương ứng nên đứng riêng.
 */
export const GATE_BANDS = ["toddler", ...AGE_BANDS] as const;
export type GateBand = (typeof GATE_BANDS)[number];

export const AgeBandLimitsSchema = z.object({
  difficulty_max: z.number().int().min(1).max(5),
  estimated_minutes_max: z.number().int().min(1),
  step_count_max: z.number().int().min(1),
  concurrent_items_max: z.number().int().min(1),
  criteria_max: z.number().int().min(1),
});

export const PreschoolAgeBandsConfigSchema = z.object({
  date: z.string(),
  version: z.string(),
  description: z.string(),
  bands: z.record(z.enum(GATE_BANDS), AgeBandLimitsSchema),
});

export type PreschoolAgeBandsConfig = z.infer<
  typeof PreschoolAgeBandsConfigSchema
>;

export interface ViolationRecord {
  readonly code: string;
  readonly type: "level";
  readonly band: GateBand;
  readonly metric: string;
  readonly limit: number;
  readonly actual: number;
}

export interface AgeBandFitResult {
  readonly valid: boolean;
  readonly totalLevels: number;
  readonly violations: readonly ViolationRecord[];
}

export function resolveBand(ageMin: number, ageMax: number): GateBand {
  if (ageMin <= 2 && ageMax <= 3) {
    return "toddler";
  }
  if (ageMin <= 3 && ageMax <= 4) {
    return "3-4";
  }
  if (ageMin >= 5) {
    return "5-6";
  }
  return "4-5";
}

/** Đối chiếu một level với trần của band tương ứng (thuần, test được bằng dữ liệu tổng hợp). */
export function checkLevelFit(
  level: {
    readonly code: string;
    readonly ageMin: number;
    readonly ageMax: number;
    readonly difficulty: number;
  },
  config: PreschoolAgeBandsConfig
): ViolationRecord[] {
  const band = resolveBand(level.ageMin, level.ageMax);
  const limits = config.bands[band];
  if (!limits || level.difficulty <= limits.difficulty_max) {
    return [];
  }
  return [
    {
      code: level.code,
      type: "level",
      band,
      metric: "difficulty",
      limit: limits.difficulty_max,
      actual: level.difficulty,
    },
  ];
}

function checkLevelsFit(config: PreschoolAgeBandsConfig): ViolationRecord[] {
  return ALL_SEED_LEVELS.flatMap((level) =>
    checkLevelFit(
      {
        code: level.header.code,
        ageMin: level.header.age_min ?? 3,
        ageMax: level.header.age_max ?? 6,
        difficulty: level.header.difficulty ?? 1,
      },
      config
    )
  );
}

export function runAgeBandFitGate(configPath?: string): AgeBandFitResult {
  const filePath =
    configPath ??
    repoPath("packages/content-build/src/thresholds/preschool-age-bands.json");

  if (!fs.existsSync(filePath)) {
    throw new Error(`Không tìm thấy file cấu hình: ${filePath}`);
  }

  const rawJson = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const config = PreschoolAgeBandsConfigSchema.parse(rawJson);

  const levelViolations = checkLevelsFit(config);

  return {
    valid: levelViolations.length === 0,
    totalLevels: ALL_SEED_LEVELS.length,
    violations: levelViolations,
  };
}

export function reportAgeBandFit(): boolean {
  try {
    const result = runAgeBandFitGate();
    console.log("=== BÁO CÁO AGE-BAND-FIT (TASK #159 / BR-PAR-01..07) ===");
    console.log(`Tổng số level: ${result.totalLevels}`);
    console.log(`Số vi phạm: ${result.violations.length}`);

    if (result.violations.length > 0) {
      console.log(
        "------------------------------------------------------------------"
      );
      console.log("Mã | Loại | Band | Trần bị vượt | Giá trị hiện có");
      console.log(
        "------------------------------------------------------------------"
      );

      for (const v of result.violations.slice(0, 30)) {
        const padCode = v.code.padEnd(24);
        const padType = v.type.padEnd(6);
        const padBand = v.band.padEnd(4);
        const padLimit = `${v.metric} <= ${v.limit}`.padEnd(22);
        console.log(
          `${padCode} | ${padType} | ${padBand} | ${padLimit} | ${v.actual}`
        );
      }

      if (result.violations.length > 30) {
        console.log(`... và ${result.violations.length - 30} vi phạm khác.`);
      }
    }

    return result.valid;
  } catch (err) {
    console.error("Lỗi khi chạy check:age-band-fit:", err);
    return false;
  }
}

if (
  process.env.NODE_ENV !== "test" &&
  process.argv[1]?.includes("age-band-fit.ts")
) {
  const ok = reportAgeBandFit();
  if (!ok) {
    process.exit(1);
  }
}
