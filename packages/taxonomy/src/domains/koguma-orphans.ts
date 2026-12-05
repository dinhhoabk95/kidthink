/**
 * Cổng chương trình `koguma-vn` (spec `taxonomy-domains`, requirement "Chương trình Koguma
 * gắn theo domain"): mỗi học phần phải gắn một skill chính theo khóa mới và khóa đó phải
 * trỏ tới một skill thật. Học phần không đạt là "mồ côi".
 */

export interface KogumaUnitRef {
  readonly unit_code: string;
  readonly primary_skill_key: string;
}

export interface OrphanUnit {
  readonly unit_code: string;
  readonly primary_skill_key: string;
  readonly reason: "empty-key" | "unknown-skill";
}

export function findOrphanUnits(
  units: readonly KogumaUnitRef[],
  knownSkillKeys: ReadonlySet<string>
): OrphanUnit[] {
  const orphans: OrphanUnit[] = [];
  for (const unit of units) {
    if (unit.primary_skill_key.length === 0) {
      orphans.push({ ...unit, reason: "empty-key" });
    } else if (!knownSkillKeys.has(unit.primary_skill_key)) {
      orphans.push({ ...unit, reason: "unknown-skill" });
    }
  }
  return orphans;
}
