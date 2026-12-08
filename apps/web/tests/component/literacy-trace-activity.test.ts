// @vitest-environment happy-dom
import type { LiteracyTraceActivity } from "@mindkid/curriculum";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LiteracyTraceActivityView from "~/components/curriculum/literacy-trace-activity.vue";
import { resetCurriculumAudioContext } from "~/utils/curriculum-sound";

const PENALTY_WORDS = /đếm ngược|hết giờ|trừ điểm|thua cuộc|điểm số/i;

const COMMON_STUBS = {
  UIcon: {
    props: ["name"],
    template: '<i :data-icon="name" />',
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

let oscillatorCount = 0;

class MockAudioContext {
  state: AudioContextState = "running";
  currentTime = 0;
  destination = {};
  resume = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);
  createOscillator(): MockOscillator {
    oscillatorCount += 1;
    return new MockOscillator();
  }
  createGain(): MockGain {
    return new MockGain();
  }
}

const FALLBACK = {
  svg_shape: "star",
  palette_token: "sky-blue",
  symbol: "⭐",
  label: "Ngôi sao",
  audio_cue: "chime-soft",
} as const;

const BASE = {
  key: "test-literacy",
  title_vi: "Luyện chữ thử",
  summary_vi: "Bé luyện chữ cùng bố mẹ.",
  kind: "literacy-trace",
  phase: "play-create",
  domain_key: "vietnamese-language",
  strand_key: "vietnamese-letters-tones",
  age_stage: "pre-k-5-6",
  disposition_keys: ["persistence"],
  access_tier: "login",
  estimated_minutes: 5,
  cognitive_load: {
    object_count: 3,
    criteria_count: 1,
    step_count: 2,
    difficulty: 2,
  },
  fallback: FALLBACK,
} as const;

const COMMON_PAYLOAD = {
  target_grapheme: "a",
  spoken_phoneme: "a",
  prompt_vi: "Bé nghe và chọn nhé.",
  example_words: [{ word: "cá", spoken_text: "con cá", fallback: FALLBACK }],
  success_feedback_vi: "Hoan hô, bé giỏi quá!",
  gentle_hint_vi: "Mình nghe lại rồi thử lần nữa nhé.",
};

function choice(key: string, grapheme: string, isTarget: boolean) {
  return {
    choice_key: key,
    grapheme,
    spoken_text: grapheme,
    is_target: isTarget,
  };
}

const RECOGNITION: LiteracyTraceActivity = {
  ...BASE,
  payload: {
    ...COMMON_PAYLOAD,
    mode: "letter-recognition",
    choices: [
      choice("letter-a", "a", true),
      choice("letter-o", "o", false),
      choice("letter-e", "e", false),
    ],
  },
};

const TONE: LiteracyTraceActivity = {
  ...BASE,
  key: "test-tone",
  payload: {
    ...COMMON_PAYLOAD,
    mode: "tone-mark",
    target_grapheme: "má",
    spoken_phoneme: "má",
    base_syllable: "ma",
    choices: [
      choice("tone-ngang", "ma", false),
      choice("tone-sac", "má", true),
      choice("tone-huyen", "mà", false),
    ],
  },
};

const BLEND: LiteracyTraceActivity = {
  ...BASE,
  key: "test-blend",
  payload: {
    ...COMMON_PAYLOAD,
    mode: "syllable-blend",
    target_grapheme: "mẹ",
    spoken_phoneme: "mẹ",
    blend: {
      onset: "m",
      spoken_onset: "mờ",
      rime: "ẹ",
      spoken_rime: "ẹ",
      result: "mẹ",
      spoken_result: "mẹ",
    },
    distractor_parts: [
      { text: "b", spoken_text: "bờ" },
      { text: "ạ", spoken_text: "ạ" },
    ],
  },
};

const STROKE: LiteracyTraceActivity = {
  ...BASE,
  key: "test-stroke",
  strand_key: "grid-stroke-tracing",
  payload: {
    ...COMMON_PAYLOAD,
    mode: "stroke-trace",
    guide: { cols: 4, rows: 3 },
    strokes: [
      {
        stroke_key: "stroke-down",
        direction_vi: "Kéo từ trên xuống",
        points: [
          { x: 1, y: 0.8 },
          { x: 1, y: 1.6 },
          { x: 1, y: 2.4 },
        ],
      },
      {
        stroke_key: "stroke-right",
        direction_vi: "Kéo sang phải",
        points: [
          { x: 1.5, y: 1.5 },
          { x: 3, y: 1.5 },
        ],
      },
    ],
  },
};

let wrapper: VueWrapper | null = null;

function mountActivity(activity: LiteracyTraceActivity): VueWrapper {
  wrapper = mount(LiteracyTraceActivityView, {
    props: { activity },
    global: { stubs: COMMON_STUBS },
  });
  return wrapper;
}

// Toạ độ viewBox px (CELL = 80) vì happy-dom không có layout.
async function drag(
  view: VueWrapper,
  from: [number, number],
  to: [number, number]
): Promise<void> {
  const svg = view.get('[data-testid="stroke-board-svg"]');
  await svg.trigger("pointerdown", {
    clientX: from[0],
    clientY: from[1],
    pointerId: 1,
    isPrimary: true,
  });
  await svg.trigger("pointermove", {
    clientX: (from[0] + to[0]) / 2,
    clientY: (from[1] + to[1]) / 2,
    pointerId: 1,
    isPrimary: true,
  });
  await svg.trigger("pointermove", {
    clientX: to[0],
    clientY: to[1],
    pointerId: 1,
    isPrimary: true,
  });
  await svg.trigger("pointerup", {
    clientX: to[0],
    clientY: to[1],
    pointerId: 1,
    isPrimary: true,
  });
}

describe("Seam 3 — LiteracyTraceActivity", () => {
  beforeEach(() => {
    oscillatorCount = 0;
    resetCurriculumAudioContext();
    vi.stubGlobal("AudioContext", MockAudioContext);
    // Không có speechSynthesis/giọng thu sẵn: phải rơi về WebAudio.
    vi.stubGlobal("speechSynthesis", { speak: vi.fn(), cancel: vi.fn() });
    vi.stubGlobal("SpeechSynthesisUtterance", undefined);
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    vi.unstubAllGlobals();
    resetCurriculumAudioContext();
  });

  it("nghe âm mẫu rơi về WebAudio và nút nghe >= 64px", async () => {
    const view = mountActivity(RECOGNITION);
    const listen = view.get('[data-testid="literacy-trace-listen-btn"]');
    expect(listen.classes()).toContain("min-h-16");
    await listen.trigger("click");
    expect(oscillatorCount).toBeGreaterThan(0);
    expect(
      view.get('[data-testid="literacy-trace-audio-feedback"]').text()
    ).toContain("đọc");
    await view.get('[data-testid="literacy-trace-example-0"]').trigger("click");
    expect(view.text()).not.toMatch(PENALTY_WORDS);
  });

  it("letter-recognition: chọn sai chỉ gợi ý nhẹ, chọn đúng mới hiện nút hoàn thành và emit complete", async () => {
    const view = mountActivity(RECOGNITION);
    expect(
      view.find('[data-testid="literacy-trace-complete-btn"]').exists()
    ).toBe(false);

    await view.get('[data-testid="literacy-choice-letter-o"]').trigger("click");
    expect(
      view.get('[data-testid="literacy-trace-feedback"]').text()
    ).toContain("Mình nghe lại");
    expect(
      view.find('[data-testid="literacy-trace-complete-btn"]').exists()
    ).toBe(false);
    expect(
      view
        .get('[data-testid="literacy-choice-letter-o"]')
        .attributes("disabled")
    ).toBeUndefined();

    const target = view.get('[data-testid="literacy-choice-letter-a"]');
    expect(target.classes()).toContain("min-h-24");
    await target.trigger("click");
    expect(
      view.get('[data-testid="literacy-trace-feedback"]').text()
    ).toContain("Hoan hô");
    await view
      .get('[data-testid="literacy-trace-complete-btn"]')
      .trigger("click");
    expect(view.emitted("complete")).toEqual([["test-literacy"]]);
    expect(view.text()).not.toMatch(PENALTY_WORDS);
  });

  it("tone-mark: hiện tiếng gốc và chấm lựa chọn có dấu thanh đúng", async () => {
    const view = mountActivity(TONE);
    expect(
      view.get('[data-testid="literacy-choice-heading"]').text()
    ).toContain("ma");
    await view
      .get('[data-testid="literacy-choice-tone-huyen"]')
      .trigger("click");
    expect(
      view.find('[data-testid="literacy-trace-complete-btn"]').exists()
    ).toBe(false);
    await view.get('[data-testid="literacy-choice-tone-sac"]').trigger("click");
    expect(
      view.find('[data-testid="literacy-trace-complete-btn"]').exists()
    ).toBe(true);
  });

  it("syllable-blend: sai thứ tự gợi ý nhẹ và trả mảnh về; đúng thì hiện tiếng ghép", async () => {
    const view = mountActivity(BLEND);
    expect(view.findAll('[data-testid^="blend-piece-"]')).toHaveLength(4);

    // rime trước, onset sau => sai thứ tự
    await view.get('[data-testid="blend-piece-1"]').trigger("click");
    await view.get('[data-testid="blend-piece-0"]').trigger("click");
    expect(
      view.get('[data-testid="literacy-trace-feedback"]').text()
    ).toContain("Mình nghe lại");
    expect(view.get('[data-testid="blend-slot-0"]').text()).toBe("?");
    expect(view.find('[data-testid="blend-result"]').exists()).toBe(false);

    // Gỡ mảnh đã đặt khi chạm lại khe
    await view.get('[data-testid="blend-piece-2"]').trigger("click");
    expect(view.get('[data-testid="blend-slot-0"]').text()).toBe("b");
    await view.get('[data-testid="blend-slot-0"]').trigger("click");
    expect(view.get('[data-testid="blend-slot-0"]').text()).toBe("?");

    const before = oscillatorCount;
    await view.get('[data-testid="blend-piece-0"]').trigger("click");
    await view.get('[data-testid="blend-piece-1"]').trigger("click");
    expect(view.get('[data-testid="blend-result"]').text()).toBe("mẹ");
    expect(oscillatorCount).toBeGreaterThan(before);
    expect(
      view.find('[data-testid="literacy-trace-complete-btn"]').exists()
    ).toBe(true);
  });

  it("stroke-trace: có ô ly, chấm bắt đầu, mũi tên chiều và touch-action none", () => {
    const view = mountActivity(STROKE);
    const svg = view.get('[data-testid="stroke-board-svg"]');
    expect(svg.attributes("style")).toContain("touch-action: none");
    expect(view.find('[data-testid="stroke-start-dot"]').exists()).toBe(true);
    expect(view.find('[data-testid="stroke-arrow"]').exists()).toBe(true);
    expect(view.get('[data-testid="stroke-direction"]').text()).toContain(
      "từ trên xuống"
    );
    expect(view.get('[data-testid="stroke-progress"]').text()).toContain(
      "1 / 2"
    );
  });

  it("stroke-trace: tô ngược chiều chỉ gợi ý nhẹ và cho tô lại; tô đúng chiều qua đủ nét thì hoàn thành", async () => {
    const view = mountActivity(STROKE);

    // Ngược chiều (dưới lên trên)
    await drag(view, [80, 192], [80, 64]);
    expect(
      view.get('[data-testid="literacy-trace-feedback"]').text()
    ).toContain("Mình nghe lại");
    expect(view.get('[data-testid="stroke-progress"]').text()).toContain(
      "1 / 2"
    );
    expect(view.find('[data-testid="stroke-assist-btn"]').exists()).toBe(false);

    // Đúng chiều nét 1
    await drag(view, [80, 64], [80, 192]);
    expect(view.get('[data-testid="stroke-progress"]').text()).toContain(
      "2 / 2"
    );
    expect(
      view.find('[data-testid="literacy-trace-complete-btn"]').exists()
    ).toBe(false);

    // Đúng chiều nét 2
    await drag(view, [120, 120], [240, 120]);
    expect(
      view.find('[data-testid="literacy-trace-complete-btn"]').exists()
    ).toBe(true);
    await view
      .get('[data-testid="literacy-trace-complete-btn"]')
      .trigger("click");
    expect(view.emitted("complete")).toEqual([["test-stroke"]]);
  });

  it("stroke-trace: sau 3 lần chưa được hiện 'Cùng tô mẫu' để bé đi tiếp", async () => {
    const view = mountActivity(STROKE);
    await drag(view, [80, 192], [80, 64]);
    await drag(view, [240, 64], [240, 192]);
    expect(view.find('[data-testid="stroke-assist-btn"]').exists()).toBe(false);
    await drag(view, [80, 192], [80, 64]);
    const assist = view.get('[data-testid="stroke-assist-btn"]');
    expect(assist.text()).toContain("Cùng tô mẫu");
    expect(assist.classes()).toContain("min-h-16");

    await assist.trigger("click");
    expect(view.get('[data-testid="stroke-progress"]').text()).toContain(
      "2 / 2"
    );
    expect(view.find('[data-testid="stroke-assist-btn"]').exists()).toBe(false);

    await drag(view, [120, 120], [240, 120]);
    expect(
      view.find('[data-testid="literacy-trace-complete-btn"]').exists()
    ).toBe(true);
    await flushPromises();
    expect(view.text()).not.toMatch(PENALTY_WORDS);
  });

  it("chạm rất ngắn không tính là một lượt tô", async () => {
    const view = mountActivity(STROKE);
    const svg = view.get('[data-testid="stroke-board-svg"]');
    await svg.trigger("pointerdown", {
      clientX: 80,
      clientY: 64,
      pointerId: 1,
    });
    await svg.trigger("pointerup", {
      clientX: 80,
      clientY: 64,
      pointerId: 1,
      isPrimary: true,
    });
    expect(view.find('[data-testid="literacy-trace-feedback"]').exists()).toBe(
      false
    );
  });

  it("ngón thứ hai / con trỏ phụ không làm đổi, ngắt hay chấm nét đang tô", async () => {
    const view = mountActivity(STROKE);
    const svg = view.get('[data-testid="stroke-board-svg"]');
    await svg.trigger("pointerdown", {
      clientX: 80,
      clientY: 64,
      pointerId: 1,
      isPrimary: true,
    });
    // Lòng bàn tay (không phải primary) và một con trỏ primary thứ hai: đều bị bỏ qua
    await svg.trigger("pointerdown", {
      clientX: 300,
      clientY: 200,
      pointerId: 2,
      isPrimary: false,
    });
    await svg.trigger("pointerdown", {
      clientX: 300,
      clientY: 200,
      pointerId: 3,
      isPrimary: true,
    });
    await svg.trigger("pointermove", {
      clientX: 80,
      clientY: 128,
      pointerId: 1,
      isPrimary: true,
    });
    await svg.trigger("pointermove", {
      clientX: 300,
      clientY: 20,
      pointerId: 2,
      isPrimary: false,
    });
    // Nhấc con trỏ phụ không được chấm điểm nét
    await svg.trigger("pointerup", {
      clientX: 300,
      clientY: 20,
      pointerId: 2,
      isPrimary: false,
    });
    expect(view.find('[data-testid="literacy-trace-feedback"]').exists()).toBe(
      false
    );
    await svg.trigger("pointermove", {
      clientX: 80,
      clientY: 192,
      pointerId: 1,
      isPrimary: true,
    });
    await svg.trigger("pointerup", {
      clientX: 80,
      clientY: 192,
      pointerId: 1,
      isPrimary: true,
    });
    expect(view.get('[data-testid="stroke-progress"]').text()).toContain(
      "2 / 2"
    );
  });

  it("pointercancel không chấm điểm và không tính lượt hỏng", async () => {
    const view = mountActivity(STROKE);
    const svg = view.get('[data-testid="stroke-board-svg"]');
    for (let i = 0; i < 4; i++) {
      await svg.trigger("pointerdown", {
        clientX: 240,
        clientY: 64,
        pointerId: 1,
        isPrimary: true,
      });
      await svg.trigger("pointermove", {
        clientX: 240,
        clientY: 192,
        pointerId: 1,
        isPrimary: true,
      });
      await svg.trigger("pointercancel", { pointerId: 1, isPrimary: true });
    }
    expect(view.find('[data-testid="literacy-trace-feedback"]').exists()).toBe(
      false
    );
    expect(view.find('[data-testid="stroke-assist-btn"]').exists()).toBe(false);
    expect(view.find('[data-testid="stroke-user-path"]').exists()).toBe(false);
    // Vẫn tô được bình thường sau khi bị huỷ
    await drag(view, [80, 64], [80, 192]);
    expect(view.get('[data-testid="stroke-progress"]').text()).toContain(
      "2 / 2"
    );
  });

  it("đổi activity.key đặt lại toàn bộ trạng thái bảng", async () => {
    const view = mountActivity(STROKE);
    await drag(view, [80, 64], [80, 192]);
    expect(view.get('[data-testid="stroke-progress"]').text()).toContain(
      "2 / 2"
    );
    await view.setProps({ activity: { ...STROKE, key: "test-stroke-2" } });
    expect(view.get('[data-testid="stroke-progress"]').text()).toContain(
      "1 / 2"
    );
    expect(view.find('[data-testid="literacy-trace-feedback"]').exists()).toBe(
      false
    );
    await view.setProps({ activity: { ...RECOGNITION, key: "test-lit-3" } });
    await view.get('[data-testid="literacy-choice-letter-a"]').trigger("click");
    await view.setProps({ activity: { ...RECOGNITION, key: "test-lit-4" } });
    expect(
      view.find('[data-testid="literacy-trace-complete-btn"]').exists()
    ).toBe(false);
    expect(
      view
        .get('[data-testid="literacy-choice-letter-a"]')
        .attributes("disabled")
    ).toBeUndefined();
  });

  it("đổi toạ độ bằng getScreenCTM khi có (offset + scale khác viewBox)", async () => {
    const view = mountActivity(STROKE);
    const svg = view.get('[data-testid="stroke-board-svg"]');
    // client = viewBox * 2 + (100, 50)
    Object.defineProperty(svg.element, "getScreenCTM", {
      value: () => ({
        inverse: () => ({ a: 0.5, b: 0, c: 0, d: 0.5, e: -50, f: -25 }),
      }),
    });
    const toClient = (x: number, y: number): [number, number] => [
      x * 2 + 100,
      y * 2 + 50,
    ];
    await drag(view, toClient(80, 64), toClient(80, 192));
    expect(view.get('[data-testid="stroke-progress"]').text()).toContain(
      "2 / 2"
    );
    expect(view.find('[data-testid="stroke-assist-btn"]').exists()).toBe(false);
  });

  it("giọng đọc: có giọng vi thì đọc bằng speech và blend đọc âm mờ/bờ chứ không đọc chữ rời", async () => {
    const texts: string[] = [];
    vi.stubGlobal("speechSynthesis", {
      speak: vi.fn(),
      cancel: vi.fn(),
      getVoices: () => [{ lang: "vi-VN" }],
    });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        voice: { lang: string } | null = null;
        constructor(text: string) {
          texts.push(text);
        }
      }
    );
    const view = mountActivity(BLEND);
    await view
      .get('[data-testid="literacy-trace-listen-btn"]')
      .trigger("click");
    expect(
      view.get('[data-testid="literacy-trace-audio-feedback"]').text()
    ).toContain("Đang phát");
    await view.get('[data-testid="blend-piece-0"]').trigger("click");
    await view.get('[data-testid="blend-piece-2"]').trigger("click");
    // Mảnh cuối sai cũng được đọc ("bờ"); chỉ cue 'tap' của parent (1 nốt)
    expect(texts).toEqual(["mẹ", "mờ", "bờ"]);
    expect(oscillatorCount).toBe(1);
  });

  it("giọng đọc: không có giọng vi thì dùng WebAudio và nhắc bố mẹ đọc cùng bé", async () => {
    vi.stubGlobal("speechSynthesis", {
      speak: vi.fn(),
      cancel: vi.fn(),
      getVoices: () => [{ lang: "en-US" }],
    });
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    const view = mountActivity(RECOGNITION);
    await view
      .get('[data-testid="literacy-trace-listen-btn"]')
      .trigger("click");
    expect(oscillatorCount).toBeGreaterThan(0);
    expect(
      view.get('[data-testid="literacy-trace-audio-feedback"]').text()
    ).toContain("bố mẹ");
  });

  it("file giọng đọc lỗi thì rơi về âm WebAudio", async () => {
    const listeners: (() => void)[] = [];
    vi.stubGlobal(
      "Audio",
      class {
        addEventListener(_type: string, listener: () => void): void {
          listeners.push(listener);
        }
        pause = vi.fn();
        play = (): Promise<void> => Promise.resolve();
      }
    );
    const view = mountActivity({
      ...RECOGNITION,
      assets: { audio_key: "curriculum/literacy/a.mp3" },
    });
    await view
      .get('[data-testid="literacy-trace-listen-btn"]')
      .trigger("click");
    expect(oscillatorCount).toBe(0);
    listeners[0]?.();
    expect(oscillatorCount).toBeGreaterThan(0);
  });

  it("bước cuối không phát chồng âm báo: chọn đúng chỉ phát một cue hoàn thành", async () => {
    const view = mountActivity(RECOGNITION);
    await view.get('[data-testid="literacy-choice-letter-a"]').trigger("click");
    // Board chỉ đọc (im lặng khi không có giọng vi); parent sở hữu cue 'complete' (3 nốt)
    expect(oscillatorCount).toBe(3);
  });

  it("chọn sai chỉ có đúng một cue 'tap' (parent), board không thêm cue", async () => {
    const view = mountActivity(RECOGNITION);
    await view.get('[data-testid="literacy-choice-letter-o"]').trigger("click");
    expect(oscillatorCount).toBe(1);
  });

  it("blend: mảnh đầu có tap cue; mảnh cuối đúng chỉ đọc kết quả, parent phát complete một lần", async () => {
    const view = mountActivity(BLEND);
    await view.get('[data-testid="blend-piece-0"]').trigger("click");
    expect(oscillatorCount).toBe(1);
    oscillatorCount = 0;
    await view.get('[data-testid="blend-piece-1"]').trigger("click");
    expect(oscillatorCount).toBe(3);
  });

  it("blend có giọng vi: mảnh cuối chỉ đọc kết quả, không đọc rime rồi kết quả", async () => {
    const texts: string[] = [];
    vi.stubGlobal("speechSynthesis", {
      speak: vi.fn(),
      cancel: vi.fn(),
      getVoices: () => [{ lang: "vi-VN" }],
    });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        voice: { lang: string } | null = null;
        constructor(text: string) {
          texts.push(text);
        }
      }
    );
    const view = mountActivity(BLEND);
    await view.get('[data-testid="blend-piece-0"]').trigger("click");
    await view.get('[data-testid="blend-piece-1"]').trigger("click");
    expect(texts).toEqual(["mờ", "mẹ"]);
    expect(oscillatorCount).toBe(3);
  });

  it("nạp trước danh sách giọng khi mở hoạt động và gỡ listener khi gỡ component", () => {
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
    const view = mountActivity(RECOGNITION);
    expect(getVoices).toHaveBeenCalled();
    expect(addEventListener).toHaveBeenCalledWith(
      "voiceschanged",
      expect.any(Function)
    );
    view.unmount();
    wrapper = null;
    expect(removeEventListener).toHaveBeenCalled();
  });

  it("tô đủ nét chỉ phát cue complete một lần", async () => {
    const view = mountActivity(STROKE);
    await drag(view, [80, 64], [80, 192]);
    oscillatorCount = 0;
    await drag(view, [120, 120], [240, 120]);
    expect(oscillatorCount).toBe(3);
  });

  it("blend: chạm mảnh vần đọc đúng âm 'ẹ' rồi ghép đúng đọc 'mẹ'", async () => {
    const texts: string[] = [];
    vi.stubGlobal("speechSynthesis", {
      speak: vi.fn(),
      cancel: vi.fn(),
      getVoices: () => [{ lang: "vi-VN" }],
    });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        voice: { lang: string } | null = null;
        constructor(text: string) {
          texts.push(text);
        }
      }
    );
    const view = mountActivity(BLEND);
    // rime vào ô đầu (sai thứ tự nhưng chưa đủ hai ô): đọc "ẹ"
    await view.get('[data-testid="blend-piece-1"]').trigger("click");
    await view.get('[data-testid="blend-slot-0"]').trigger("click");
    await view.get('[data-testid="blend-piece-0"]').trigger("click");
    await view.get('[data-testid="blend-piece-1"]').trigger("click");
    expect(texts).toEqual(["ẹ", "mờ", "mẹ"]);
  });

  it("aria-label lựa chọn: 'Chữ' cho nhận diện chữ cái, 'Tiếng' cho dấu thanh", () => {
    const letters = mountActivity(RECOGNITION);
    expect(
      letters
        .get('[data-testid="literacy-choice-letter-a"]')
        .attributes("aria-label")
    ).toBe("Chữ a");
    letters.unmount();
    wrapper = null;
    const tones = mountActivity(TONE);
    expect(
      tones
        .get('[data-testid="literacy-choice-tone-sac"]')
        .attributes("aria-label")
    ).toBe("Tiếng má");
  });
});
