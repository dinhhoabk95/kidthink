// @vitest-environment happy-dom
import {
  type ActivityKindKey,
  CURRICULUM_CATALOG,
  getHydratedUnit,
  type HydratedLearningUnit,
  type ThemeKey,
} from "@mindkid/curriculum";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppConfig } from "vue";
import ActivityPlayer from "~/components/curriculum/activity-player.vue";
import { resetCurriculumAudioContext } from "~/utils/curriculum-sound";

vi.mock("#imports", () => ({
  definePageMeta: vi.fn(),
  useSeoMeta: vi.fn(),
  useRoute: () => ({ params: {} }),
  useFetch: () => ({
    data: { value: null },
    pending: { value: false },
    error: { value: null },
    refresh: vi.fn(),
  }),
}));

const RING_1_PART_1_THEMES: readonly ThemeKey[] = [
  "me-body-health",
  "family-home",
  "school-friends-tokkatsu",
  "animals-around",
  "plants-garden",
  "food-nutrition-shokuiku",
];

const KIND_ROOT_TESTID: Record<ActivityKindKey, string> = {
  "explore-card": "explore-card-activity",
  "real-world": "real-world-activity",
  "think-play": "think-play-activity",
  "story-rhyme": "story-rhyme-activity",
  "literacy-trace": "literacy-trace-activity",
  "creative-lab": "creative-lab-activity",
  "inquiry-dialogue": "inquiry-dialogue-activity",
  "milestone-check": "milestone-check-activity",
};

const COMMON_STUBS = {
  UIcon: { props: ["name"], template: '<i :data-icon="name" />' },
  NuxtLink: { props: ["to"], template: '<a :href="to"><slot /></a>' },
};

class MockAudioContext {
  state: AudioContextState = "running";
  currentTime = 0;
  destination = {};
  resume = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);
  createOscillator() {
    return {
      type: "sine",
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
  }
  createGain() {
    return {
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
  }
}

function themeUnits(themeKey: ThemeKey): HydratedLearningUnit[] {
  const units: HydratedLearningUnit[] = [];
  for (const unit of CURRICULUM_CATALOG.units) {
    if (unit.theme_key !== themeKey) {
      continue;
    }
    const hydrated = getHydratedUnit(unit.key);
    if (hydrated) {
      units.push(hydrated);
    }
  }
  return units;
}

let activeWrapper: VueWrapper | null = null;
const renderErrors: string[] = [];
const recordRenderError: NonNullable<AppConfig["errorHandler"]> = (err) => {
  renderErrors.push(String(err));
};

describe("Seam 3 — ActivityPlayer render 6 chủ đề Vòng 1 (phần 1)", () => {
  beforeEach(() => {
    renderErrors.length = 0;
    vi.stubGlobal("AudioContext", MockAudioContext);
    resetCurriculumAudioContext();
  });

  afterEach(() => {
    activeWrapper?.unmount();
    activeWrapper = null;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    resetCurriculumAudioContext();
  });

  describe.each(RING_1_PART_1_THEMES)("chủ đề %s", (themeKey) => {
    const units = themeUnits(themeKey);

    it("có ít nhất một unit", () => {
      expect(units.length).toBeGreaterThan(0);
    });

    for (const unit of units) {
      it(`unit ${unit.key}: mọi activity mount không rơi vào fallback chưa hỗ trợ, không lỗi render`, async () => {
        const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {
          // chặn nhiễu; kiểm bằng số lần gọi bên dưới
        });
        for (const activity of unit.activities) {
          activeWrapper = mount(ActivityPlayer, {
            props: {
              unit,
              isGuest: true,
              initialActivityKey: activity.key,
              singleActivityMode: true,
            },
            global: {
              stubs: COMMON_STUBS,
              config: {
                errorHandler: recordRenderError,
              },
            },
          });
          await flushPromises();

          const where = `${unit.key} / ${activity.key} (${activity.kind})`;
          expect(
            activeWrapper
              .find('[data-testid="unsupported-activity-fallback"]')
              .exists(),
            `${where}: rơi vào unsupported-activity-fallback`
          ).toBe(false);
          expect(
            activeWrapper
              .find(`[data-testid="${KIND_ROOT_TESTID[activity.kind]}"]`)
              .exists(),
            `${where}: thiếu trình chạy ${KIND_ROOT_TESTID[activity.kind]}`
          ).toBe(true);
          if (activity.kind === "explore-card") {
            const card = activity.payload.cards[0];
            expect(card, `${where}: không có thẻ`).toBeDefined();
            if (card?.image_asset_key) {
              expect(
                activeWrapper
                  .find('[data-testid="explore-card-image"]')
                  .exists(),
                `${where}: có asset nhưng không hiện ảnh`
              ).toBe(true);
            } else {
              // Không có asset -> SVG fallback + nhãn/biểu tượng fallback.
              expect(
                activeWrapper
                  .find('[data-testid="explore-card-svg-fallback"]')
                  .exists(),
                `${where}: thiếu SVG fallback`
              ).toBe(true);
              expect(activeWrapper.text()).toContain(card?.fallback.symbol);
              expect(activeWrapper.text()).toContain(card?.fallback.label);
            }
          }
          if (activity.kind === "real-world") {
            const fallback = activity.payload.fallback;
            expect(
              activeWrapper
                .find('[data-testid="real-world-svg-fallback"]')
                .exists(),
              `${where}: thiếu SVG fallback`
            ).toBe(true);
            expect(activeWrapper.text()).toContain(fallback.symbol);
            expect(activeWrapper.text()).toContain(fallback.label);
          }
          activeWrapper.unmount();
          activeWrapper = null;
        }
        expect(renderErrors).toEqual([]);
        expect(errorSpy).not.toHaveBeenCalled();
      });
    }
  });
});
