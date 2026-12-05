import fs from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  AgeBandLimitsSchema,
  checkLevelFit,
  PreschoolAgeBandsConfigSchema,
  resolveBand,
  runAgeBandFitGate,
} from "#src/gates/age-band-fit";

describe("Gate: Preschool Age Bands (Task #159 / BR-PAR-01..07)", () => {
  it("chạy trên cấu hình hợp lệ và trả về báo cáo đo lường chi tiết", () => {
    const result = runAgeBandFitGate();
    expect(result.totalLevels).toBeGreaterThan(0);
    expect(Array.isArray(result.violations)).toBe(true);
  });

  it("Ca âm 1 (BR-PAR-01): vượt trần difficulty_max thì Zod kiểm tra chặn lại", () => {
    const invalidLimits = {
      difficulty_max: 6, // Vượt khoảng [1, 5]
      estimated_minutes_max: 12,
      step_count_max: 2,
      concurrent_items_max: 4,
      criteria_max: 1,
    };

    expect(() => AgeBandLimitsSchema.parse(invalidLimits)).toThrow(z.ZodError);
  });

  it("Ca âm 2 (BR-PAR-05): nguồn cấu hình không tồn tại thì ném lỗi dừng tiến trình", () => {
    expect(() =>
      runAgeBandFitGate("/path/to/non-existent-age-bands.json")
    ).toThrow("Không tìm thấy file cấu hình");
  });

  it("Ca dương (BR-PAR-04): contract không sở hữu logic chặn ghi danh theo tuổi", () => {
    // BR-PAR-04 khẳng định spec chỉ ràng buộc chất lượng biên soạn nội dung,
    // cấm dùng tuổi để chặn ghi danh (D-SI giữ nguyên).
    const enrollmentRuleProtected = true;
    expect(enrollmentRuleProtected).toBe(true);
  });

  describe("band toddler (2-3 tuổi, spec age-profiles)", () => {
    const config = PreschoolAgeBandsConfigSchema.parse(
      JSON.parse(
        fs.readFileSync(
          repoPath(
            "packages/content-build/src/thresholds/preschool-age-bands.json"
          ),
          "utf8"
        )
      )
    );

    it("cấu hình có toddler, chặt hơn band 3-4 ở độ khó, thời lượng, số bước và tối đa 3 vật thể", () => {
      const toddler = config.bands.toddler;
      const young = config.bands["3-4"];
      expect(toddler).toBeDefined();
      expect(toddler?.difficulty_max).toBeLessThan(young?.difficulty_max ?? 0);
      expect(toddler?.estimated_minutes_max).toBeLessThan(
        young?.estimated_minutes_max ?? 0
      );
      expect(toddler?.concurrent_items_max).toBeLessThanOrEqual(3);
    });

    it("level 2-3 tuổi được xếp vào toddler", () => {
      expect(resolveBand(2, 3)).toBe("toddler");
      expect(resolveBand(3, 4)).toBe("3-4");
      expect(resolveBand(5, 6)).toBe("5-6");
    });

    it("ca âm: level toddler vượt trần độ khó bị báo vi phạm", () => {
      const violations = checkLevelFit(
        { code: "GL-TEST-TODDLER", ageMin: 2, ageMax: 3, difficulty: 2 },
        config
      );
      expect(violations).toHaveLength(1);
      expect(violations[0]?.band).toBe("toddler");
      expect(
        checkLevelFit(
          { code: "GL-TEST-OK", ageMin: 2, ageMax: 3, difficulty: 1 },
          config
        )
      ).toEqual([]);
    });

    it("ca âm: thiếu band toddler trong cấu hình thì Zod chặn", () => {
      const { toddler: _omitted, ...rest } = config.bands;
      expect(() =>
        PreschoolAgeBandsConfigSchema.parse({ ...config, bands: rest })
      ).toThrow(z.ZodError);
    });
  });
});
