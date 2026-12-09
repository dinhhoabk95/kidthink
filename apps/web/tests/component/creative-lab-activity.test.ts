// @vitest-environment happy-dom
import type { CreativeLabActivity } from "@mindkid/curriculum";
import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CreativeLabActivityView from "~/components/curriculum/creative-lab-activity.vue";
import { resetCurriculumAudioContext } from "~/utils/curriculum-sound";

const JUDGEMENT_WORDS =
  /đúng rồi|sai rồi|chưa đúng|thử lại|điểm số|đếm ngược|hết giờ|trừ điểm/i;

const COMMON_STUBS = {
  UIcon: {
    props: ["name"],
    template: '<i :data-icon="name" />',
  },
};

const frequencies: number[] = [];
let oscillatorCount = 0;

class MockOscillator {
  type: OscillatorType = "sine";
  frequency = {
    setValueAtTime: (value: number): void => {
      frequencies.push(value);
    },
  };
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
    oscillatorCount += 1;
    return new MockOscillator();
  }
  createGain(): MockGain {
    return new MockGain();
  }
}

const FALLBACK = {
  svg_shape: "star",
  palette_token: "warm-sun",
  symbol: "🎨",
  label: "Xưởng",
  audio_cue: "chime-soft",
} as const;

const BASE = {
  key: "test-creative",
  title_vi: "Xưởng thử",
  summary_vi: "Bé sáng tạo tự do.",
  kind: "creative-lab",
  phase: "play-create",
  domain_key: "visual-arts",
  strand_key: "drawing-composition",
  age_stage: "choi-4-5",
  disposition_keys: ["creativity"],
  access_tier: "login",
  estimated_minutes: 5,
  cognitive_load: {
    object_count: 4,
    criteria_count: 1,
    step_count: 2,
    difficulty: 1,
  },
  fallback: FALLBACK,
} as const;

const COMMON = {
  prompt_vi: "Bé hãy sáng tạo nhé!",
  completion_message_vi: "Tác phẩm của bé thật đẹp!",
};

const FREE_DRAW: CreativeLabActivity = {
  ...BASE,
  key: "test-free-draw",
  payload: {
    ...COMMON,
    studio: "free-draw",
    palette_tokens: ["warm-sun", "sky-blue", "berry-rose"],
    brush_sizes: [8, 24],
    background_symbol: "🌿",
  },
};

const MUSIC: CreativeLabActivity = {
  ...BASE,
  key: "test-music",
  payload: {
    ...COMMON,
    studio: "music-pad",
    palette_tokens: ["warm-sun"],
    notes: [
      {
        note_key: "n-do",
        label_vi: "Đô",
        pitch: "do",
        octave: 4,
        palette_token: "warm-sun",
      },
      {
        note_key: "n-sol",
        label_vi: "Son",
        pitch: "sol",
        octave: 4,
        palette_token: "sky-blue",
      },
      {
        note_key: "n-do5",
        label_vi: "Đô cao",
        pitch: "do",
        octave: 5,
        palette_token: "berry-rose",
      },
    ],
    rhythm_pads: [{ pad_key: "pad-drum", label_vi: "Trống", cue: "drum-warm" }],
  },
};

const COLLAGE: CreativeLabActivity = {
  ...BASE,
  key: "test-collage",
  payload: {
    ...COMMON,
    studio: "collage-mix",
    palette_tokens: ["warm-sun", "sky-blue", "berry-rose"],
    stickers: [
      { sticker_key: "st-flower", label: "Bông hoa", symbol: "🌸" },
      { sticker_key: "st-sun", label: "Mặt trời", symbol: "☀️" },
    ],
  },
};

let wrapper: VueWrapper | null = null;

function mountLab(activity: CreativeLabActivity): VueWrapper {
  wrapper = mount(CreativeLabActivityView, {
    props: { activity },
    global: { stubs: COMMON_STUBS },
  });
  return wrapper;
}

describe("Seam 3 — CreativeLabActivity", () => {
  beforeEach(() => {
    oscillatorCount = 0;
    frequencies.length = 0;
    resetCurriculumAudioContext();
    vi.stubGlobal("AudioContext", MockAudioContext);
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    vi.unstubAllGlobals();
    resetCurriculumAudioContext();
  });

  it.each([
    ["free-draw", FREE_DRAW],
    ["music-pad", MUSIC],
    ["collage-mix", COLLAGE],
  ] as const)(
    "%s: 'Bé xong rồi' luôn bấm được (>= 64px); bước 1 hiện lời chúc, bước 2 'Tiếp tục' mới emit complete; không chấm đúng/sai",
    async (_studio, activity) => {
      const view = mountLab(activity);
      const done = view.get('[data-testid="creative-lab-complete-btn"]');
      expect(done.attributes("disabled")).toBeUndefined();
      expect(done.classes()).toContain("min-h-16");
      expect(done.text()).toContain("Bé xong rồi");
      expect(
        view.find('[data-testid="creative-lab-completion-message"]').exists()
      ).toBe(false);
      await done.trigger("click");
      expect(view.emitted("complete")).toBeUndefined();
      expect(
        view.get('[data-testid="creative-lab-completion-message"]').text()
      ).toContain("Tác phẩm của bé");
      expect(
        view.find('[data-testid="creative-lab-complete-btn"]').exists()
      ).toBe(false);
      const next = view.get('[data-testid="creative-lab-continue-btn"]');
      expect(next.classes()).toContain("min-h-16");
      expect(next.text()).toContain("Tiếp tục");
      await next.trigger("click");
      expect(view.emitted("complete")).toEqual([[activity.key]]);
      expect(view.text()).not.toMatch(JUDGEMENT_WORDS);
    }
  );

  it("free-draw: kéo con trỏ tạo nét theo màu/cỡ đã chọn, xoá hết làm sạch bảng", async () => {
    const view = mountLab(FREE_DRAW);
    const canvas = view.get('[data-testid="draw-canvas"]');
    expect(canvas.attributes("style")).toContain("touch-action: none");
    expect(view.findAll('[data-testid="draw-stroke"]')).toHaveLength(0);

    await view.get('[data-testid="draw-color-sky-blue"]').trigger("click");
    await view.get('[data-testid="draw-size-24"]').trigger("click");
    await canvas.trigger("pointerdown", {
      clientX: 10,
      clientY: 10,
      pointerId: 1,
      isPrimary: true,
    });
    await canvas.trigger("pointermove", {
      clientX: 60,
      clientY: 40,
      pointerId: 1,
      isPrimary: true,
    });
    await canvas.trigger("pointermove", {
      clientX: 120,
      clientY: 90,
      pointerId: 1,
      isPrimary: true,
    });
    await canvas.trigger("pointerup", {
      clientX: 120,
      clientY: 90,
      pointerId: 1,
      isPrimary: true,
    });
    // Di chuyển sau khi nhấc không vẽ thêm
    await canvas.trigger("pointermove", {
      clientX: 200,
      clientY: 200,
      pointerId: 1,
      isPrimary: true,
    });

    const strokes = view.findAll('[data-testid="draw-stroke"]');
    expect(strokes).toHaveLength(1);
    const stroke = strokes[0];
    expect(stroke?.attributes("stroke-width")).toBe("24");
    expect(stroke?.classes().join(" ")).toContain("stroke-art-blue");
    expect(stroke?.attributes("points")?.split(" ")).toHaveLength(4);

    await view.get('[data-testid="draw-clear-btn"]').trigger("click");
    expect(view.findAll('[data-testid="draw-stroke"]')).toHaveLength(0);
  });

  it("free-draw: nút màu và cỡ bút đạt vùng chạm >= 64px", () => {
    const view = mountLab(FREE_DRAW);
    for (const id of ["draw-color-warm-sun", "draw-size-8", "draw-clear-btn"]) {
      expect(view.get(`[data-testid="${id}"]`).classes()).toContain("min-h-16");
    }
  });

  it("music-pad: phím nốt phát tone WebAudio đúng tần số và dải giai điệu ghi lại nốt", async () => {
    const view = mountLab(MUSIC);
    await view.get('[data-testid="pad-note-n-do"]').trigger("click");
    await view.get('[data-testid="pad-note-n-sol"]').trigger("click");
    await view.get('[data-testid="pad-note-n-do5"]').trigger("click");
    expect(frequencies[0]).toBeCloseTo(261.63, 1);
    expect(frequencies[1]).toBeCloseTo(392, 1);
    expect(frequencies[2]).toBeCloseTo(523.25, 1);
    expect(view.findAll('[data-testid="melody-note"]')).toHaveLength(3);

    const before = oscillatorCount;
    await view.get('[data-testid="pad-rhythm-pad-drum"]').trigger("click");
    expect(oscillatorCount).toBeGreaterThan(before);
  });

  it("music-pad: dải giai điệu giữ tối đa 8 nốt gần nhất", async () => {
    const view = mountLab(MUSIC);
    for (let i = 0; i < 10; i++) {
      await view.get('[data-testid="pad-note-n-do"]').trigger("click");
    }
    expect(view.findAll('[data-testid="melody-note"]')).toHaveLength(8);
  });

  it("collage-mix: chọn hai màu hiện màu pha, đặt và gỡ hình dán", async () => {
    const view = mountLab(COLLAGE);
    expect(
      view.get('[data-testid="mix-result"]').attributes("data-token")
    ).toBe("sand-cream");
    await view.get('[data-testid="mix-color-warm-sun"]').trigger("click");
    await view.get('[data-testid="mix-color-sky-blue"]').trigger("click");
    expect(
      view.get('[data-testid="mix-result"]').attributes("data-token")
    ).toBe("meadow-green");

    // Chọn màu thứ ba đẩy màu cũ nhất ra
    await view.get('[data-testid="mix-color-berry-rose"]').trigger("click");
    expect(
      view.get('[data-testid="mix-result"]').attributes("data-token")
    ).toBe("lavender-soft");

    await view
      .get('[data-testid="collage-sticker-st-flower"]')
      .trigger("click");
    await view.get('[data-testid="collage-sticker-st-sun"]').trigger("click");
    const placed = view.findAll('[data-testid="collage-placed"]');
    expect(placed.map((p) => p.attributes("data-sticker-key"))).toEqual([
      "st-flower",
      "st-sun",
    ]);

    await view.get('[data-testid="collage-clear-btn"]').trigger("click");
    expect(view.findAll('[data-testid="collage-placed"]')).toHaveLength(0);
  });

  it("free-draw: con trỏ phụ và pointercancel không phá nét đang vẽ", async () => {
    const view = mountLab(FREE_DRAW);
    const canvas = view.get('[data-testid="draw-canvas"]');
    await canvas.trigger("pointerdown", {
      clientX: 10,
      clientY: 10,
      pointerId: 1,
      isPrimary: true,
    });
    // Ngón thứ hai: bị bỏ qua, không tạo nét mới
    await canvas.trigger("pointerdown", {
      clientX: 300,
      clientY: 300,
      pointerId: 2,
      isPrimary: false,
    });
    await canvas.trigger("pointermove", {
      clientX: 300,
      clientY: 300,
      pointerId: 2,
      isPrimary: false,
    });
    await canvas.trigger("pointermove", {
      clientX: 50,
      clientY: 50,
      pointerId: 1,
      isPrimary: true,
    });
    expect(view.findAll('[data-testid="draw-stroke"]')).toHaveLength(1);
    expect(
      view.findAll('[data-testid="draw-stroke"]')[0]?.attributes("points")
    ).toBe("10.0,10.0 10.0,10.0 50.0,50.0");

    // Con trỏ phụ nhấc lên không kết thúc nét; huỷ con trỏ chính thì nhả
    await canvas.trigger("pointerup", {
      clientX: 300,
      clientY: 300,
      pointerId: 2,
      isPrimary: false,
    });
    await canvas.trigger("pointermove", {
      clientX: 60,
      clientY: 60,
      pointerId: 1,
      isPrimary: true,
    });
    await canvas.trigger("pointercancel", { pointerId: 1, isPrimary: true });
    await canvas.trigger("pointermove", {
      clientX: 90,
      clientY: 90,
      pointerId: 1,
      isPrimary: true,
    });
    expect(
      view.findAll('[data-testid="draw-stroke"]')[0]?.attributes("points")
    ).toBe("10.0,10.0 10.0,10.0 50.0,50.0 60.0,60.0");

    // Vẫn vẽ được nét mới
    await canvas.trigger("pointerdown", {
      clientX: 5,
      clientY: 5,
      pointerId: 3,
      isPrimary: true,
    });
    expect(view.findAll('[data-testid="draw-stroke"]')).toHaveLength(2);
  });

  it("free-draw: đổi toạ độ bằng getScreenCTM (offset + scale khác viewBox)", async () => {
    const view = mountLab(FREE_DRAW);
    const canvas = view.get('[data-testid="draw-canvas"]');
    Object.defineProperty(canvas.element, "getScreenCTM", {
      value: () => ({
        inverse: () => ({ a: 0.5, b: 0, c: 0, d: 0.5, e: -50, f: -25 }),
      }),
    });
    await canvas.trigger("pointerdown", {
      clientX: 300,
      clientY: 150,
      pointerId: 1,
      isPrimary: true,
    });
    expect(
      view.findAll('[data-testid="draw-stroke"]')[0]?.attributes("points")
    ).toBe("100.0,50.0 100.0,50.0");
  });

  it("đổi activity.key làm sạch bảng vẽ, dải giai điệu và tranh ghép", async () => {
    const draw = mountLab(FREE_DRAW);
    await draw.get('[data-testid="draw-canvas"]').trigger("pointerdown", {
      clientX: 10,
      clientY: 10,
      pointerId: 1,
      isPrimary: true,
    });
    expect(draw.findAll('[data-testid="draw-stroke"]')).toHaveLength(1);
    await draw.setProps({ activity: { ...FREE_DRAW, key: "other-draw" } });
    expect(draw.findAll('[data-testid="draw-stroke"]')).toHaveLength(0);
    draw.unmount();

    const music = mountLab(MUSIC);
    await music.get('[data-testid="pad-note-n-do"]').trigger("click");
    await music.setProps({ activity: { ...MUSIC, key: "other-music" } });
    expect(music.findAll('[data-testid="melody-note"]')).toHaveLength(0);
    music.unmount();

    const collage = mountLab(COLLAGE);
    await collage
      .get('[data-testid="collage-sticker-st-sun"]')
      .trigger("click");
    await collage.setProps({ activity: { ...COLLAGE, key: "other-collage" } });
    expect(collage.findAll('[data-testid="collage-placed"]')).toHaveLength(0);
  });

  it("aria-label màu dùng nhãn tiếng Việt, không lộ slug tiếng Anh", () => {
    const draw = mountLab(FREE_DRAW);
    expect(
      draw.get('[data-testid="draw-color-sky-blue"]').attributes("aria-label")
    ).toBe("Chọn màu xanh dương");
    draw.unmount();
    const collage = mountLab(COLLAGE);
    expect(
      collage.get('[data-testid="mix-color-warm-sun"]').attributes("aria-label")
    ).toBe("Chọn màu vàng nắng");
    expect(
      collage.get('[data-testid="mix-result"]').attributes("aria-label")
    ).toBe("Màu vừa pha: kem cát");
  });

  it("music-pad: Trống và Mõ phát âm khác nhau (tần số khác)", async () => {
    const view = mountLab({
      ...MUSIC,
      payload: {
        ...MUSIC.payload,
        rhythm_pads: [
          { pad_key: "pad-drum", label_vi: "Trống", cue: "drum-warm" },
          { pad_key: "pad-wood", label_vi: "Mõ", cue: "tap-wood" },
        ],
      },
    });
    await view.get('[data-testid="pad-rhythm-pad-drum"]').trigger("click");
    const drumBody = Math.min(...frequencies);
    frequencies.length = 0;
    await view.get('[data-testid="pad-rhythm-pad-wood"]').trigger("click");
    const woodBody = Math.min(...frequencies);
    expect(drumBody).toBeGreaterThanOrEqual(180);
    expect(drumBody).toBeLessThan(woodBody);
  });

  it("sau 'Bé xong rồi' tiêu điểm chuyển sang nút 'Tiếp tục'", async () => {
    wrapper = mount(CreativeLabActivityView, {
      props: { activity: FREE_DRAW },
      global: { stubs: COMMON_STUBS },
      attachTo: document.body,
    });
    await wrapper
      .get('[data-testid="creative-lab-complete-btn"]')
      .trigger("click");
    await wrapper.vm.$nextTick();
    expect(document.activeElement).toBe(
      wrapper.get('[data-testid="creative-lab-continue-btn"]').element
    );
  });
});
