// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, ref } from "vue";

/**
 * Task #277 S2 — `layouts/kid.vue` (không navbar/footer, `BR-PSZ-11`), HUD chỉ
 * ba nút (`BR-PSZ-07`), và resize đồng bộ `syncView()` (`BR-PSZ-12`, sửa H11:
 * trước đây `handleResize` tính lại logic space mà không gọi `syncView()`,
 * nên danh sách nút ẩn cho bàn phím/screen reader trỏ toạ độ cũ).
 */

const isLoading = ref(false);
const errorMessage = ref<string | null>(null);
const canSkipRound = ref(false);
const isIntroCardStep = ref(false);
const introStepIndex = ref(0);

const definePageMetaMock = vi.fn();

const setupCanvasMock = vi.fn(() => ({ logicSpace: { h: 540, w: 960 } }));
const setLogicSpaceMock = vi.fn();
const syncViewMock = vi.fn();
const handleSkipRoundMock = vi.fn();

const fakeEngine = {
  renderSystem: { setupCanvas: setupCanvasMock },
};
const fakeRoundRunner = { setLogicSpace: setLogicSpaceMock };

vi.mock("~/composables/play/use-kid-profile", () => ({
  useKidProfile: () => ({ activeChild: ref(null) }),
}));

vi.mock("~/composables/play/use-play-error", () => ({
  usePlayError: () => ({
    errorMessage,
    errorTitle: ref("Có lỗi"),
    errorEmoji: ref("🐻"),
    errorActionLink: ref(null),
    errorActionText: ref(""),
    isPlayLimitReached: ref(false),
    handleApiError: vi.fn(() => ({ message: "loi" })),
  }),
}));

vi.mock("~/composables/play/use-play-session", () => ({
  usePlaySession: () => ({
    isLoading,
    displayTitle: ref("Bài kiểm thử"),
    currentThemeId: ref("general"),
    totalRounds: ref(1),
    currentRound: ref(0),
    canSkipRound,
    isEchoStep: ref(false),
    isIntroCardStep,
    introStepIndex,
    showVictoryModal: ref(false),
    earnedCelebration: ref(null),
    earnedStars: ref(null),
    ageBand: ref("3-4"),
    getEngine: () => fakeEngine,
    getRoundRunner: () => fakeRoundRunner,
    getCachedPayload: () => null,
    fetchAndStartGame: vi.fn(() => Promise.resolve()),
    handleSkipRound: handleSkipRoundMock,
    setPaused: vi.fn(),
    cleanupSession: vi.fn(),
    handleRoundWonInternal: vi.fn(),
    handleRetryDisallowed: vi.fn(),
  }),
}));

vi.mock("~/composables/play/use-play-gesture", () => ({
  usePlayGesture: () => ({
    viewEntities: ref([]),
    stagedEntityId: ref(null),
    dispatchGesture: vi.fn(),
    handlePointerDown: vi.fn(),
    handlePointerMove: vi.fn(),
    handlePointerUp: vi.fn(),
    handlePointerCancel: vi.fn(),
    handleAccessibleEntityTap: vi.fn(),
    actionButton: ref({ visible: false, enabled: false, label: "" }),
    pressActionButton: vi.fn(),
    syncView: syncViewMock,
  }),
}));

vi.mock("~/composables/play/use-play-themes", () => ({
  usePlayThemes: () => ({
    currentThemeInfo: computed(() => ({ icon: "🌈", label_vi: "Chung" })),
  }),
}));

vi.mock("~/composables/play/use-play-audio", () => ({
  usePlayAudio: () => ({
    stopNarrationAudio: vi.fn(),
    playInstructionNarration: vi.fn(),
    speakErrorPrompt: vi.fn(),
    setInstructionAudio: vi.fn(),
  }),
}));

vi.stubGlobal("definePageMeta", definePageMetaMock);
vi.stubGlobal("useRoute", () => ({
  params: { code: "GL-C1-CNT-TEST-0001" },
  query: {},
}));
vi.stubGlobal("useRouter", () => ({ push: vi.fn(), replace: vi.fn() }));
vi.stubGlobal("useCookie", () => ref(null));
vi.stubGlobal("useUserSession", () => ({
  loggedIn: ref(false),
  fetch: vi.fn(() => Promise.resolve()),
  fetchStatus: vi.fn(() => Promise.resolve("anonymous")),
  hasRecentAuthHint: () => false,
}));

const stubs = {
  UIcon: { template: "<i />" },
  NuxtLink: { template: "<a><slot /></a>" },
  KidRoundProgressIndicator: { template: "<div />" },
  KidVictoryModal: { template: "<div />" },
  KidPlayLimitModal: { template: "<div />" },
  ParentGateModal: { template: "<div />" },
  ClientOnly: { template: "<div><slot /></div>" },
};

let activeWrapper: VueWrapper | null = null;

async function mountPlaySurface() {
  const PlayPage = (await import("~/pages/play/[code].vue")).default;
  activeWrapper = mount(PlayPage, { global: { stubs } });
  return activeWrapper;
}

describe("Task #277 S2 — layout kid và HUD ba nút", () => {
  beforeEach(() => {
    isLoading.value = false;
    errorMessage.value = null;
    canSkipRound.value = false;
    isIntroCardStep.value = false;
    introStepIndex.value = 0;
    definePageMetaMock.mockClear();
    setupCanvasMock.mockClear();
    setLogicSpaceMock.mockClear();
    syncViewMock.mockClear();
    handleSkipRoundMock.mockClear();
  });

  afterEach(() => {
    // Trang gọi `window.addEventListener("resize", ...)` ở `onMounted` — không
    // unmount thì listener của lượt mount trước cộng dồn sang test sau, làm
    // `handleResize` chạy nhiều lần cho một sự kiện resize.
    activeWrapper?.unmount();
    activeWrapper = null;
  });

  it("BR-PSZ-11 — trang khai layout kid, không navbar/footer công khai", async () => {
    await mountPlaySurface();

    expect(definePageMetaMock).toHaveBeenCalledWith({ layout: "kid" });
  });

  it("BR-PSZ-07 — HUD chỉ có ba nút: khoá phụ huynh, hạt tiến độ, loa nghe lại", async () => {
    const wrapper = await mountPlaySurface();

    const hud = wrapper.find(".top-hud-bar");
    expect(hud.exists()).toBe(true);
    expect(hud.find(".lesson-info-pill").exists()).toBe(false);
    expect(hud.find(".btn-skip-round").exists()).toBe(false);
    expect(hud.findAll(".btn-parent-lock")).toHaveLength(1);
    expect(hud.findAll(".btn-audio-replay")).toHaveLength(1);

    const children = Array.from(hud.element.children);
    expect(children[0]?.querySelector(".btn-parent-lock")).not.toBeNull();
    expect(children.at(-1)?.classList.contains("btn-audio-replay")).toBe(true);
  });

  it("BR-PSZ-07 — nhãn chữ của loa nghe lại chỉ là aria-label, không hiện chữ", async () => {
    const wrapper = await mountPlaySurface();

    const replay = wrapper.find(".btn-audio-replay");
    expect(replay.attributes("aria-label")).toBeTruthy();
    expect(replay.find(".btn-label").exists()).toBe(false);
  });

  it("BR-PSZ-07 — Bỏ qua nằm trên thanh HUD ngay sau khoá phụ huynh, không nổi đè canvas, giữ aria-label", async () => {
    canSkipRound.value = true;
    const wrapper = await mountPlaySurface();

    expect(wrapper.find(".btn-skip-floating").exists()).toBe(false);
    expect(wrapper.find(".wooden-tray-container .btn-skip-hud").exists()).toBe(
      false
    );
    const skip = wrapper.find(".top-hud-bar .btn-skip-hud");
    expect(skip.exists()).toBe(true);
    expect(skip.attributes("aria-label")).toBe("Bỏ qua câu này");
    const lead = Array.from(
      wrapper.find(".top-hud-bar .hud-lead").element.children
    );
    expect(lead[0]?.classList.contains("btn-parent-lock")).toBe(true);
    expect(lead[1]).toBe(skip.element);

    await skip.trigger("click");
    expect(handleSkipRoundMock).toHaveBeenCalledTimes(1);
  });

  it("BR-PSZ-07 — không canSkipRound thì không có nút Bỏ qua", async () => {
    canSkipRound.value = false;
    const wrapper = await mountPlaySurface();

    expect(wrapper.find(".btn-skip-hud").exists()).toBe(false);
  });

  it("BR-PSZ-12 — đổi viewport gọi lại syncView() cùng nhịp với tính lại logic space (H11)", async () => {
    vi.useFakeTimers();
    try {
      await mountPlaySurface();
      await flushPromises();

      window.dispatchEvent(new Event("resize"));
      vi.advanceTimersByTime(150);

      expect(setupCanvasMock).toHaveBeenCalledTimes(1);
      expect(setLogicSpaceMock).toHaveBeenCalledWith({ h: 540, w: 960 });
      expect(syncViewMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("GT-000 Intro — cụm nút điều hướng nằm ngoài .main-arena / .wooden-tray-container để không đè mặt canvas", async () => {
    isIntroCardStep.value = true;
    introStepIndex.value = 1;
    const wrapper = await mountPlaySurface();

    const introControls = wrapper.find(".intro-controls-bar");
    expect(introControls.exists()).toBe(true);
    expect(
      wrapper.find(".wooden-tray-container .intro-controls-bar").exists()
    ).toBe(false);
    expect(wrapper.find(".main-arena .intro-controls-bar").exists()).toBe(
      false
    );
  });
});
