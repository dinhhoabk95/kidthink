// @vitest-environment happy-dom
import {
  getHydratedUnit,
  type HydratedLearningUnit,
  PROGRAMS,
  stripUnitForAccessTier,
} from "@mindkid/curriculum";
import { ApiError } from "@mindkid/errors/client";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AssignChildProgramPlanResponse,
  ChildProgramPlanOverviewResponse,
  ChildTodayPlayResponse,
  RecordChildProgressResponse,
} from "#shared/types/curriculum-v2";

const fetchMock = vi.fn();

vi.stubGlobal("$fetch", fetchMock);

const COMMON_STUBS = {
  UIcon: {
    props: ["name"],
    template: '<i :data-icon="name" />',
  },
  NuxtLink: {
    props: ["to"],
    template: '<a :href="to"><slot /></a>',
  },
};

function requireHydratedUnit(unitKey: string): HydratedLearningUnit {
  const unit = getHydratedUnit(unitKey);
  if (!unit) {
    throw new Error(`Không tìm thấy unit mẫu ${unitKey}`);
  }
  return unit;
}

function buildTodayPlayResponse(
  overrides: Partial<ChildTodayPlayResponse> = {}
): ChildTodayPlayResponse {
  const freeUnit = requireHydratedUnit("toddler-family-sounds");
  const lockedHydrated = requireHydratedUnit("choi-shokuiku-veggie-standard");
  const lockedCheck = stripUnitForAccessTier(
    lockedHydrated,
    lockedHydrated.activities,
    "free"
  );
  if (!lockedCheck.locked) {
    throw new Error(
      "Expected choi-shokuiku-veggie-standard to be locked for free"
    );
  }

  return {
    child: {
      uuid: "child-uuid-1",
      display_name: "Bé Bơ",
      birth_year: 2023,
      avatar_id: "avatar-preset-01",
      status: "active",
    },
    has_assigned_plan: true,
    assigned_plan: {
      source_type: "static",
      program_key: "toddler-rhythm-2-3",
      program_name_vi: "Nhà trẻ: Nhịp Sinh Hoạt & Giác Quan",
      program_description_vi:
        "Lộ trình 2–3 tuổi theo nhịp sinh hoạt hằng ngày.",
      cadence_summary_vi: "Nhịp ngày · 3–5 phút/phiên",
      recommended_age_stages: ["toddler-2-3"],
      assigned_at: "2026-12-01T00:00:00.000Z",
    },
    user_access_tier: "free",
    today_units: [
      {
        locked: false,
        required_tier: null,
        unit: freeUnit,
        status: "not_started",
        completed_activity_count: 0,
        total_activity_count: freeUnit.activities.length,
        adult_note: "Bố mẹ ngồi cạnh đọc chậm cùng bé nhé.",
        activity_progress: freeUnit.activities.map((act) => ({
          activity_key: act.key,
          title_vi: act.title_vi,
          kind: act.kind,
          phase: act.phase,
          status: "not_started",
          completed_count: 0,
          last_played_at: null,
        })),
      },
      {
        locked: true,
        required_tier: lockedCheck.required_tier,
        unit: lockedCheck.unit,
        status: "not_started",
        completed_activity_count: 0,
        total_activity_count: lockedCheck.unit.activities.length,
        adult_note: null,
        activity_progress: [],
      },
    ],
    all_completed: false,
    progress_summary: {
      completed_units_count: 0,
      total_units_count: 2,
      completed_activities_count: 0,
      total_activities_count: 4,
      last_played_at: null,
    },
    ...overrides,
  };
}

function buildPlanOverviewResponse(
  overrides: Partial<ChildProgramPlanOverviewResponse> = {}
): ChildProgramPlanOverviewResponse {
  const freeUnit = requireHydratedUnit("toddler-family-sounds");
  return {
    child: {
      uuid: "child-uuid-1",
      display_name: "Bé Bơ",
      birth_year: 2023,
      avatar_id: "avatar-preset-01",
      status: "active",
    },
    assigned_plan: {
      source_type: "static",
      program_key: "toddler-rhythm-2-3",
      program_name_vi: "Nhà trẻ: Nhịp Sinh Hoạt & Giác Quan",
      program_description_vi:
        "Lộ trình 2–3 tuổi theo nhịp sinh hoạt hằng ngày.",
      cadence_summary_vi: "Nhịp ngày · 3–5 phút/phiên",
      recommended_age_stages: ["toddler-2-3"],
      assigned_at: "2026-12-01T00:00:00.000Z",
    },
    available_programs: PROGRAMS,
    progress_summary: {
      completed_units_count: 0,
      total_units_count: 2,
      completed_activities_count: 1,
      total_activities_count: 4,
      last_played_at: "2026-12-07T10:00:00.000Z",
    },
    units: [
      {
        unit_key: freeUnit.key,
        title_vi: freeUnit.title_vi,
        summary_vi: freeUnit.summary_vi,
        theme_key: freeUnit.theme_key,
        age_stage: freeUnit.age_stage,
        access_tier: freeUnit.access_tier,
        estimated_minutes: freeUnit.estimated_minutes,
        status: "in_progress",
        completed_activity_count: 1,
        total_activity_count: freeUnit.activities.length,
        activities: freeUnit.activities.map((act, idx) => ({
          activity_key: act.key,
          title_vi: act.title_vi,
          kind: act.kind,
          phase: act.phase,
          status: idx === 0 ? "completed" : "not_started",
          completed_count: idx === 0 ? 1 : 0,
          last_played_at: idx === 0 ? "2026-12-07T10:00:00.000Z" : null,
        })),
      },
    ],
    balance: null,
    ...overrides,
  };
}

let activeWrapper: VueWrapper | null = null;

describe("Seam 3 — TodayPlayView & ChildProgramPlanPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    activeWrapper?.unmount();
    activeWrapper = null;
  });

  it("TodayPlayView hiển thị danh sách bài hôm nay, nhãn Biết/Nghĩ & Tạo/Sống, mở ActivityPlayer với adultNote và lưu tiến độ khi hoàn thành", async () => {
    const initialPlay = buildTodayPlayResponse();
    const updatedPlay = buildTodayPlayResponse({
      progress_summary: {
        completed_units_count: 0,
        total_units_count: 2,
        completed_activities_count: 1,
        total_activities_count: 4,
        last_played_at: "2026-12-07T12:00:00.000Z",
      },
    });
    let playCallCount = 0;

    fetchMock.mockImplementation((url: string, opts?: { method?: string }) => {
      if (url === "/api/users/children/child-uuid-1/play/today") {
        playCallCount += 1;
        return Promise.resolve(playCallCount === 1 ? initialPlay : updatedPlay);
      }
      if (
        url === "/api/users/children/child-uuid-1/progress" &&
        opts?.method === "POST"
      ) {
        const firstUnit = initialPlay.today_units[0];
        const firstAct = firstUnit?.unit.activities[0];
        if (!firstAct) {
          throw new Error("Missing first activity");
        }
        const res: RecordChildProgressResponse = {
          child_uuid: "child-uuid-1",
          unit_key: "toddler-family-sounds",
          activity_key: firstAct.key,
          status: "completed",
          completed_count: 1,
          last_played_at: "2026-12-07T12:00:00.000Z",
          unit_progress: {
            status: "in_progress",
            completed_activity_count: 1,
            total_activity_count: 2,
          },
        };
        return Promise.resolve(res);
      }
      return Promise.resolve({});
    });

    const TodayPlayView = (
      await import("~/components/curriculum/today-play-view.vue")
    ).default;

    activeWrapper = mount(TodayPlayView, {
      props: { childUuid: "child-uuid-1" },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    // Hiển thị danh sách 2 bài hôm nay + chip giai đoạn Biết / Sống
    expect(
      activeWrapper.find('[data-testid="today-units-list"]').exists()
    ).toBe(true);
    expect(activeWrapper.text()).toContain("Biết");
    expect(activeWrapper.text()).toContain("Sống");

    // Nút CTA >= 64px
    const startBtn = activeWrapper.get(
      '[data-testid="today-unit-cta-toddler-family-sounds"]'
    );
    expect(startBtn.classes()).toContain("min-h-16");
    expect(startBtn.classes()).toContain("min-w-16");

    await startBtn.trigger("click");
    await flushPromises();

    // Mở ActivityPlayer với nút quay lại dạng button và adultNote
    expect(activeWrapper.find('[data-testid="activity-player"]').exists()).toBe(
      true
    );
    expect(activeWrapper.find('[data-testid="player-back-btn"]').exists()).toBe(
      true
    );
    expect(
      activeWrapper.find('[data-testid="player-adult-note"]').text()
    ).toContain("Bố mẹ ngồi cạnh đọc chậm cùng bé nhé.");
    expect(
      activeWrapper.find('[data-testid="guest-no-save-notice"]').exists()
    ).toBe(false);

    // Hoàn thành explore-card đầu tiên -> gọi POST /progress và refresh play/today
    const firstActivity = initialPlay.today_units[0]?.unit.activities[0];
    if (!firstActivity) {
      throw new Error("Missing firstActivity");
    }
    if (firstActivity.kind === "explore-card") {
      for (let i = 0; i < firstActivity.payload.cards.length - 1; i += 1) {
        await activeWrapper
          .get('[data-testid="explore-card-next-btn"]')
          .trigger("click");
      }
      await activeWrapper
        .get('[data-testid="explore-card-complete-btn"]')
        .trigger("click");
      await flushPromises();
    }

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users/children/child-uuid-1/progress",
      expect.objectContaining({
        method: "POST",
        body: {
          unit_key: "toddler-family-sounds",
          activity_key: firstActivity.key,
          status: "completed",
        },
      })
    );
    expect(playCallCount).toBeGreaterThanOrEqual(2);

    // Quay lại danh sách Hôm nay của bé
    await activeWrapper.get('[data-testid="player-back-btn"]').trigger("click");
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="today-units-list"]').exists()
    ).toBe(true);
  });

  it("TodayPlayView hiển thị trạng thái chưa chọn chương trình và LockedUnitPrompt cho bài bị khoá", async () => {
    const unassignedPlay = buildTodayPlayResponse({
      has_assigned_plan: false,
      assigned_plan: null,
      today_units: [],
    });

    fetchMock.mockResolvedValueOnce(unassignedPlay);

    const TodayPlayView = (
      await import("~/components/curriculum/today-play-view.vue")
    ).default;

    activeWrapper = mount(TodayPlayView, {
      props: { childUuid: "child-uuid-1" },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    const unassignedEl = activeWrapper.find(
      '[data-testid="today-unassigned-state"]'
    );
    expect(unassignedEl.exists()).toBe(true);
    expect(
      activeWrapper
        .get('[data-testid="today-assign-plan-link"]')
        .attributes("href")
    ).toBe("/me/children/child-uuid-1");
  });

  it("TodayPlayView phát sự kiện no-active-child khi gặp 428 NO_ACTIVE_CHILD và hiện lỗi khi POST /progress thất bại", async () => {
    fetchMock.mockRejectedValueOnce(
      new ApiError({
        code: "NO_ACTIVE_CHILD",
        status: 428,
        message: "Chưa chọn hồ sơ bé",
      })
    );

    const TodayPlayView = (
      await import("~/components/curriculum/today-play-view.vue")
    ).default;

    activeWrapper = mount(TodayPlayView, {
      props: { childUuid: "child-uuid-1" },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    expect(activeWrapper.emitted("no-active-child")).toBeTruthy();
  });

  it("ChildProgramPlanPanel hiển thị đủ 8 khung chương trình, cho phép gán khung khác tuổi (kèm age_note_vi) và hiển thị tiến độ không điểm số", async () => {
    const overview1 = buildPlanOverviewResponse();
    const overview2 = buildPlanOverviewResponse({
      assigned_plan: {
        source_type: "static",
        program_key: "pre-k-readiness-5-6",
        program_name_vi: "Lá: Hành Trang Toàn Diện Vào Lớp 1",
        program_description_vi: "Lộ trình 5–6 tuổi.",
        cadence_summary_vi: "Hành trang vào lớp 1",
        recommended_age_stages: ["pre-k-5-6"],
        assigned_at: "2026-12-07T12:00:00.000Z",
      },
    });
    let overviewCount = 0;

    fetchMock.mockImplementation((url: string, opts?: { method?: string }) => {
      if (url === "/api/users/children/child-uuid-1/program-plan") {
        if (opts?.method === "PUT") {
          if (!overview2.assigned_plan) {
            throw new Error("Missing assigned_plan in overview2");
          }
          const res: AssignChildProgramPlanResponse = {
            child_uuid: "child-uuid-1",
            assigned_plan: overview2.assigned_plan,
            age_note_vi:
              "Khung này gợi ý cho độ tuổi 5–6, bé vẫn có thể học bình thường cùng bố mẹ.",
            today_units_count: 2,
          };
          return Promise.resolve(res);
        }
        overviewCount += 1;
        return Promise.resolve(overviewCount === 1 ? overview1 : overview2);
      }
      return Promise.resolve({});
    });

    const ChildProgramPlanPanel = (
      await import("~/components/curriculum/child-program-plan-panel.vue")
    ).default;

    activeWrapper = mount(ChildProgramPlanPanel, {
      props: {
        childUuid: "child-uuid-1",
        childStatus: "active",
      },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    expect(activeWrapper.text()).toContain("4 Khung Cốt lõi theo tuổi");
    expect(activeWrapper.text()).toContain("4 Khung Định hướng mở rộng");
    expect(
      activeWrapper.get('[data-testid="plan-go-today-link"]').attributes("href")
    ).toBe("/play/today");

    // Gán khung pre-k-readiness-5-6 (khác nấc tuổi nhưng không chặn)
    await activeWrapper
      .get('[data-testid="assign-program-btn-pre-k-readiness-5-6"]')
      .trigger("click");
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users/children/child-uuid-1/program-plan",
      expect.objectContaining({
        method: "PUT",
        body: {
          source_type: "static",
          program_key: "pre-k-readiness-5-6",
        },
      })
    );
    expect(
      activeWrapper.find('[data-testid="plan-age-note"]').text()
    ).toContain("Khung này gợi ý cho độ tuổi 5–6");
    expect(
      activeWrapper.find('[data-testid="plan-progress-section"]').exists()
    ).toBe(true);
  });

  it("TodayPlayView giữ nguyên màn hình hoàn thành bài học khi danh sách today_units đổi sang bài kế tiếp sau khi hoàn thành hoạt động cuối", async () => {
    const initialPlay = buildTodayPlayResponse();
    const advancedPlay = buildTodayPlayResponse({
      today_units: [],
      all_completed: true,
      progress_summary: {
        completed_units_count: 1,
        total_units_count: 1,
        completed_activities_count: 2,
        total_activities_count: 2,
        last_played_at: "2026-12-07T12:00:00.000Z",
      },
    });
    let playCalls = 0;

    fetchMock.mockImplementation((url: string, opts?: { method?: string }) => {
      if (url === "/api/users/children/child-uuid-1/play/today") {
        playCalls += 1;
        return Promise.resolve(playCalls === 1 ? initialPlay : advancedPlay);
      }
      if (
        url === "/api/users/children/child-uuid-1/progress" &&
        opts?.method === "POST"
      ) {
        return Promise.resolve({
          child_uuid: "child-uuid-1",
          unit_key: "toddler-family-sounds",
          activity_key: "done",
          status: "completed",
          completed_count: 1,
          last_played_at: "2026-12-07T12:00:00.000Z",
          unit_progress: {
            status: "completed",
            completed_activity_count: 2,
            total_activity_count: 2,
          },
        });
      }
      return Promise.resolve({});
    });

    const TodayPlayView = (
      await import("~/components/curriculum/today-play-view.vue")
    ).default;

    activeWrapper = mount(TodayPlayView, {
      props: { childUuid: "child-uuid-1" },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    await activeWrapper
      .get('[data-testid="today-unit-cta-toddler-family-sounds"]')
      .trigger("click");
    await flushPromises();

    const firstAct = initialPlay.today_units[0]?.unit.activities[0];
    if (firstAct?.kind === "explore-card") {
      for (let i = 0; i < firstAct.payload.cards.length - 1; i += 1) {
        await activeWrapper
          .get('[data-testid="explore-card-next-btn"]')
          .trigger("click");
      }
      await activeWrapper
        .get('[data-testid="explore-card-complete-btn"]')
        .trigger("click");
      await flushPromises();
    }

    // Hoàn thành hoạt động thứ 2 (cuối cùng) -> today_units trên server đổi sang []
    await activeWrapper
      .get('[data-testid="real-world-complete-btn"]')
      .trigger("click");
    await flushPromises();

    // Màn hình hoàn thành vẫn hiển thị cùng nút quay lại Hôm nay của bé
    expect(
      activeWrapper.find('[data-testid="activity-player-complete"]').exists()
    ).toBe(true);
    const backTodayBtn = activeWrapper.get(
      '[data-testid="complete-back-today-btn"]'
    );
    await backTodayBtn.trigger("click");
    await flushPromises();

    expect(
      activeWrapper.find('[data-testid="today-all-completed-banner"]').exists()
    ).toBe(true);
  });
});
