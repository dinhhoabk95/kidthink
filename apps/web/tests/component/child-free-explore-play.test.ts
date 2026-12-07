// @vitest-environment happy-dom
import {
  CURRICULUM_CATALOG,
  getHydratedUnit,
  type HydratedLearningUnit,
  stripUnitForAccessTier,
} from "@mindkid/curriculum";
import { ApiError } from "@mindkid/errors/client";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ChildExplorePlayResponse,
  RecordChildProgressResponse,
} from "#shared/types/curriculum-v2";
import ActivityPlayer from "~/components/curriculum/activity-player.vue";
import FreeExploreView from "~/components/curriculum/free-explore-view.vue";
import LockedUnitPrompt from "~/components/curriculum/locked-unit-prompt.vue";
import PlayModeSwitcher from "~/components/curriculum/play-mode-switcher.vue";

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

function buildExplorePlayResponse(
  overrides: Partial<ChildExplorePlayResponse> = {}
): ChildExplorePlayResponse {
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
    user_access_tier: "free",
    applied_filter: {
      theme: null,
      domain: null,
      activity_kind: null,
      age_stage: null,
    },
    filter_options: {
      themes: CURRICULUM_CATALOG.themes.slice(0, 2),
      domains: CURRICULUM_CATALOG.domains.slice(0, 2),
      activity_kinds: CURRICULUM_CATALOG.activity_kinds.slice(0, 2),
      age_stages: CURRICULUM_CATALOG.age_stages.slice(0, 2),
    },
    total_units_count: 2,
    unlocked_units_count: 1,
    locked_units_count: 1,
    units: [
      {
        locked: false,
        required_tier: null,
        unit: freeUnit,
        status: "not_started",
        completed_activity_count: 0,
        total_activity_count: freeUnit.activities.length,
        activity_items: freeUnit.activities.map((act) => ({
          activity_key: act.key,
          title_vi: act.title_vi,
          summary_vi: act.summary_vi,
          kind: act.kind,
          phase: act.phase,
          access_tier: act.access_tier,
          estimated_minutes: act.estimated_minutes,
          locked: false,
          required_tier: null,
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
        activity_items: lockedCheck.unit.activities.map((act) => ({
          activity_key: act.key,
          title_vi: act.title_vi,
          summary_vi: act.summary_vi,
          kind: act.kind,
          phase: act.phase,
          access_tier: act.access_tier,
          estimated_minutes: act.estimated_minutes,
          locked: true,
          required_tier: lockedCheck.required_tier,
          status: "not_started",
          completed_count: 0,
          last_played_at: null,
        })),
      },
    ],
    ...overrides,
  };
}

let activeWrapper: VueWrapper | null = null;

describe("Seam 3: Khám phá tự do & Cổng phân quyền bề mặt trẻ", () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  afterEach(() => {
    if (activeWrapper) {
      activeWrapper.unmount();
      activeWrapper = null;
    }
  });

  it("PlayModeSwitcher đánh dấu aria-current='page' đúng tab active và đạt sàn chạm 64px", () => {
    activeWrapper = mount(PlayModeSwitcher, {
      props: { activeMode: "explore" },
      global: { stubs: COMMON_STUBS },
    });

    const todayLink = activeWrapper.get('[data-testid="play-mode-today"]');
    const exploreLink = activeWrapper.get('[data-testid="play-mode-explore"]');

    expect(todayLink.attributes("href")).toBe("/play/today");
    expect(todayLink.attributes("aria-current")).toBeUndefined();
    expect(todayLink.classes()).toContain("min-h-16");
    expect(todayLink.classes()).toContain("min-w-16");

    expect(exploreLink.attributes("href")).toBe("/play/explore");
    expect(exploreLink.attributes("aria-current")).toBe("page");
    expect(exploreLink.classes()).toContain("min-h-16");
    expect(exploreLink.classes()).toContain("min-w-16");
  });

  it("FreeExploreView lọc theo bộ lọc, xóa bộ lọc và hiển thị empty state khi rỗng", async () => {
    const initialData = buildExplorePlayResponse();
    const emptyData = buildExplorePlayResponse({
      total_units_count: 0,
      unlocked_units_count: 0,
      locked_units_count: 0,
      units: [],
      applied_filter: {
        theme: null,
        domain: null,
        activity_kind: null,
        age_stage: initialData.filter_options.age_stages[0]?.key ?? null,
      },
    });

    fetchMock
      .mockResolvedValueOnce(initialData)
      .mockResolvedValueOnce(emptyData)
      .mockResolvedValueOnce(initialData);

    activeWrapper = mount(FreeExploreView, {
      props: { childUuid: "child-uuid-1" },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    expect(activeWrapper.find('[data-testid="explore-filters"]').exists()).toBe(
      true
    );
    expect(
      activeWrapper.find('[data-testid="explore-units-list"]').exists()
    ).toBe(true);

    const firstAgeKey = initialData.filter_options.age_stages[0]?.key;
    expect(firstAgeKey).toBeTruthy();

    await activeWrapper
      .get(`[data-testid="explore-filter-age-${firstAgeKey}"]`)
      .trigger("click");
    await flushPromises();

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `/api/users/children/child-uuid-1/play/explore?age_stage=${firstAgeKey}`
    );
    expect(
      activeWrapper.find('[data-testid="explore-empty-state"]').exists()
    ).toBe(true);

    await activeWrapper
      .get('[data-testid="explore-clear-filters-btn"]')
      .trigger("click");
    await flushPromises();

    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/users/children/child-uuid-1/play/explore"
    );
    expect(
      activeWrapper.find('[data-testid="explore-units-list"]').exists()
    ).toBe(true);
  });

  it("Mở lẻ 1 hoạt động đã mở -> chạy singleActivityMode -> gọi POST /progress và silent refresh", async () => {
    const initialData = buildExplorePlayResponse();
    const firstUnit = initialData.units[0];
    if (!firstUnit || firstUnit.locked) {
      throw new Error("Expected unlocked first unit");
    }
    const secondActivity = firstUnit.activity_items[1];
    expect(secondActivity).toBeTruthy();
    if (!secondActivity) {
      throw new Error("Expected second activity");
    }

    const progressResponse: RecordChildProgressResponse = {
      child_uuid: "child-uuid-1",
      unit_key: firstUnit.unit.key,
      activity_key: secondActivity.activity_key,
      status: "completed",
      completed_count: 1,
      last_played_at: "2026-12-08T00:00:00.000Z",
      unit_progress: {
        status: "in_progress",
        completed_activity_count: 1,
        total_activity_count: firstUnit.unit.activities.length,
      },
    };

    fetchMock
      .mockResolvedValueOnce(initialData)
      .mockResolvedValueOnce(progressResponse)
      .mockResolvedValueOnce(initialData);

    activeWrapper = mount(FreeExploreView, {
      props: { childUuid: "child-uuid-1" },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    await activeWrapper
      .get(
        `[data-testid="explore-activity-btn-${secondActivity.activity_key}"]`
      )
      .trigger("click");
    await flushPromises();

    expect(
      activeWrapper.get('[data-testid="player-step-indicator"]').text()
    ).toContain("Hoạt động mở lẻ");

    // Kích hoạt hoàn thành trên ActivityPlayer đang chạy hoạt động mở lẻ
    const playerWrapper = activeWrapper.findComponent(ActivityPlayer);
    playerWrapper.vm.$emit("activity-complete", secondActivity.activity_key);
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users/children/child-uuid-1/progress",
      expect.objectContaining({
        method: "POST",
        body: {
          unit_key: firstUnit.unit.key,
          activity_key: secondActivity.activity_key,
          status: "completed",
        },
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/users/children/child-uuid-1/play/explore"
    );
  });

  it("Unit/Activity bị khóa hiển thị LockedUnitPrompt chế độ đã đăng nhập (không có /register, /login) và emit request-upgrade", async () => {
    const initialData = buildExplorePlayResponse();
    const lockedUnit = initialData.units[1];
    if (!lockedUnit?.locked) {
      throw new Error("Expected locked second unit");
    }

    fetchMock.mockResolvedValueOnce(initialData);

    activeWrapper = mount(FreeExploreView, {
      props: { childUuid: "child-uuid-1" },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    await activeWrapper
      .get(`[data-testid="explore-unit-cta-${lockedUnit.unit.key}"]`)
      .trigger("click");
    await flushPromises();

    expect(
      activeWrapper.find('[data-testid="locked-adult-only-notice"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="locked-adult-only-notice"]').text()
    ).toContain("Dành cho người lớn");
    expect(
      activeWrapper.find('[data-testid="locked-cta-register"]').exists()
    ).toBe(false);
    expect(
      activeWrapper.find('[data-testid="locked-cta-login"]').exists()
    ).toBe(false);
    expect(activeWrapper.html()).not.toContain("/register");
    expect(activeWrapper.html()).not.toContain("/login");
    expect(activeWrapper.html()).not.toContain("/me/subscription");

    await activeWrapper
      .get('[data-testid="locked-adult-upgrade-btn"]')
      .trigger("click");
    expect(activeWrapper.emitted("request-upgrade")).toHaveLength(1);

    await activeWrapper.get('[data-testid="locked-back-btn"]').trigger("click");
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="explore-units-list"]').exists()
    ).toBe(true);
  });

  it("FreeExploreView emit no-active-child khi API trả về 428 NO_ACTIVE_CHILD", async () => {
    fetchMock.mockRejectedValueOnce(
      new ApiError({
        code: "NO_ACTIVE_CHILD",
        status: 428,
        message: "Chưa chọn hồ sơ bé",
      })
    );

    activeWrapper = mount(FreeExploreView, {
      props: { childUuid: "child-uuid-1" },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    expect(activeWrapper.emitted("no-active-child")).toHaveLength(1);
  });

  it("LockedUnitPrompt giữ nguyên chế độ Guest khi isAuthenticated=false", () => {
    activeWrapper = mount(LockedUnitPrompt, {
      props: { accessTier: "standard", isAuthenticated: false },
      global: { stubs: COMMON_STUBS },
    });

    expect(
      activeWrapper.find('[data-testid="locked-cta-register"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="locked-cta-login"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="locked-adult-only-notice"]').exists()
    ).toBe(false);
  });
});
