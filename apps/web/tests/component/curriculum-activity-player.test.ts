// @vitest-environment happy-dom
import {
  type AccessCheckedUnitResult,
  type AccessTier,
  CURRICULUM_CATALOG,
  getHydratedUnit,
  type HydratedLearningUnit,
  stripUnitForAccessTier,
} from "@mindkid/curriculum";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import ActivityPlayer from "~/components/curriculum/activity-player.vue";
import ExploreCardActivity from "~/components/curriculum/explore-card-activity.vue";
import LockedUnitPrompt from "~/components/curriculum/locked-unit-prompt.vue";
import { resetCurriculumAudioContext } from "~/utils/curriculum-sound";
import { buildUnitWithUnknownKind } from "./fixtures/unknown-kind-unit";

const pageMetaMock = vi.fn();
const seoMetaMock = vi.fn();
const mockRouteParams = ref<{ unitKey: string }>({
  unitKey: "toddler-family-sounds",
});
const mockTryUnitData = ref<AccessCheckedUnitResult | null>(null);
const mockCatalogData = ref<{
  programs: typeof CURRICULUM_CATALOG.programs;
  themes: typeof CURRICULUM_CATALOG.themes;
  age_stages: typeof CURRICULUM_CATALOG.age_stages;
  domains: typeof CURRICULUM_CATALOG.domains;
  dispositions: typeof CURRICULUM_CATALOG.dispositions;
  activity_kinds: typeof CURRICULUM_CATALOG.activity_kinds;
  sample_free_units: readonly HydratedLearningUnit[];
  locked_preview_units: readonly Extract<
    AccessCheckedUnitResult,
    { locked: true }
  >["unit"][];
  applied_filter: { age_stage: null };
} | null>(null);

vi.stubGlobal("definePageMeta", pageMetaMock);

vi.mock("#imports", () => ({
  // Lazy: ActivityPlayer kéo `use-api` (import `#imports`) trước khi các const trên khởi tạo.
  definePageMeta: (...args: Parameters<typeof pageMetaMock>) =>
    pageMetaMock(...args),
  useSeoMeta: (...args: Parameters<typeof seoMetaMock>) => seoMetaMock(...args),
  useRoute: () => ({
    params: mockRouteParams.value,
  }),
  useFetch: (urlOrRef: string | { value: string }) => {
    const resolvedUrl =
      typeof urlOrRef === "string" ? urlOrRef : urlOrRef.value;
    if (resolvedUrl.includes("/api/guest/curriculum/catalog")) {
      return {
        data: mockCatalogData,
        pending: ref(false),
        error: ref(null),
        refresh: vi.fn(),
      };
    }
    return {
      data: mockTryUnitData,
      pending: ref(false),
      error: ref(null),
      refresh: vi.fn(),
    };
  },
}));

const COMMON_STUBS = {
  UIcon: {
    props: ["name"],
    template: '<i :data-icon="name" />',
  },
  NuxtLink: {
    props: ["to"],
    template: '<a :href="to"><slot /></a>',
  },
  PublicNavbar: {
    template: '<nav data-testid="public-navbar-stub" />',
  },
  PublicFooter: {
    template: '<footer data-testid="public-footer-stub" />',
  },
};

function requireHydratedUnit(unitKey: string): HydratedLearningUnit {
  const unit = getHydratedUnit(unitKey);
  if (!unit) {
    throw new Error(`Không tìm thấy unit mẫu ${unitKey} trong catalog`);
  }
  return unit;
}

class MockOscillator {
  type: OscillatorType = "sine";
  frequency = { setValueAtTime: vi.fn() };
  connect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
}

class MockGain {
  gain = {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
  connect = vi.fn();
}

const oscillatorSpies: MockOscillator[] = [];

class MockAudioContext {
  state: AudioContextState = "running";
  currentTime = 0;
  destination = {};
  resume = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);
  createOscillator(): MockOscillator {
    const osc = new MockOscillator();
    oscillatorSpies.push(osc);
    return osc;
  }
  createGain(): MockGain {
    return new MockGain();
  }
}

let activeWrapper: VueWrapper | null = null;

describe("Seam 3 — ActivityPlayer & Guest Curriculum UI", () => {
  beforeEach(() => {
    pageMetaMock.mockReset();
    seoMetaMock.mockReset();
    oscillatorSpies.length = 0;
    resetCurriculumAudioContext();
  });

  afterEach(() => {
    activeWrapper?.unmount();
    activeWrapper = null;
    vi.unstubAllGlobals();
    vi.stubGlobal("definePageMeta", pageMetaMock);
    resetCurriculumAudioContext();
  });

  it("chơi thử trọn mạch explore-card -> real-world trên ActivityPlayer, dùng fallback SVG/WebAudio, nút >= 64px và không gọi API lưu tiến độ", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("$fetch", fetchSpy);
    vi.stubGlobal("fetch", fetchSpy);
    vi.stubGlobal("AudioContext", MockAudioContext);

    const freeUnit = requireHydratedUnit("toddler-family-sounds");

    activeWrapper = mount(ActivityPlayer, {
      props: {
        unit: freeUnit,
        isGuest: true,
      },
      global: {
        stubs: COMMON_STUBS,
      },
    });
    await flushPromises();

    // Thông báo chế độ Guest không lưu tiến độ
    expect(
      activeWrapper.find('[data-testid="guest-no-save-notice"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="explore-card-activity"]').exists()
    ).toBe(true);

    // Thiếu image_asset_key -> hiện SVG fallback sạch
    expect(
      activeWrapper.find('[data-testid="explore-card-svg-fallback"]').exists()
    ).toBe(true);

    // Vùng chạm >= 64px cho nút nghe & nút chuyển thẻ
    const listenBtn = activeWrapper.get(
      '[data-testid="explore-card-listen-btn"]'
    );
    expect(listenBtn.classes()).toContain("min-h-16");
    expect(listenBtn.classes()).toContain("min-w-16");

    // Chạm nghe khi thiếu audio tĩnh -> kích hoạt WebAudio synth fallback
    await listenBtn.trigger("click");
    expect(oscillatorSpies.length).toBeGreaterThan(0);
    expect(
      activeWrapper.find('[data-testid="explore-card-audio-feedback"]').text()
    ).toContain("âm thanh dịu nhẹ");

    // Đi qua tất cả thẻ trong explore-card
    const firstActivity = freeUnit.activities[0];
    if (firstActivity?.kind !== "explore-card") {
      throw new Error("Hoạt động đầu tiên của unit mẫu phải là explore-card");
    }
    const cardCount = firstActivity.payload.cards.length;
    for (let idx = 0; idx < cardCount - 1; idx += 1) {
      const nextBtn = activeWrapper.get(
        '[data-testid="explore-card-next-btn"]'
      );
      expect(nextBtn.classes()).toContain("min-h-16");
      await nextBtn.trigger("click");
    }

    const completeExploreBtn = activeWrapper.get(
      '[data-testid="explore-card-complete-btn"]'
    );
    expect(completeExploreBtn.classes()).toContain("min-h-16");
    expect(completeExploreBtn.classes()).toContain("min-w-16");
    await completeExploreBtn.trigger("click");
    await flushPromises();

    // Chuyển sang hoạt động real-world
    expect(
      activeWrapper.find('[data-testid="real-world-activity"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="real-world-svg-fallback"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="real-world-materials"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="real-world-taiwa"]').exists()
    ).toBe(true);

    // Đủ 3 bước thực hành ngoài màn hình
    expect(
      activeWrapper.find('[data-testid="real-world-step-1"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="real-world-step-2"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="real-world-step-3"]').exists()
    ).toBe(true);

    await activeWrapper
      .get('[data-testid="real-world-step-1"]')
      .trigger("click");

    const completeRealWorldBtn = activeWrapper.get(
      '[data-testid="real-world-complete-btn"]'
    );
    expect(completeRealWorldBtn.classes()).toContain("min-h-16");
    expect(completeRealWorldBtn.classes()).toContain("min-w-16");
    await completeRealWorldBtn.trigger("click");
    await flushPromises();

    // Hoàn thành unit + lời mời đăng ký Guest + 0 lần gọi API lưu tiến độ
    expect(
      activeWrapper.find('[data-testid="activity-player-complete"]').exists()
    ).toBe(true);
    expect(
      activeWrapper
        .find('[data-testid="guest-complete-register-prompt"]')
        .exists()
    ).toBe(true);
    expect(
      activeWrapper
        .get('[data-testid="complete-cta-register"]')
        .attributes("href")
    ).toBe("/register");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("chuyển sang SVG fallback sạch khi explore-card có image_asset_key nhưng ảnh lỗi @error", async () => {
    const unit = requireHydratedUnit("mam-animals-voices");
    const firstActivity = unit.activities[0];
    if (firstActivity?.kind !== "explore-card") {
      throw new Error("Hoạt động mẫu phải là explore-card");
    }

    const firstCard = firstActivity.payload.cards[0];
    if (!firstCard) {
      throw new Error("Thiếu thẻ mẫu trong explore-card");
    }

    const activityWithBrokenImage = {
      ...firstActivity,
      payload: {
        cards: [
          {
            ...firstCard,
            image_asset_key: "missing-animal.webp",
          },
        ],
      },
    };

    activeWrapper = mount(ExploreCardActivity, {
      props: {
        activity: activityWithBrokenImage,
      },
      global: {
        stubs: COMMON_STUBS,
      },
    });
    await flushPromises();

    const img = activeWrapper.find('[data-testid="explore-card-image"]');
    expect(img.exists()).toBe(true);
    await img.trigger("error");
    await flushPromises();

    expect(
      activeWrapper.find('[data-testid="explore-card-image"]').exists()
    ).toBe(false);
    expect(
      activeWrapper.find('[data-testid="explore-card-svg-fallback"]').exists()
    ).toBe(true);
  });

  it.each<{
    readonly tier: Exclude<AccessTier, "free">;
    readonly expectedBadge: string;
    readonly expectedTitleKeyword: string;
  }>([
    {
      tier: "login",
      expectedBadge: "Miễn phí khi đăng nhập",
      expectedTitleKeyword: "Đăng ký tài khoản miễn phí",
    },
    {
      tier: "standard",
      expectedBadge: "Gói Tiêu chuẩn",
      expectedTitleKeyword: "Tiêu chuẩn",
    },
    {
      tier: "premium",
      expectedBadge: "Gói Chuyên sâu",
      expectedTitleKeyword: "Chuyên sâu",
    },
  ])(
    "hiển thị LockedUnitPrompt đúng ngữ cảnh cho bậc $tier kèm CTA /register và /login",
    async ({ tier, expectedBadge, expectedTitleKeyword }) => {
      activeWrapper = mount(LockedUnitPrompt, {
        props: {
          accessTier: tier,
          unitTitle: "Bài học mẫu nâng cao",
          unitSummary: "Mô tả ngắn cho phụ huynh.",
          ageStageLabel: "Lớp Lá (5–6 tuổi)",
          showBackToOverview: true,
        },
        global: {
          stubs: COMMON_STUBS,
        },
      });
      await flushPromises();

      expect(
        activeWrapper.get('[data-testid="locked-tier-badge"]').text()
      ).toContain(expectedBadge);
      expect(
        activeWrapper.get('[data-testid="locked-prompt-title"]').text()
      ).toContain(expectedTitleKeyword);
      expect(
        activeWrapper
          .get('[data-testid="locked-cta-register"]')
          .attributes("href")
      ).toBe("/register");
      expect(
        activeWrapper.get('[data-testid="locked-cta-login"]').attributes("href")
      ).toBe("/login");
    }
  );

  it("trang /curriculum/try/[unitKey] dùng layout kid light-only và render LockedUnitPrompt khi bài học bị khóa", async () => {
    const lockedUnit = CURRICULUM_CATALOG.units.find(
      (u) => u.key === "prek-traffic-logic-premium"
    );
    if (!lockedUnit) {
      throw new Error("Thiếu unit locked prek-traffic-logic-premium");
    }

    mockRouteParams.value = { unitKey: lockedUnit.key };
    mockTryUnitData.value = stripUnitForAccessTier(
      lockedUnit,
      CURRICULUM_CATALOG.activities,
      "free"
    );

    const TryPage = (await import("~/pages/curriculum/try/[unitKey].vue"))
      .default;
    activeWrapper = mount(TryPage, {
      global: {
        stubs: COMMON_STUBS,
      },
    });
    await flushPromises();

    expect(pageMetaMock).toHaveBeenCalledWith(
      expect.objectContaining({ layout: "kid" })
    );
    expect(
      activeWrapper.find('[data-testid="curriculum-try-locked"]').exists()
    ).toBe(true);
    expect(
      activeWrapper.find('[data-testid="locked-unit-prompt"]').exists()
    ).toBe(true);
    expect(activeWrapper.html()).not.toContain("dark:");
  });

  it("trang /curriculum hiển thị đủ 8 khung, 30 chủ đề 3 vòng, lọc 4 nấc tuổi và mở LockedUnitPrompt khi bấm unit khóa", async () => {
    const freeUnits = CURRICULUM_CATALOG.units
      .filter((u) => u.access_tier === "free")
      .map((u) => requireHydratedUnit(u.key));

    const lockedUnits = CURRICULUM_CATALOG.units
      .filter((u) => u.access_tier !== "free")
      .map((u) => {
        const checked = stripUnitForAccessTier(
          u,
          CURRICULUM_CATALOG.activities,
          "free"
        );
        if (!checked.locked) {
          throw new Error(`Unit ${u.key} phải ở trạng thái locked`);
        }
        return checked.unit;
      });

    mockCatalogData.value = {
      programs: CURRICULUM_CATALOG.programs,
      themes: CURRICULUM_CATALOG.themes,
      age_stages: CURRICULUM_CATALOG.age_stages,
      domains: CURRICULUM_CATALOG.domains,
      dispositions: CURRICULUM_CATALOG.dispositions,
      activity_kinds: CURRICULUM_CATALOG.activity_kinds,
      sample_free_units: freeUnits,
      locked_preview_units: lockedUnits,
      applied_filter: { age_stage: null },
    };

    const OverviewPage = (await import("~/pages/curriculum/index.vue")).default;
    activeWrapper = mount(OverviewPage, {
      global: {
        stubs: COMMON_STUBS,
      },
    });
    await flushPromises();

    expect(
      activeWrapper.findAll('[data-testid^="program-blueprint-"]')
    ).toHaveLength(8);
    expect(activeWrapper.findAll('[data-testid^="theme-item-"]')).toHaveLength(
      30
    );
    expect(activeWrapper.find('[data-testid="theme-ring-1"]').exists()).toBe(
      true
    );
    expect(activeWrapper.find('[data-testid="theme-ring-2"]').exists()).toBe(
      true
    );
    expect(activeWrapper.find('[data-testid="theme-ring-3"]').exists()).toBe(
      true
    );

    // Lọc theo nấc tuổi 2–3
    await activeWrapper
      .get('[data-testid="curriculum-age-filter-toddler-2-3"]')
      .trigger("click");
    const filteredCards = activeWrapper.findAll(
      '[data-testid^="free-unit-card-"]'
    );
    expect(filteredCards).toHaveLength(
      CURRICULUM_CATALOG.units.filter(
        (unit) =>
          unit.age_stage === "toddler-2-3" && unit.access_tier === "free"
      ).length
    );
    expect(
      activeWrapper
        .get('[data-testid="try-free-unit-toddler-family-sounds"]')
        .attributes("href")
    ).toBe("/curriculum/try/toddler-family-sounds");

    // Quay về tất cả và bấm unit bị khóa
    await activeWrapper
      .get('[data-testid="curriculum-age-filter-all"]')
      .trigger("click");
    await activeWrapper
      .get('[data-testid="preview-locked-unit-mam-body-senses-login"]')
      .trigger("click");
    expect(
      activeWrapper
        .find('[data-testid="curriculum-inline-locked-prompt"]')
        .exists()
    ).toBe(true);
    expect(
      activeWrapper.get('[data-testid="locked-tier-badge"]').text()
    ).toContain("Miễn phí khi đăng nhập");
  });

  it("ActivityPlayer route literacy-trace và creative-lab vào trình chạy riêng, không rơi vào fallback chưa hỗ trợ", async () => {
    vi.stubGlobal("AudioContext", MockAudioContext);

    const literacyUnit = requireHydratedUnit("prek-letters-tones-blend");
    activeWrapper = mount(ActivityPlayer, {
      props: { unit: literacyUnit, isGuest: true },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="literacy-trace-activity"]').exists()
    ).toBe(true);
    expect(
      activeWrapper
        .find('[data-testid="unsupported-activity-fallback"]')
        .exists()
    ).toBe(false);
    activeWrapper.unmount();

    const creativeUnit = requireHydratedUnit("choi-music-collage-studio");
    activeWrapper = mount(ActivityPlayer, {
      props: { unit: creativeUnit, isGuest: true },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="creative-lab-activity"]').exists()
    ).toBe(true);
    expect(
      activeWrapper
        .find('[data-testid="unsupported-activity-fallback"]')
        .exists()
    ).toBe(false);
    // "Bé xong rồi" sang hoạt động kế tiếp (không cần tương tác)
    await activeWrapper
      .get('[data-testid="creative-lab-complete-btn"]')
      .trigger("click");
    await flushPromises();
    // Bước 1: lời chúc hiển thị trong player, chưa chuyển hoạt động
    expect(
      activeWrapper
        .get('[data-testid="creative-lab-completion-message"]')
        .text().length
    ).toBeGreaterThan(0);
    expect(activeWrapper.text()).not.toContain("Pha màu và ghép tranh");
    // Bước 2: Tiếp tục mới sang hoạt động kế tiếp
    await activeWrapper
      .get('[data-testid="creative-lab-continue-btn"]')
      .trigger("click");
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="creative-lab-activity"]').exists()
    ).toBe(true);
    expect(activeWrapper.text()).toContain("Pha màu và ghép tranh");
  });

  it("ActivityPlayer route inquiry-dialogue và milestone-check vào trình chạy riêng, truyền childUuid xuống milestone-check", async () => {
    vi.stubGlobal("AudioContext", MockAudioContext);
    const childUuid = "22222222-2222-4222-8222-222222222222";
    const fetchMock = vi.fn().mockResolvedValue({
      child_uuid: childUuid,
      observations: [],
    });
    vi.stubGlobal("$fetch", fetchMock);

    const unit = requireHydratedUnit("prek-dialogue-ai-and-feelings");
    activeWrapper = mount(ActivityPlayer, {
      props: { unit, isGuest: false, childUuid },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="inquiry-dialogue-activity"]').exists()
    ).toBe(true);
    expect(
      activeWrapper
        .find('[data-testid="unsupported-activity-fallback"]')
        .exists()
    ).toBe(false);
    await activeWrapper
      .get('[data-testid="inquiry-complete-btn"]')
      .trigger("click");
    await activeWrapper
      .get('[data-testid="inquiry-continue-btn"]')
      .trigger("click");
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="milestone-check-activity"]').exists()
    ).toBe(true);
    expect(
      activeWrapper
        .find('[data-testid="unsupported-activity-fallback"]')
        .exists()
    ).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `/api/users/children/${childUuid}/milestone-observations`
    );
  });

  it("ActivityPlayer chế độ khách: milestone-check không gọi API", async () => {
    vi.stubGlobal("AudioContext", MockAudioContext);
    const fetchMock = vi.fn();
    vi.stubGlobal("$fetch", fetchMock);
    const unit = requireHydratedUnit("mam-dialogue-turn-taking");
    activeWrapper = mount(ActivityPlayer, {
      props: { unit, isGuest: true },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();
    await activeWrapper
      .get('[data-testid="inquiry-complete-btn"]')
      .trigger("click");
    await activeWrapper
      .get('[data-testid="inquiry-continue-btn"]')
      .trigger("click");
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="milestone-guest-invite"]').exists()
    ).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("US-29: hoạt động có kind lạ hiện fallback (không màn trắng) và 'Tiếp tục' emit activity-complete", async () => {
    const unit = buildUnitWithUnknownKind(
      "prek-dialogue-ai-and-feelings",
      "future-kind"
    );
    const firstKey = unit.activities[0]?.key;
    activeWrapper = mount(ActivityPlayer, {
      props: { unit, isGuest: true },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();
    expect(
      activeWrapper
        .find('[data-testid="unsupported-activity-fallback"]')
        .exists()
    ).toBe(true);
    await activeWrapper
      .get('[data-testid="unsupported-activity-continue-btn"]')
      .trigger("click");
    expect(activeWrapper.emitted("activity-complete")).toEqual([[firstKey]]);
  });
});
