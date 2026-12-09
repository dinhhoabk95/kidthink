// @vitest-environment happy-dom
import type { InquiryDialogueActivity } from "@mindkid/curriculum";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InquiryDialogueActivityView from "~/components/curriculum/inquiry-dialogue-activity.vue";
import { resetCurriculumAudioContext } from "~/utils/curriculum-sound";

const JUDGEMENT_WORDS =
  /đúng rồi|sai rồi|chưa đúng|thử lại|điểm số|đếm ngược|hết giờ|trừ điểm|đáp án đúng/i;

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

class MockAudioContext {
  state: AudioContextState = "running";
  currentTime = 0;
  destination = {};
  resume = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);
  createOscillator(): MockOscillator {
    return new MockOscillator();
  }
  createGain(): MockGain {
    return new MockGain();
  }
}

const ACTIVITY: InquiryDialogueActivity = {
  key: "test-inquiry",
  title_vi: "Một món đồ chơi, hai người bạn",
  summary_vi: "Trò chuyện về chia sẻ.",
  kind: "inquiry-dialogue",
  phase: "apply-reflect",
  domain_key: "sel-life-skills",
  strand_key: "p4c-tokkatsu",
  age_stage: "choi-4-5",
  disposition_keys: ["reflectiveness"],
  access_tier: "login",
  estimated_minutes: 5,
  cognitive_load: {
    object_count: 2,
    criteria_count: 1,
    step_count: 2,
    difficulty: 1,
  },
  fallback: {
    svg_shape: "heart",
    palette_token: "coral-peach",
    symbol: "💬",
    label: "Trò chuyện",
    audio_cue: "breeze-gentle",
  },
  payload: {
    scenario_vi: "Hai bạn cùng muốn chiếc xe cứu hỏa.",
    focus: "p4c",
    scene_symbols: ["🚒", "🧒"],
    open_questions: [
      "Làm sao để cả hai cùng vui?",
      "Bé sẽ nói gì với bạn?",
      "Bé thấy thế nào khi chờ?",
    ],
    thought_starters: ["Chơi luân phiên", "Chơi cùng nhau"],
    adult_facilitation_tip_vi: "Lắng nghe trọn vẹn ý kiến của bé.",
    closing_message_vi: "Cảm ơn bé đã chia sẻ!",
  },
};

let wrapper: VueWrapper | null = null;

function mountView(activity: InquiryDialogueActivity): VueWrapper {
  wrapper = mount(InquiryDialogueActivityView, {
    props: { activity },
    attachTo: document.body,
    global: { stubs: COMMON_STUBS },
  });
  return wrapper;
}

describe("Seam 3 — InquiryDialogueActivity", () => {
  beforeEach(() => {
    resetCurriculumAudioContext();
    vi.stubGlobal("AudioContext", MockAudioContext);
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    vi.unstubAllGlobals();
    resetCurriculumAudioContext();
  });

  it("hiện tranh tình huống, câu hỏi đầu, gợi ý và mẹo người lớn", () => {
    const view = mountView(ACTIVITY);
    expect(view.get('[data-testid="inquiry-scenario"]').text()).toContain(
      "xe cứu hỏa"
    );
    expect(view.get('[data-testid="inquiry-scene-symbols"]').text()).toContain(
      "🚒"
    );
    expect(view.get('[data-testid="inquiry-question"]').text()).toBe(
      "Làm sao để cả hai cùng vui?"
    );
    expect(
      view.get('[data-testid="inquiry-question-counter"]').text()
    ).toContain("1 / 3");
    expect(
      view.findAll('[data-testid="inquiry-thought-starter"]')
    ).toHaveLength(2);
    expect(view.get('[data-testid="inquiry-adult-tip"]').text()).toContain(
      "Lắng nghe"
    );
  });

  it("'Câu tiếp' đi qua 3 câu hỏi, chuyển tiêu điểm tới câu mới, ẩn nút ở câu cuối", async () => {
    const view = mountView(ACTIVITY);
    await view
      .get('[data-testid="inquiry-next-question-btn"]')
      .trigger("click");
    expect(view.get('[data-testid="inquiry-question"]').text()).toBe(
      "Bé sẽ nói gì với bạn?"
    );
    expect(document.activeElement).toBe(
      view.get('[data-testid="inquiry-question"]').element
    );
    await view
      .get('[data-testid="inquiry-next-question-btn"]')
      .trigger("click");
    expect(view.get('[data-testid="inquiry-question"]').text()).toBe(
      "Bé thấy thế nào khi chờ?"
    );
    expect(
      view.find('[data-testid="inquiry-next-question-btn"]').exists()
    ).toBe(false);
  });

  it("'Bé xong rồi' luôn bấm được; bước 1 hiện lời kết, bước 2 'Tiếp tục' mới emit complete; không phán xét", async () => {
    const view = mountView(ACTIVITY);
    const done = view.get('[data-testid="inquiry-complete-btn"]');
    expect(done.attributes("disabled")).toBeUndefined();
    expect(done.classes()).toContain("min-h-16");
    await done.trigger("click");
    expect(view.emitted("complete")).toBeUndefined();
    expect(
      view.get('[data-testid="inquiry-closing-message"]').text()
    ).toContain("Cảm ơn bé");
    expect(view.find('[data-testid="inquiry-complete-btn"]').exists()).toBe(
      false
    );
    const next = view.get('[data-testid="inquiry-continue-btn"]');
    expect(next.classes()).toContain("min-h-16");
    expect(document.activeElement).toBe(next.element);
    const describedBy = next.attributes("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(view.get(`#${describedBy}`).text()).toContain("Cảm ơn bé");
    await next.trigger("click");
    expect(view.emitted("complete")).toEqual([[ACTIVITY.key]]);
    expect(view.text()).not.toMatch(JUDGEMENT_WORDS);
  });

  it("nút nghe đọc tình huống và câu hỏi hiện tại bằng speechSynthesis khi có giọng vi", async () => {
    const speak = vi.fn();
    const utterances: string[] = [];
    class MockUtterance {
      lang = "";
      voice: SpeechSynthesisVoice | null = null;
      constructor(text: string) {
        utterances.push(text);
      }
    }
    vi.stubGlobal("SpeechSynthesisUtterance", MockUtterance);
    vi.stubGlobal("speechSynthesis", {
      speak,
      cancel: vi.fn(),
      getVoices: () => [{ lang: "vi-VN", name: "Vi" }],
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: globalThis.speechSynthesis,
    });
    const view = mountView(ACTIVITY);
    await view
      .get('[data-testid="inquiry-listen-scenario-btn"]')
      .trigger("click");
    await view
      .get('[data-testid="inquiry-listen-question-btn"]')
      .trigger("click");
    expect(utterances).toEqual([
      "Hai bạn cùng muốn chiếc xe cứu hỏa.",
      "Làm sao để cả hai cùng vui?",
    ]);
    expect(speak).toHaveBeenCalledTimes(2);
  });

  it("nạp trước danh sách giọng khi mở và gỡ listener voiceschanged khi gỡ component", () => {
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    vi.stubGlobal("speechSynthesis", {
      speak: vi.fn(),
      cancel: vi.fn(),
      getVoices: () => [],
      addEventListener,
      removeEventListener,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: globalThis.speechSynthesis,
    });
    const view = mountView(ACTIVITY);
    expect(addEventListener).toHaveBeenCalledWith(
      "voiceschanged",
      expect.any(Function)
    );
    expect(removeEventListener).not.toHaveBeenCalled();
    view.unmount();
    wrapper = null;
    expect(removeEventListener).toHaveBeenCalledWith(
      "voiceschanged",
      expect.any(Function)
    );
  });
});
