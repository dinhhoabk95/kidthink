import { readRecentLocalBackupLogs } from "#server/services/system-status-service";
import { useOwnerRepositories } from "#server/utils/repositories";

export interface PendingSourceMetric {
  readonly status: "pending_source";
  readonly owner_step: string;
}

export interface MetricWithComparison {
  readonly current: number;
  readonly prev: number;
  readonly change_percent: number | null;
}

export interface DashboardContentMetrics {
  readonly skills_without_levels: {
    readonly count: number;
    readonly is_feedback: true;
  };
  readonly levels_high_drop_rate: {
    readonly count: number;
    readonly is_feedback: true;
  };
  readonly curriculum_weeks_incomplete: PendingSourceMetric & {
    readonly is_feedback: true;
  };
  readonly published_levels: { readonly count: number };
  readonly draft_levels: { readonly count: number };
}

export interface DashboardResponseSuperAdmin {
  readonly as_of: string;
  readonly todo: {
    readonly pending_payments: { readonly count: number };
    readonly pending_content: { readonly count: number };
    readonly open_alerts: {
      readonly count: number;
      readonly items: Array<{
        readonly name: string;
        readonly severity: "P0" | "P1" | "P2";
        readonly triggered_at: string;
        readonly message: string;
      }>;
    };
  };
  readonly growth: {
    readonly new_users_7d: MetricWithComparison;
    readonly active_users_7d: MetricWithComparison;
    readonly active_child_profiles: MetricWithComparison;
    readonly active_subscriptions: { readonly current: number };
    readonly monthly_revenue: { readonly current_vnd: number };
  };
  readonly content: DashboardContentMetrics;
  readonly system: {
    readonly last_backup: {
      readonly as_of: string | null;
      readonly status: "completed" | "verified" | "failed" | "pending";
      readonly verified: boolean;
    };
    readonly llm_cost_month: PendingSourceMetric;
  };
}

export interface DashboardResponseContentReviewer {
  readonly as_of: string;
  readonly content: DashboardContentMetrics;
}

export type DashboardApiResponse =
  | DashboardResponseSuperAdmin
  | DashboardResponseContentReviewer;

export const CONTENT_KPI_THRESHOLDS = {
  HIGH_ABANDONMENT_RATE: 0.4,
  LOW_ACCURACY_RATE: 0.3,
  LOW_PLAY_COUNT: 5,
} as const;

export interface ManagerLevelAnalyticsItem {
  readonly level_code: string;
  readonly content_version: 1;
  readonly date_ict: string;
  readonly plays_count: number;
  readonly completions_count: number;
  readonly abandoned_count: number;
  readonly avg_duration_seconds: number;
  readonly avg_hints_used: number;
  readonly kpi_alerts: {
    readonly high_abandonment: boolean;
    readonly low_accuracy: boolean;
    readonly low_plays: boolean;
  };
}

export interface ManagerLevelAnalyticsResult {
  readonly items: readonly ManagerLevelAnalyticsItem[];
  readonly count: number;
  readonly limit: number;
}

async function resolveManagerDashboardAsOf(): Promise<string> {
  const repos = useOwnerRepositories();
  const [latestChildUpdatedAt, latestLevelUpdatedAt] = await Promise.all([
    repos.analyticsRollup.findLatestChildStatUpdatedAt(),
    repos.analyticsRollup.findLatestLevelStatUpdatedAt(),
  ]);

  const candidateDates = [latestChildUpdatedAt, latestLevelUpdatedAt].filter(
    (d): d is Date => Boolean(d)
  );

  if (candidateDates.length > 0) {
    const maxDate = new Date(
      Math.max(...candidateDates.map((d) => d.getTime()))
    );
    return maxDate.toISOString();
  }
  return new Date().toISOString();
}

async function queryManagerContentMetrics(): Promise<DashboardContentMetrics> {
  const repos = useOwnerRepositories();
  const [
    skillLevelCounts,
    allSkillsList,
    levelsHighDropRateCount,
    publishedLevelsCount,
  ] = await Promise.all([
    repos.tagging.countDistinctGameLevelsBySkill(),
    repos.taxonomy.listSkills(),
    repos.analyticsRollup.countHighDropLevels(0.4),
    repos.gameLevels.countAll(),
  ]);

  const skillsWithoutLevelsCount = allSkillsList.filter(
    (s) => !skillLevelCounts.has(s.id)
  ).length;

  return {
    skills_without_levels: {
      count: skillsWithoutLevelsCount,
      is_feedback: true,
    },
    levels_high_drop_rate: {
      count: levelsHighDropRateCount,
      is_feedback: true,
    },
    curriculum_weeks_incomplete: {
      status: "pending_source",
      owner_step: "P3.3",
      is_feedback: true,
    },
    published_levels: {
      count: publishedLevelsCount,
    },
    draft_levels: {
      count: 0,
    },
  };
}

async function queryManagerGrowthMetrics() {
  const repos = useOwnerRepositories();
  const nowMs = Date.now();
  const sevenDaysAgo = new Date(nowMs - 7 * 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(nowMs - 14 * 24 * 60 * 60 * 1000);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    newUsersCurrent,
    newUsersPrev,
    activeChildCurrent,
    activeChildPrev,
    activeSubsCurrent,
    revenueByPackage,
  ] = await Promise.all([
    repos.users.countCreatedInRange({ from: sevenDaysAgo }),
    repos.users.countCreatedInRange({
      from: fourteenDaysAgo,
      to: sevenDaysAgo,
      toExclusive: true,
    }),
    repos.analyticsRollup.countActiveChildrenBetween(sevenDaysAgo),
    repos.analyticsRollup.countActiveChildrenBetween(
      fourteenDaysAgo,
      sevenDaysAgo
    ),
    repos.entitlements.countActiveAll(),
    repos.orders.sumApprovedRevenueByPackage(startOfMonth),
  ]);

  const newUsersChange =
    newUsersPrev > 0
      ? Math.round(((newUsersCurrent - newUsersPrev) / newUsersPrev) * 100)
      : null;

  const activeChildChange =
    activeChildPrev > 0
      ? Math.round(
          ((activeChildCurrent - activeChildPrev) / activeChildPrev) * 100
        )
      : null;

  const monthlyRevenueVnd = Object.values(revenueByPackage).reduce(
    (sum, amt) => sum + amt,
    0
  );

  return {
    new_users_7d: {
      current: newUsersCurrent,
      prev: newUsersPrev,
      change_percent: newUsersChange,
    },
    active_users_7d: {
      current: newUsersCurrent,
      prev: newUsersPrev,
      change_percent: newUsersChange,
    },
    active_child_profiles: {
      current: activeChildCurrent,
      prev: activeChildPrev,
      change_percent: activeChildChange,
    },
    active_subscriptions: {
      current: activeSubsCurrent,
    },
    monthly_revenue: {
      current_vnd: monthlyRevenueVnd,
    },
  };
}

function queryManagerSystemMetrics() {
  const latestRows = readRecentLocalBackupLogs(1);
  const latest = latestRows[0];

  let backupStatus: "completed" | "verified" | "failed" | "pending" = "pending";
  if (latest?.status === "success") {
    backupStatus = "completed";
  } else if (latest?.status === "failed") {
    backupStatus = "failed";
  }

  const verified = Boolean(latest?.restoredRows && latest.restoredRows > 0);

  return Promise.resolve({
    last_backup: {
      as_of: latest?.startedAt ? latest.startedAt.toISOString() : null,
      status: backupStatus,
      verified,
    },
    llm_cost_month: {
      status: "pending_source" as const,
      owner_step: "P4",
    },
  });
}

export async function getManagerDashboard(
  role: "super_admin" | "content_reviewer"
): Promise<DashboardApiResponse> {
  const repos = useOwnerRepositories();
  const [asOf, content] = await Promise.all([
    resolveManagerDashboardAsOf(),
    queryManagerContentMetrics(),
  ]);

  if (role === "content_reviewer") {
    return {
      as_of: asOf,
      content,
    };
  }

  const [growth, system, pendingStats] = await Promise.all([
    queryManagerGrowthMetrics(),
    queryManagerSystemMetrics(),
    repos.orders.countPendingStats(),
  ]);

  return {
    as_of: asOf,
    todo: {
      pending_payments: {
        count: pendingStats.totalActionable,
      },
      pending_content: {
        count: 0,
      },
      open_alerts: {
        count: 0,
        items: [],
      },
    },
    growth,
    content,
    system,
  };
}

export async function getManagerLevelAnalytics(query: {
  readonly from?: string;
  readonly to?: string;
  readonly limit?: number;
}): Promise<ManagerLevelAnalyticsResult> {
  const rawLimit = query.limit ? Number(query.limit) : 50;
  const limit = Math.min(
    Math.max(1, Number.isInteger(rawLimit) ? rawLimit : 50),
    100
  );

  const repos = useOwnerRepositories();
  const rows = await repos.analyticsRollup.listLevelDailyStats({
    fromDateIct: query.from,
    toDateIct: query.to,
    limit,
  });

  const items: ManagerLevelAnalyticsItem[] = rows.map((row) => {
    const total = row.playsCount || 0;
    const abandonRate = total > 0 ? row.abandonedCount / total : 0;
    const completionRate = total > 0 ? row.completionsCount / total : 0;

    return {
      level_code: row.levelCode,
      content_version: 1,
      date_ict: row.dateIct,
      plays_count: row.playsCount,
      completions_count: row.completionsCount,
      abandoned_count: row.abandonedCount,
      avg_duration_seconds: row.avgDurationSeconds,
      avg_hints_used: row.avgHintsUsed,
      kpi_alerts: {
        high_abandonment:
          abandonRate > CONTENT_KPI_THRESHOLDS.HIGH_ABANDONMENT_RATE,
        low_accuracy: completionRate < CONTENT_KPI_THRESHOLDS.LOW_ACCURACY_RATE,
        low_plays: total < CONTENT_KPI_THRESHOLDS.LOW_PLAY_COUNT,
      },
    };
  });

  return {
    items,
    count: items.length,
    limit,
  };
}
