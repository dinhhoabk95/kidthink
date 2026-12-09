import type {
  AccessTier,
  ActivityKindKey,
  ActivityKindMetadata,
  ActivityProgressStatus,
  AgeStageDefinition,
  AgeStageKey,
  BalanceMetrics,
  DomainDefinition,
  DomainKey,
  HydratedLearningUnit,
  ProgramBlueprint,
  ProgramKey,
  ProgramPatch,
  StrippedLearningUnit,
  ThemeDefinition,
  ThemeKey,
  UnitPhase,
} from "@mindkid/curriculum";

export type ChildProgramSourceType = "static" | "user_program";

export interface ChildSummaryDto {
  readonly uuid: string;
  readonly display_name: string;
  readonly birth_year: number;
  readonly avatar_id: string;
  readonly status: "active" | "archived" | "pending_deletion";
}

export interface AssignedProgramPlanDto {
  readonly source_type: ChildProgramSourceType;
  readonly program_key: ProgramKey;
  readonly user_program_uuid?: string | null;
  readonly program_name_vi: string;
  readonly program_description_vi: string;
  readonly cadence_summary_vi: string;
  readonly recommended_age_stages: readonly AgeStageKey[];
  readonly assigned_at: string;
}

export interface ActivityProgressItemDto {
  readonly activity_key: string;
  readonly title_vi: string;
  readonly kind: ActivityKindKey;
  readonly phase: UnitPhase;
  readonly status: ActivityProgressStatus;
  readonly completed_count: number;
  readonly last_played_at: string | null;
}

export interface UnitProgressItemDto {
  readonly unit_key: string;
  readonly title_vi: string;
  readonly summary_vi: string;
  readonly theme_key: ThemeKey;
  readonly age_stage: AgeStageKey;
  readonly access_tier: AccessTier;
  readonly estimated_minutes: number;
  readonly status: ActivityProgressStatus;
  readonly completed_activity_count: number;
  readonly total_activity_count: number;
  readonly adult_note?: string | null;
  readonly activities: readonly ActivityProgressItemDto[];
}

export interface ScorelessProgressSummaryDto {
  readonly completed_units_count: number;
  readonly total_units_count: number;
  readonly completed_activities_count: number;
  readonly total_activities_count: number;
  readonly last_played_at: string | null;
}

export interface ChildProgramPlanOverviewResponse {
  readonly child: ChildSummaryDto;
  readonly assigned_plan: AssignedProgramPlanDto | null;
  readonly available_programs: readonly ProgramBlueprint[];
  readonly progress_summary: ScorelessProgressSummaryDto;
  readonly units: readonly UnitProgressItemDto[];
  readonly balance: BalanceMetrics | null;
}

export interface AssignChildProgramPlanResponse {
  readonly child_uuid: string;
  readonly assigned_plan: AssignedProgramPlanDto;
  readonly age_note_vi: string | null;
  readonly today_units_count: number;
}

export type TodayPlayUnitDto =
  | {
      readonly locked: false;
      readonly required_tier: null;
      readonly unit: HydratedLearningUnit;
      readonly status: ActivityProgressStatus;
      readonly completed_activity_count: number;
      readonly total_activity_count: number;
      readonly adult_note: string | null;
      readonly activity_progress: readonly ActivityProgressItemDto[];
    }
  | {
      readonly locked: true;
      readonly required_tier: Exclude<AccessTier, "free">;
      readonly unit: StrippedLearningUnit;
      readonly status: ActivityProgressStatus;
      readonly completed_activity_count: number;
      readonly total_activity_count: number;
      readonly adult_note: string | null;
      readonly activity_progress: readonly ActivityProgressItemDto[];
    };

export interface ChildTodayPlayResponse {
  readonly child: ChildSummaryDto;
  readonly has_assigned_plan: boolean;
  readonly assigned_plan: AssignedProgramPlanDto | null;
  readonly user_access_tier: AccessTier;
  readonly today_units: readonly TodayPlayUnitDto[];
  readonly all_completed: boolean;
  readonly progress_summary: ScorelessProgressSummaryDto;
}

export interface RecordChildProgressResponse {
  readonly child_uuid: string;
  readonly unit_key: string;
  readonly activity_key: string;
  readonly status: ActivityProgressStatus;
  readonly completed_count: number;
  readonly last_played_at: string;
  readonly unit_progress: {
    readonly status: ActivityProgressStatus;
    readonly completed_activity_count: number;
    readonly total_activity_count: number;
  };
}

export interface ExploreActivityItemDto {
  readonly activity_key: string;
  readonly title_vi: string;
  readonly summary_vi: string;
  readonly kind: ActivityKindKey;
  readonly phase: UnitPhase;
  readonly access_tier: AccessTier;
  readonly estimated_minutes: number;
  readonly locked: boolean;
  readonly required_tier: Exclude<AccessTier, "free"> | null;
  readonly status: ActivityProgressStatus;
  readonly completed_count: number;
  readonly last_played_at: string | null;
}

export type ExplorePlayUnitDto =
  | {
      readonly locked: false;
      readonly required_tier: null;
      readonly unit: HydratedLearningUnit;
      readonly status: ActivityProgressStatus;
      readonly completed_activity_count: number;
      readonly total_activity_count: number;
      readonly activity_items: readonly ExploreActivityItemDto[];
    }
  | {
      readonly locked: true;
      readonly required_tier: Exclude<AccessTier, "free">;
      readonly unit: StrippedLearningUnit;
      readonly status: ActivityProgressStatus;
      readonly completed_activity_count: number;
      readonly total_activity_count: number;
      readonly activity_items: readonly ExploreActivityItemDto[];
    };

export interface ExploreAppliedFilterDto {
  readonly theme: ThemeKey | null;
  readonly domain: DomainKey | null;
  readonly activity_kind: ActivityKindKey | null;
  readonly age_stage: AgeStageKey | null;
}

export interface ExploreFilterOptionsDto {
  readonly themes: readonly ThemeDefinition[];
  readonly domains: readonly DomainDefinition[];
  readonly activity_kinds: readonly ActivityKindMetadata[];
  readonly age_stages: readonly AgeStageDefinition[];
}

export interface ChildExplorePlayResponse {
  readonly child: ChildSummaryDto;
  readonly user_access_tier: AccessTier;
  readonly applied_filter: ExploreAppliedFilterDto;
  readonly filter_options: ExploreFilterOptionsDto;
  readonly total_units_count: number;
  readonly unlocked_units_count: number;
  readonly locked_units_count: number;
  readonly units: readonly ExplorePlayUnitDto[];
}

export interface UserProgramQuotaDto {
  readonly used: number;
  readonly limit: number | null;
  readonly remaining: number | null;
  readonly is_unlimited: boolean;
  readonly can_create: boolean;
}

export interface CustomizerCatalogActivityDto {
  readonly key: string;
  readonly title_vi: string;
  readonly summary_vi: string;
  readonly kind: ActivityKindKey;
  readonly phase: UnitPhase;
  readonly domain_key: DomainKey;
  readonly age_stage: AgeStageKey;
  readonly access_tier: AccessTier;
  readonly estimated_minutes: number;
  readonly locked: boolean;
}

export interface CustomizerCatalogUnitDto {
  readonly key: string;
  readonly title_vi: string;
  readonly summary_vi: string;
  readonly theme_key: ThemeKey;
  readonly age_stage: AgeStageKey;
  readonly primary_domain_key: DomainKey;
  readonly domain_keys: readonly DomainKey[];
  readonly access_tier: AccessTier;
  readonly estimated_minutes: number;
  readonly activity_keys: readonly string[];
  readonly locked: boolean;
}

export interface UserProgramSummaryDto {
  readonly uuid: string;
  readonly title: string;
  readonly base_program_key: ProgramKey;
  readonly base_program_name_vi: string;
  readonly patch: ProgramPatch;
  readonly balance: BalanceMetrics;
  readonly active_children: readonly ChildSummaryDto[];
  readonly created_at: string;
  readonly updated_at: string;
}

export interface UserCurriculumProgramsResponse {
  readonly user_access_tier: AccessTier;
  readonly quota: UserProgramQuotaDto;
  readonly programs: readonly UserProgramSummaryDto[];
  readonly base_programs: readonly ProgramBlueprint[];
  readonly catalog_units: readonly CustomizerCatalogUnitDto[];
  readonly catalog_activities: readonly CustomizerCatalogActivityDto[];
  readonly children: readonly ChildSummaryDto[];
}

export interface CreateUserProgramResponse {
  readonly program: UserProgramSummaryDto;
  readonly quota: UserProgramQuotaDto;
}

export interface UpdateUserProgramResponse {
  readonly program: UserProgramSummaryDto;
}

export interface DeleteUserProgramResponse {
  readonly deleted_uuid: string;
  readonly quota: UserProgramQuotaDto;
}

export type MilestoneLevelDto = "not_yet" | "with_prompt" | "confident";

export interface MilestoneObservationDto {
  readonly skill_key: string;
  readonly activity_key: string | null;
  readonly observation_key: string | null;
  readonly behavior_vi: string | null;
  /** `null` khi trạng thái DB (`emerging`) không có mức tương ứng ở UI v2. */
  readonly level: MilestoneLevelDto | null;
  readonly observed_at: string;
  readonly note: string | null;
}

export interface RecordMilestoneObservationResponse {
  readonly child_uuid: string;
  readonly observation: MilestoneObservationDto;
}

export interface ListMilestoneObservationsResponse {
  readonly child_uuid: string;
  readonly observations: readonly MilestoneObservationDto[];
}
