import {
  type AgeStageKey,
  buildMilestoneSkillKey,
  CURRICULUM_CATALOG,
  canAccessTier,
  getActivity,
  type MilestoneCheckActivity,
  type MilestoneLevel,
} from "@mindkid/curriculum";
import type {
  MilestoneObservationEntity,
  MilestoneObservationStatus,
} from "@mindkid/db";
import { TierLockedError } from "@mindkid/errors/billing";
import { ValidationError } from "@mindkid/errors/common";
import type { AgeProfile } from "@mindkid/shared";
import type { H3Event } from "h3";
import {
  assertActiveChild,
  resolveUserAccessTier,
} from "#server/services/curriculum-v2-plan-service";
import { useRepositories } from "#server/utils/repositories";
import type {
  ListMilestoneObservationsResponse,
  MilestoneLevelDto,
  MilestoneObservationDto,
  RecordMilestoneObservationResponse,
} from "#shared/types/curriculum-v2";

export interface RecordChildMilestoneObservationParams {
  readonly event: H3Event;
  readonly userId: number;
  readonly childUuid: string;
  readonly activityKey: string;
  readonly observationKey: string;
  readonly level: MilestoneLevel;
  readonly note?: string;
}

export interface ListChildMilestoneObservationsParams {
  readonly event: H3Event;
  readonly userId: number;
  readonly childUuid: string;
}

const AGE_PROFILE_BY_STAGE: Readonly<Record<AgeStageKey, AgeProfile>> = {
  "toddler-2-3": "toddler",
  "mam-3-4": "young-preschool",
  "choi-4-5": "middle-preschool",
  "pre-k-5-6": "pre-k",
};

const STATUS_BY_LEVEL: Readonly<
  Record<MilestoneLevel, MilestoneObservationStatus>
> = {
  not_yet: "not_yet",
  with_prompt: "developing",
  confident: "consistent",
};

function levelFromStatus(status: string): MilestoneLevelDto | null {
  if (status === "not_yet") {
    return "not_yet";
  }
  if (status === "developing") {
    return "with_prompt";
  }
  if (status === "consistent") {
    return "confident";
  }
  return null;
}

interface CatalogObservationRef {
  readonly activityKey: string;
  readonly observationKey: string;
  readonly behaviorVi: string;
}

function buildCatalogObservationIndex(): ReadonlyMap<
  string,
  CatalogObservationRef
> {
  const index = new Map<string, CatalogObservationRef>();
  for (const activity of CURRICULUM_CATALOG.activities) {
    if (activity.kind !== "milestone-check") {
      continue;
    }
    for (const item of activity.payload.observations) {
      index.set(buildMilestoneSkillKey(activity, item.observation_key), {
        activityKey: activity.key,
        observationKey: item.observation_key,
        behaviorVi: item.behavior_vi,
      });
    }
  }
  return index;
}

function toObservationDto(
  row: MilestoneObservationEntity,
  index: ReadonlyMap<string, CatalogObservationRef>
): MilestoneObservationDto {
  const ref = index.get(row.skillKey);
  return {
    skill_key: row.skillKey,
    activity_key: ref?.activityKey ?? null,
    observation_key: ref?.observationKey ?? null,
    behavior_vi: ref?.behaviorVi ?? null,
    level: levelFromStatus(row.status),
    observed_at: row.observedAt.toISOString(),
    note: row.note,
  };
}

function requireMilestoneActivity(activityKey: string): MilestoneCheckActivity {
  const activity = getActivity(activityKey);
  if (activity?.kind !== "milestone-check") {
    throw new ValidationError([
      {
        path: "activity_key",
        message: "Hoạt động không phải thẻ quan sát phát triển.",
      },
    ]);
  }
  return activity;
}

export async function recordChildMilestoneObservation(
  params: RecordChildMilestoneObservationParams
): Promise<RecordMilestoneObservationResponse> {
  const child = await assertActiveChild({
    event: params.event,
    userId: params.userId,
    childUuid: params.childUuid,
    requireActiveCookieMatch: true,
  });

  const activity = requireMilestoneActivity(params.activityKey);
  const item = activity.payload.observations.find(
    (entry) => entry.observation_key === params.observationKey
  );
  if (!item) {
    throw new ValidationError([
      {
        path: "observation_key",
        message: "Hành vi quan sát không thuộc hoạt động đã chọn.",
      },
    ]);
  }

  const userAccessTier = await resolveUserAccessTier(params.userId);
  if (!canAccessTier(userAccessTier, activity.access_tier)) {
    throw new TierLockedError({ access_tier: activity.access_tier });
  }

  const repos = useRepositories();
  const saved = await repos.milestones.upsert({
    childProfileId: child.id,
    skillKey: buildMilestoneSkillKey(activity, item.observation_key),
    referenceAgeProfile: AGE_PROFILE_BY_STAGE[activity.age_stage],
    status: STATUS_BY_LEVEL[params.level],
    observedAt: new Date(),
    // Ghi chú chỉ có khoảng trắng (đã trim ở route) coi như không có ghi chú.
    note: params.note && params.note.length > 0 ? params.note : null,
  });

  return {
    child_uuid: child.uuid,
    observation: toObservationDto(saved, buildCatalogObservationIndex()),
  };
}

export async function listChildMilestoneObservations(
  params: ListChildMilestoneObservationsParams
): Promise<ListMilestoneObservationsResponse> {
  const child = await assertActiveChild({
    event: params.event,
    userId: params.userId,
    childUuid: params.childUuid,
    requireActiveCookieMatch: false,
  });

  const repos = useRepositories();
  const rows = await repos.milestones.listByChild(child.id);
  const index = buildCatalogObservationIndex();
  const sorted = [...rows].sort(
    (a, b) => b.observedAt.getTime() - a.observedAt.getTime() || b.id - a.id
  );

  return {
    child_uuid: child.uuid,
    observations: sorted.map((row) => toObservationDto(row, index)),
  };
}
