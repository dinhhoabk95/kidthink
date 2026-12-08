// @vitest-environment happy-dom
import type {
  HydratedLearningUnit,
  StoryRhymeActivity,
  StoryRhymePage,
} from "@mindkid/curriculum";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ActivityPlayer from "~/components/curriculum/activity-player.vue";
import { resetCurriculumAudioContext } from "~/utils/curriculum-sound";

const PENALTY_WORDS = /đếm ngược|hết giờ|trừ điểm|thua cuộc/i;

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

function buildSamplePages(): StoryRhymePage[] {
  return [
    {
      page_key: "page-one",
      text_vi: "Sáng sớm ông mặt trời thức dậy chiếu nắng ấm xuống khu vườn.",
      spoken_text:
        "Sáng sớm, ông mặt trời thức dậy chiếu nắng ấm xuống khu vườn nhỏ.",
      interactive_prompt_vi: "Bé hãy chạm chào ông mặt trời ấm áp nhé!",
      fallback: {
        svg_shape: "sun",
        palette_token: "warm-sun",
        symbol: "☀️",
        label: "Ông mặt trời",
        audio_cue: "chime-soft",
      },
    },
    {
      page_key: "page-two",
      text_vi: "Chú chim sẻ nhỏ hót líu lo trên cành cây xanh mát.",
      spoken_text: "Chú chim sẻ nhỏ cất tiếng hót líu lo trên cành lá xanh.",
      interactive_prompt_vi: "Bé thử lắng nghe xem chim sẻ nói gì nào?",
      fallback: {
        svg_shape: "leaf",
        palette_token: "meadow-green",
        symbol: "🐦",
        label: "Chim sẻ nhỏ",
        audio_cue: "bell-happy",
      },
    },
    {
      page_key: "page-three",
      text_vi: "Đám mây trắng bồng bềnh trôi ngang qua mái nhà ngói đỏ.",
      spoken_text: "Đám mây trắng bồng bềnh nhẹ trôi ngang qua mái nhà.",
      interactive_prompt_vi: "Bé chạm nhẹ vào đám mây mềm nhé!",
      fallback: {
        svg_shape: "cloud",
        palette_token: "sky-blue",
        symbol: "☁️",
        label: "Đám mây trắng",
        audio_cue: "breeze-gentle",
      },
    },
    {
      page_key: "page-four",
      text_vi: "Cả khu vườn mỉm cười đón ngày mới thật bình yên.",
      spoken_text: "Cả khu vườn cùng mỉm cười chào đón một ngày mới bình yên.",
      interactive_prompt_vi: "Bé vẫy tay chúc khu vườn một ngày vui nhé!",
      fallback: {
        svg_shape: "heart",
        palette_token: "coral-peach",
        symbol: "🌷",
        label: "Khu vườn vui",
        audio_cue: "marimba-up",
      },
    },
  ];
}

function buildStoryUnit(
  overrides?: Partial<StoryRhymeActivity["payload"]> & {
    readonly activityAssets?: StoryRhymeActivity["assets"];
  }
): HydratedLearningUnit {
  const activity: StoryRhymeActivity = {
    key: "sample-garden-story",
    kind: "story-rhyme",
    title_vi: "Khu vườn buổi sáng",
    summary_vi: "Cùng bé khám phá khu vườn buổi sớm qua từng trang truyện.",
    phase: "discover",
    domain_key: "vietnamese-language",
    strand_key: "listening-storytelling",
    age_stage: "mam-3-4",
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "free",
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 3,
      criteria_count: 1,
      step_count: 4,
      difficulty: 1,
    },
    assets: overrides?.activityAssets,
    fallback: {
      svg_shape: "sun",
      palette_token: "warm-sun",
      symbol: "📖",
      label: "Truyện khu vườn",
      audio_cue: "chime-soft",
    },
    payload: {
      mode: overrides?.mode ?? "story",
      pages: overrides?.pages ?? buildSamplePages(),
      closing_questions: overrides?.closing_questions ?? [
        "Trong khu vườn buổi sáng, bé thích nhân vật nào nhất?",
        "Khi thấy nắng sớm ấm áp, trong lòng bé cảm thấy thế nào?",
      ],
      emotion_choices: overrides?.emotion_choices,
    },
  };

  return {
    key: "unit-garden-story",
    title_vi: "Buổi sáng dịu dàng của bé",
    summary_vi: "Bài học truyện kể và cảm xúc buổi sáng.",
    theme_key: "plants-garden",
    age_stage: "mam-3-4",
    primary_domain_key: "vietnamese-language",
    domain_keys: ["vietnamese-language", "sel-life-skills"],
    disposition_keys: ["curiosity", "empathy-agency"],
    access_tier: "free",
    estimated_minutes: 6,
    activity_keys: [activity.key],
    activities: [activity],
    adult_guidance_vi: "Bố mẹ đọc chậm rãi và trò chuyện nhẹ nhàng cùng bé.",
    fallback: activity.fallback,
  };
}

const SUN_FALLBACK = {
  svg_shape: "sun",
  palette_token: "warm-sun",
  symbol: "☀️",
  label: "Vui",
  audio_cue: "chime-soft",
} as const;

let activeWrapper: VueWrapper | null = null;

describe("Seam 3 — StoryRhymeActivity bên trong ActivityPlayer", () => {
  beforeEach(() => {
    oscillatorSpies.length = 0;
    resetCurriculumAudioContext();
    vi.stubGlobal("AudioContext", MockAudioContext);
  });

  afterEach(() => {
    activeWrapper?.unmount();
    activeWrapper = null;
    vi.unstubAllGlobals();
    resetCurriculumAudioContext();
  });

  it("Slice 1: phân biệt chế độ truyện kể và đồng dao gõ nhịp, điều hướng 4 trang sang màn cảm xúc cuối bài và quay lại được trang trước", async () => {
    const storyUnit = buildStoryUnit({ mode: "story" });
    activeWrapper = mount(ActivityPlayer, {
      props: {
        unit: storyUnit,
        isGuest: false,
      },
      global: {
        stubs: COMMON_STUBS,
      },
    });
    await flushPromises();

    expect(
      activeWrapper.get('[data-testid="story-rhyme-mode-badge"]').text()
    ).toContain("Truyện tương tác cùng bé");
    expect(
      activeWrapper.find('[data-testid="story-rhyme-beat-btn"]').exists()
    ).toBe(false);

    expect(
      activeWrapper.get('[data-testid="story-rhyme-page-counter"]').text()
    ).toContain("Trang 1 / 4");
    expect(
      activeWrapper.get('[data-testid="story-rhyme-page-text"]').text()
    ).toContain("Sáng sớm ông mặt trời thức dậy");
    // spoken_text chỉ là đầu vào cho giọng đọc, không hiển thị lặp lại
    expect(
      activeWrapper.find('[data-testid="story-rhyme-spoken-text"]').exists()
    ).toBe(false);
    expect(
      activeWrapper.get('[data-testid="story-rhyme-interactive-prompt"]').text()
    ).toContain("Bé hãy chạm chào ông mặt trời ấm áp nhé!");

    const prevBtn = activeWrapper.get('[data-testid="story-rhyme-prev-btn"]');
    const nextBtn = activeWrapper.get('[data-testid="story-rhyme-next-btn"]');
    expect(prevBtn.classes()).toContain("min-h-16");
    expect(prevBtn.classes()).toContain("min-w-16");
    expect(nextBtn.classes()).toContain("min-h-16");
    expect(nextBtn.classes()).toContain("min-w-16");
    expect(prevBtn.attributes("disabled")).toBeDefined();

    // Đi qua hết 4 trang để sang màn phản tư cảm xúc cuối truyện
    await nextBtn.trigger("click");
    expect(
      activeWrapper.get('[data-testid="story-rhyme-page-counter"]').text()
    ).toContain("Trang 2 / 4");

    await activeWrapper
      .get('[data-testid="story-rhyme-prev-btn"]')
      .trigger("click");
    expect(
      activeWrapper.get('[data-testid="story-rhyme-page-counter"]').text()
    ).toContain("Trang 1 / 4");

    for (let step = 0; step < 4; step += 1) {
      await activeWrapper
        .get('[data-testid="story-rhyme-next-btn"]')
        .trigger("click");
    }

    expect(
      activeWrapper.find('[data-testid="story-rhyme-closing-view"]').exists()
    ).toBe(true);

    // Từ màn cảm xúc cuối truyện có thể quay lại các trang trước
    const backToPagesBtn = activeWrapper.get(
      '[data-testid="story-rhyme-back-to-pages-btn"]'
    );
    expect(backToPagesBtn.classes()).toContain("min-h-16");
    expect(backToPagesBtn.classes()).toContain("min-w-16");
    await backToPagesBtn.trigger("click");

    expect(
      activeWrapper.find('[data-testid="story-rhyme-closing-view"]').exists()
    ).toBe(false);
    expect(
      activeWrapper.get('[data-testid="story-rhyme-page-counter"]').text()
    ).toContain("Trang 4 / 4");

    // Mount chế độ đồng dao Việt Nam: hiện nút Gõ nhịp đồng dao >= 64px, phát nhịp trống ấm + đổi trạng thái nhịp
    activeWrapper.unmount();
    oscillatorSpies.length = 0;

    const rhymeUnit = buildStoryUnit({ mode: "rhyme" });
    activeWrapper = mount(ActivityPlayer, {
      props: {
        unit: rhymeUnit,
        isGuest: false,
      },
      global: {
        stubs: COMMON_STUBS,
      },
    });
    await flushPromises();

    expect(
      activeWrapper.get('[data-testid="story-rhyme-mode-badge"]').text()
    ).toContain("Đồng dao Việt Nam");

    const beatBtn = activeWrapper.get('[data-testid="story-rhyme-beat-btn"]');
    expect(beatBtn.classes()).toContain("min-h-16");
    expect(beatBtn.classes()).toContain("min-w-16");
    expect(beatBtn.text()).toContain("Gõ nhịp đồng dao");
    expect(beatBtn.attributes("data-beat-pulse")).toBe("false");

    await beatBtn.trigger("click");
    expect(oscillatorSpies.length).toBeGreaterThan(0);
    expect(beatBtn.attributes("data-beat-pulse")).toBe("true");
  });

  function pagesWithHotspots(): StoryRhymePage[] {
    return buildSamplePages().map((page, index) =>
      index === 0
        ? {
            ...page,
            image_asset_key: "curriculum/story/broken-sun.webp",
            hotspots: [
              {
                hotspot_key: "sun-friend",
                character_vi: "Ông mặt trời",
                reaction_vi: "Ông mặt trời mỉm cười chào bé!",
                fallback: page.fallback,
              },
              {
                hotspot_key: "garden-friend",
                character_vi: "Khu vườn",
                reaction_vi: "Khu vườn rì rào đón nắng sớm.",
                fallback: page.fallback,
              },
            ],
          }
        : page
    );
  }

  it("nạp trước danh sách giọng khi mở truyện và gỡ listener khi gỡ component", async () => {
    const getVoices = vi.fn(() => []);
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    vi.stubGlobal("speechSynthesis", {
      speak: vi.fn(),
      cancel: vi.fn(),
      getVoices,
      addEventListener,
      removeEventListener,
    });
    activeWrapper = mount(ActivityPlayer, {
      props: { unit: buildStoryUnit({ mode: "story" }), isGuest: false },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();
    expect(getVoices).toHaveBeenCalled();
    expect(addEventListener).toHaveBeenCalledWith(
      "voiceschanged",
      expect.any(Function)
    );
    activeWrapper.unmount();
    activeWrapper = null;
    expect(removeEventListener).toHaveBeenCalled();
  });

  it("Slice 2: nút đọc to dùng WebAudio khi không có giọng thu sẵn và dùng speechSynthesis (vi-VN) khi trình duyệt hỗ trợ", async () => {
    activeWrapper = mount(ActivityPlayer, {
      props: { unit: buildStoryUnit({ mode: "story" }), isGuest: false },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    const listenBtn = activeWrapper.get(
      '[data-testid="story-rhyme-listen-btn"]'
    );
    expect(listenBtn.classes()).toContain("min-h-16");
    expect(listenBtn.classes()).toContain("min-w-16");

    await listenBtn.trigger("click");
    expect(oscillatorSpies.length).toBeGreaterThan(0);

    interface SpokenUtterance {
      text: string;
      lang: string;
    }
    const spoken: SpokenUtterance[] = [];
    const speak = vi.fn((utterance: SpokenUtterance): void => {
      spoken.push(utterance);
    });
    vi.stubGlobal("speechSynthesis", {
      speak,
      cancel: vi.fn(),
      getVoices: () => [{ lang: "vi-VN" }],
    });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        text: string;
        constructor(text: string) {
          this.text = text;
        }
      }
    );
    await listenBtn.trigger("click");
    expect(speak).toHaveBeenCalledTimes(1);
    const utterance = spoken[0];
    expect(utterance?.lang).toBe("vi-VN");
    expect(utterance?.text).toContain("chiếu nắng ấm xuống khu vườn nhỏ");
  });

  it("Slice 3: ảnh trang lỗi rơi về SVG fallback; chạm nhân vật hiện phản hồi và phát âm thanh, nhiều điểm chạm >= 64px", async () => {
    activeWrapper = mount(ActivityPlayer, {
      props: {
        unit: buildStoryUnit({ pages: pagesWithHotspots() }),
        isGuest: false,
      },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    const pageImage = activeWrapper.find(
      '[data-testid="think-play-item-image"]'
    );
    expect(pageImage.exists()).toBe(true);
    await pageImage.trigger("error");
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="think-play-item-image"]').exists()
    ).toBe(false);
    expect(
      activeWrapper.find('[data-testid="think-play-svg-fallback"]').exists()
    ).toBe(true);

    expect(
      activeWrapper
        .find('[data-testid="story-rhyme-hotspot-reaction"]')
        .exists()
    ).toBe(false);
    const sunBtn = activeWrapper.get(
      '[data-testid="story-rhyme-hotspot-sun-friend"]'
    );
    expect(sunBtn.classes()).toContain("min-h-16");
    expect(sunBtn.classes()).toContain("min-w-16");
    const before = oscillatorSpies.length;
    await sunBtn.trigger("click");
    expect(oscillatorSpies.length).toBeGreaterThan(before);
    expect(
      activeWrapper.get('[data-testid="story-rhyme-hotspot-reaction"]').text()
    ).toContain("Ông mặt trời mỉm cười chào bé!");

    await activeWrapper
      .get('[data-testid="story-rhyme-hotspot-garden-friend"]')
      .trigger("click");
    expect(
      activeWrapper.get('[data-testid="story-rhyme-hotspot-reaction"]').text()
    ).toContain("Khu vườn rì rào đón nắng sớm.");
  });

  it("Slice 4: màn cảm xúc cuối bài hiện câu hỏi + lựa chọn cảm xúc (phản hồi ấm, không chấm đúng/sai) và nút hoàn thành phát sự kiện Seam 3", async () => {
    const emotionChoices: NonNullable<
      StoryRhymeActivity["payload"]["emotion_choices"]
    > = [
      {
        choice_key: "feel-happy",
        label_vi: "Bé thấy vui",
        response_vi: "Bé vui thì khu vườn cũng vui!",
        fallback: buildSamplePages()[0]?.fallback ?? {
          svg_shape: "sun",
          palette_token: "warm-sun",
          symbol: "☀️",
          label: "Vui",
          audio_cue: "chime-soft",
        },
      },
      {
        choice_key: "feel-calm",
        label_vi: "Bé thấy bình yên",
        response_vi: "Bình yên thật dễ chịu nhỉ!",
        fallback: buildSamplePages()[1]?.fallback ?? {
          svg_shape: "leaf",
          palette_token: "meadow-green",
          symbol: "🍃",
          label: "Bình yên",
          audio_cue: "chime-soft",
        },
      },
    ];
    activeWrapper = mount(ActivityPlayer, {
      props: {
        unit: buildStoryUnit({ emotion_choices: emotionChoices }),
        isGuest: false,
      },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    for (let step = 0; step < 4; step += 1) {
      await activeWrapper
        .get('[data-testid="story-rhyme-next-btn"]')
        .trigger("click");
    }
    expect(
      activeWrapper.get('[data-testid="story-rhyme-closing-question"]').text()
    ).toContain("bé thích nhân vật nào nhất");

    const calmBtn = activeWrapper.get(
      '[data-testid="story-rhyme-emotion-feel-calm"]'
    );
    expect(calmBtn.classes()).toContain("min-h-16");
    expect(calmBtn.classes()).toContain("min-w-16");
    expect(
      activeWrapper
        .find('[data-testid="story-rhyme-emotion-response"]')
        .exists()
    ).toBe(false);
    await calmBtn.trigger("click");
    expect(
      activeWrapper.get('[data-testid="story-rhyme-emotion-response"]').text()
    ).toContain("Bình yên thật dễ chịu nhỉ!");
    // Đổi ý thoải mái, không có đáp án sai
    await activeWrapper
      .get('[data-testid="story-rhyme-emotion-feel-happy"]')
      .trigger("click");
    expect(
      activeWrapper.get('[data-testid="story-rhyme-emotion-response"]').text()
    ).toContain("Bé vui thì khu vườn cũng vui!");

    const completeBtn = activeWrapper.get(
      '[data-testid="story-rhyme-complete-btn"]'
    );
    expect(completeBtn.classes()).toContain("min-h-16");
    await completeBtn.trigger("click");
    await flushPromises();
    expect(activeWrapper.emitted("activity-complete")).toEqual([
      ["sample-garden-story"],
    ]);
    expect(activeWrapper.emitted("unit-complete")).toEqual([
      ["unit-garden-story"],
    ]);
  });

  it("Slice 5: truyện không có emotion_choices vẫn hoàn thành được; toàn bộ player không dùng setInterval/đếm ngược/chữ phạt", async () => {
    const intervalSpy = vi.spyOn(globalThis, "setInterval");
    activeWrapper = mount(ActivityPlayer, {
      props: { unit: buildStoryUnit({ mode: "rhyme" }), isGuest: false },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();
    for (let step = 0; step < 4; step += 1) {
      await activeWrapper
        .get('[data-testid="story-rhyme-next-btn"]')
        .trigger("click");
    }
    expect(
      activeWrapper
        .find('[data-testid="story-rhyme-emotion-feel-happy"]')
        .exists()
    ).toBe(false);
    expect(activeWrapper.text()).not.toMatch(PENALTY_WORDS);
    expect(activeWrapper.html()).not.toContain("dark:");
    await activeWrapper
      .get('[data-testid="story-rhyme-complete-btn"]')
      .trigger("click");
    await flushPromises();
    expect(activeWrapper.emitted("activity-complete")).toEqual([
      ["sample-garden-story"],
    ]);
    expect(intervalSpy).not.toHaveBeenCalled();
    intervalSpy.mockRestore();
  });

  interface NarrationProbe {
    readonly cancel: ReturnType<typeof vi.fn>;
    readonly speak: ReturnType<typeof vi.fn>;
    readonly pause: ReturnType<typeof vi.fn>;
  }

  function stubNarration(): NarrationProbe {
    const cancel = vi.fn();
    const speak = vi.fn();
    const pause = vi.fn();
    vi.stubGlobal("speechSynthesis", {
      speak,
      cancel,
      getVoices: () => [{ lang: "vi-VN" }],
    });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        text: string;
        constructor(text: string) {
          this.text = text;
        }
      }
    );
    vi.stubGlobal(
      "Audio",
      class {
        addEventListener = vi.fn();
        play = vi.fn().mockResolvedValue(undefined);
        pause = pause;
      }
    );
    return { cancel, speak, pause };
  }

  it("Slice 6: giọng đọc dừng khi đổi trang, sang màn cảm xúc và khi gỡ component (hoàn thành được kiểm ở Slice 8)", async () => {
    const probe = stubNarration();
    activeWrapper = mount(ActivityPlayer, {
      props: { unit: buildStoryUnit({ mode: "story" }), isGuest: false },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    await activeWrapper
      .get('[data-testid="story-rhyme-listen-btn"]')
      .trigger("click");
    expect(probe.speak).toHaveBeenCalledTimes(1);
    const cancelAfterListen = probe.cancel.mock.calls.length;

    await activeWrapper
      .get('[data-testid="story-rhyme-next-btn"]')
      .trigger("click");
    expect(probe.cancel.mock.calls.length).toBeGreaterThan(cancelAfterListen);

    const cancelBeforePrev = probe.cancel.mock.calls.length;
    await activeWrapper
      .get('[data-testid="story-rhyme-prev-btn"]')
      .trigger("click");
    expect(probe.cancel.mock.calls.length).toBeGreaterThan(cancelBeforePrev);

    for (let step = 0; step < 4; step += 1) {
      await activeWrapper
        .get('[data-testid="story-rhyme-next-btn"]')
        .trigger("click");
    }
    const cancelBeforeUnmount = probe.cancel.mock.calls.length;
    activeWrapper.unmount();
    activeWrapper = null;
    expect(probe.cancel.mock.calls.length).toBeGreaterThan(cancelBeforeUnmount);
  });

  it("Slice 7: file audio thu sẵn bị pause khi đổi trang và khi gỡ component", async () => {
    const probe = stubNarration();
    const pages = buildSamplePages().map((page, index) =>
      index === 0
        ? { ...page, audio_asset_key: "curriculum/story/page-1.mp3" }
        : page
    );
    activeWrapper = mount(ActivityPlayer, {
      props: { unit: buildStoryUnit({ pages }), isGuest: false },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();
    await activeWrapper
      .get('[data-testid="story-rhyme-listen-btn"]')
      .trigger("click");
    expect(probe.speak).not.toHaveBeenCalled();
    expect(probe.pause).not.toHaveBeenCalled();

    await activeWrapper
      .get('[data-testid="story-rhyme-next-btn"]')
      .trigger("click");
    expect(probe.pause).toHaveBeenCalledTimes(1);

    await activeWrapper
      .get('[data-testid="story-rhyme-prev-btn"]')
      .trigger("click");
    await activeWrapper
      .get('[data-testid="story-rhyme-listen-btn"]')
      .trigger("click");
    activeWrapper.unmount();
    activeWrapper = null;
    expect(probe.pause).toHaveBeenCalledTimes(2);
  });

  it("Slice 8: hai truyện liên tiếp — truyện thứ hai bắt đầu từ trang 1, không còn chọn cảm xúc/điểm chạm cũ, và giọng đọc dừng", async () => {
    const probe = stubNarration();
    const choices: NonNullable<
      StoryRhymeActivity["payload"]["emotion_choices"]
    > = [
      {
        choice_key: "feel-happy",
        label_vi: "Bé thấy vui",
        response_vi: "Vui quá!",
        fallback: buildSamplePages()[0]?.fallback ?? SUN_FALLBACK,
      },
      {
        choice_key: "feel-calm",
        label_vi: "Bé thấy bình yên",
        response_vi: "Bình yên nhé!",
        fallback: buildSamplePages()[1]?.fallback ?? SUN_FALLBACK,
      },
    ];
    const first = buildStoryUnit({
      pages: pagesWithHotspots(),
      emotion_choices: choices,
    });
    const firstActivity = first.activities[0];
    if (firstActivity?.kind !== "story-rhyme") {
      throw new Error("expected story-rhyme");
    }
    const secondActivity: StoryRhymeActivity = {
      ...firstActivity,
      key: "sample-garden-story-2",
    };
    const unit: HydratedLearningUnit = {
      ...first,
      activity_keys: [firstActivity.key, secondActivity.key],
      activities: [firstActivity, secondActivity],
    };
    activeWrapper = mount(ActivityPlayer, {
      props: { unit, isGuest: false },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    await activeWrapper
      .get('[data-testid="story-rhyme-hotspot-sun-friend"]')
      .trigger("click");
    for (let step = 0; step < 4; step += 1) {
      await activeWrapper
        .get('[data-testid="story-rhyme-next-btn"]')
        .trigger("click");
    }
    await activeWrapper
      .get('[data-testid="story-rhyme-emotion-feel-calm"]')
      .trigger("click");
    const cancelBefore = probe.cancel.mock.calls.length;
    await activeWrapper
      .get('[data-testid="story-rhyme-complete-btn"]')
      .trigger("click");
    await flushPromises();

    expect(activeWrapper.emitted("activity-complete")).toEqual([
      ["sample-garden-story"],
    ]);
    expect(probe.cancel.mock.calls.length).toBeGreaterThan(cancelBefore);
    expect(
      activeWrapper.get('[data-testid="story-rhyme-page-counter"]').text()
    ).toContain("Trang 1 / 4");
    expect(
      activeWrapper.find('[data-testid="story-rhyme-closing-view"]').exists()
    ).toBe(false);
    expect(
      activeWrapper
        .find('[data-testid="story-rhyme-hotspot-reaction"]')
        .exists()
    ).toBe(false);

    for (let step = 0; step < 4; step += 1) {
      await activeWrapper
        .get('[data-testid="story-rhyme-next-btn"]')
        .trigger("click");
    }
    expect(
      activeWrapper
        .find('[data-testid="story-rhyme-emotion-response"]')
        .exists()
    ).toBe(false);
  });
});
