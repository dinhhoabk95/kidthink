import type {
  AccessTier,
  ActivityKindKey,
  ActivityProgressStatus,
  AgeStageKey,
  BalanceMetrics,
  HydratedLearningUnit,
  ProgramBlueprint,
  ProgramKey,
  StrippedLearningUnit,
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
