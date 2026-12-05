import { z } from "zod";
import { AGE_PROFILES, type AgeProfile } from "./age-bands.js";

/**
 * Quan sát mốc phát triển (spec `milestone-observation`, change `pedagogy-taxonomy`).
 *
 * Ba trạng thái mô tả, KHÔNG thang điểm, KHÔNG chẩn đoán, KHÔNG so sánh với trẻ khác.
 * Dữ liệu thuộc hồ sơ bé: xóa khi hồ sơ bé bị purge.
 */

export const MILESTONE_STATUSES = [
  "emerging",
  "developing",
  "consistent",
] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

/** Nhãn mô tả hiển thị cho phụ huynh; không dùng số hay xếp hạng. */
export const MILESTONE_STATUS_LABEL_VI: Readonly<
  Record<MilestoneStatus, string>
> = {
  emerging: "Bắt đầu xuất hiện",
  developing: "Đang hình thành",
  consistent: "Đã thấy thường xuyên",
};

const SEGMENT = "[a-z]+(?:-[a-z]+)*";
const SKILL_KEY_PATTERN = new RegExp(`^${SEGMENT}(?:\\.${SEGMENT}){2}$`);
const MILESTONE_KEY_PATTERN = new RegExp(`^${SEGMENT}$`);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** `.strict()` để mọi trường kiểu `score`, `rank`, `percentile` bị từ chối. */
export const milestoneObservationSchema = z
  .object({
    child_uuid: z.string().min(1),
    /** Slug mô tả mốc, ví dụ `jump-with-both-feet`. */
    milestone_key: z.string().regex(MILESTONE_KEY_PATTERN),
    skill_key: z.string().regex(SKILL_KEY_PATTERN),
    /** Hồ sơ tuổi tham chiếu của mốc (không phải hồ sơ của bé). */
    reference_age_profile: z.enum(AGE_PROFILES),
    status: z.enum(MILESTONE_STATUSES),
    observed_on: z.string().regex(ISO_DATE),
    note: z.string().max(280).optional(),
  })
  .strict();

export type MilestoneObservation = z.infer<typeof milestoneObservationSchema>;

export type MilestoneParseResult =
  | { readonly ok: true; readonly observation: MilestoneObservation }
  | { readonly ok: false; readonly issues: readonly string[] };

export function parseMilestoneObservation(raw: object): MilestoneParseResult {
  const result = milestoneObservationSchema.safeParse(raw);
  if (result.success) {
    return { ok: true, observation: result.data };
  }
  return {
    ok: false,
    issues: result.error.issues.map(
      (i) => `${i.path.map(String).join(".")}: ${i.message}`
    ),
  };
}

/** Mốc `emerging`/`developing` là đầu vào gợi ý hoạt động tiếp theo (spec "Gợi ý hoạt động theo mốc"). */
export function suggestionSkillKeys(
  observations: readonly MilestoneObservation[]
): string[] {
  const keys = new Set<string>();
  for (const o of observations) {
    if (o.status === "emerging" || o.status === "developing") {
      keys.add(o.skill_key);
    }
  }
  return [...keys];
}

/** Mốc vượt hồ sơ tuổi của bé chỉ ghi nhận, không gắn nhãn "vượt chuẩn" hay "chậm". */
export function isAboveChildProfile(
  observation: Pick<MilestoneObservation, "reference_age_profile">,
  childProfile: AgeProfile
): boolean {
  return (
    AGE_PROFILES.indexOf(observation.reference_age_profile) >
    AGE_PROFILES.indexOf(childProfile)
  );
}

/**
 * Kho quan sát trừu tượng. Persistence thật (bảng DB) thuộc change sau; purge hồ sơ bé
 * gọi `purgeChildMilestones` để mọi mốc của bé bị xóa theo lịch purge hiện hành.
 */
export interface MilestoneObservationStore {
  deleteByChild(childUuid: string): number;
}

export function purgeChildMilestones(
  store: MilestoneObservationStore,
  childUuid: string
): number {
  return store.deleteByChild(childUuid);
}

/** Kho trong bộ nhớ cho test và dev. */
export class InMemoryMilestoneStore implements MilestoneObservationStore {
  private readonly rows: MilestoneObservation[] = [];

  add(observation: MilestoneObservation): void {
    this.rows.push(observation);
  }

  listByChild(childUuid: string): MilestoneObservation[] {
    return this.rows.filter((r) => r.child_uuid === childUuid);
  }

  deleteByChild(childUuid: string): number {
    let removed = 0;
    for (let i = this.rows.length - 1; i >= 0; i -= 1) {
      if (this.rows[i]?.child_uuid === childUuid) {
        this.rows.splice(i, 1);
        removed += 1;
      }
    }
    return removed;
  }
}
