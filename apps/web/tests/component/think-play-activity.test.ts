// @vitest-environment happy-dom
import type {
  ActivityFallback,
  HydratedLearningUnit,
  ThinkPlayActivity,
  ThinkPlayItem,
} from "@mindkid/curriculum";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ActivityPlayer from "~/components/curriculum/activity-player.vue";
import { resetCurriculumAudioContext } from "~/utils/curriculum-sound";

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

const DEFAULT_FALLBACK: ActivityFallback = {
  svg_shape: "star",
  palette_token: "warm-sun",
  symbol: "⭐",
  label: "Ngôi sao nhỏ",
  audio_cue: "chime-soft",
};

function buildThinkPlayUnit(activity: ThinkPlayActivity): HydratedLearningUnit {
  return {
    key: "unit-think-play-seam",
    title_vi: "Bài học tư duy cùng bé",
    summary_vi: "Khám phá tư duy nhẹ nhàng không áp lực.",
    theme_key: "toys-objects-materials",
    age_stage: activity.age_stage,
    primary_domain_key: activity.domain_key,
    domain_keys: [activity.domain_key],
    disposition_keys: activity.disposition_keys,
    access_tier: "free",
    estimated_minutes: 8,
    activity_keys: [activity.key],
    adult_guidance_vi: "Khuyến khích bé tự quan sát và thử lại thoải mái.",
    fallback: DEFAULT_FALLBACK,
    activities: [activity],
  };
}

function makeFallback(
  overrides: Partial<ActivityFallback> = {}
): ActivityFallback {
  return {
    ...DEFAULT_FALLBACK,
    ...overrides,
  };
}

let activeWrapper: VueWrapper | null = null;

describe("Seam 3 — ActivityPlayer chạy đủ 7 mẫu think-play", () => {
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

  it("Slice 1 — pick: nghe lời nhắc WebAudio, ảnh lỗi @error rơi về SVG 10 hình khối, chọn nhầm hiện gợi ý hổ phách nhẹ nhàng (0 danger/dark), chọn đủ mục tiêu hoàn thành unit", async () => {
    const items: ThinkPlayItem[] = [
      {
        item_key: "red-apple",
        label: "Quả táo ngọt",
        is_target: true,
        image_asset_key: "broken-apple.webp",
        fallback: makeFallback({
          svg_shape: "heart",
          palette_token: "coral-peach",
          symbol: "🍎",
          label: "Táo ngọt",
          audio_cue: "bell-happy",
        }),
      },
      {
        item_key: "wooden-spoon",
        label: "Chiếc thìa gỗ",
        is_target: false,
        fallback: makeFallback({
          svg_shape: "rounded-square",
          palette_token: "sand-cream",
          symbol: "🥄",
          label: "Thìa gỗ",
          audio_cue: "tap-wood",
        }),
      },
      {
        item_key: "ripe-banana",
        label: "Quả chuối chín",
        is_target: true,
        fallback: makeFallback({
          svg_shape: "sun",
          palette_token: "warm-sun",
          symbol: "🍌",
          label: "Chuối chín",
          audio_cue: "marimba-up",
        }),
      },
    ];

    const pickActivity: ThinkPlayActivity = {
      key: "pick-sweet-fruits",
      kind: "think-play",
      title_vi: "Chọn quả ngọt cho bữa phụ",
      summary_vi: "Bé chạm chọn các loại quả ăn được.",
      phase: "play-create",
      domain_key: "thinking-ef",
      strand_key: "categorization",
      age_stage: "toddler-2-3",
      disposition_keys: ["curiosity"],
      access_tier: "free",
      estimated_minutes: 4,
      cognitive_load: {
        object_count: 3,
        criteria_count: 1,
        step_count: 1,
        difficulty: 1,
      },
      fallback: DEFAULT_FALLBACK,
      payload: {
        template: "pick",
        prompt_vi: "Bé hãy chạm vào những quả ngọt dùng trong bữa phụ nhé!",
        items,
        success_feedback_vi: "Hoan hô! Bé đã chọn đủ các quả ngọt rồi!",
        gentle_hint_vi:
          "Đó là đồ dùng trên bàn ăn, bé thử tìm quả ngọt xem sao nhé!",
      },
    };

    activeWrapper = mount(ActivityPlayer, {
      props: {
        unit: buildThinkPlayUnit(pickActivity),
        isGuest: false,
      },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    // Nút nghe lời nhắc >= 64px kích hoạt WebAudio synth khi chưa có file tĩnh
    const promptListenBtn = activeWrapper.get(
      '[data-testid="think-play-listen-btn"]'
    );
    expect(promptListenBtn.classes()).toContain("min-h-16");
    expect(promptListenBtn.classes()).toContain("min-w-16");
    await promptListenBtn.trigger("click");
    expect(oscillatorSpies.length).toBeGreaterThan(0);

    // Ảnh tĩnh broken-apple.webp khi gặp @error phải rơi về SVG fallback sạch
    const appleImg = activeWrapper.find(
      '[data-testid="think-play-item-image"][data-item-key="red-apple"]'
    );
    expect(appleImg.exists()).toBe(true);
    await appleImg.trigger("error");
    await flushPromises();
    expect(
      activeWrapper
        .find(
          '[data-testid="think-play-item-image"][data-item-key="red-apple"]'
        )
        .exists()
    ).toBe(false);
    expect(
      activeWrapper
        .find(
          '[data-testid="think-play-svg-fallback"][data-item-key="red-apple"]'
        )
        .exists()
    ).toBe(true);

    // Mọi thẻ chạm >= 64px
    const distractorCard = activeWrapper.get(
      '[data-testid="pick-item-wooden-spoon"]'
    );
    expect(distractorCard.classes()).toContain("min-h-16");
    expect(distractorCard.classes()).toContain("min-w-16");

    // Chạm nhầm distractor -> hiện gợi ý hổ phách nhẹ nhàng, KHÔNG có danger-* hay dark:
    const oscBeforeRetry = oscillatorSpies.length;
    await distractorCard.trigger("click");
    await flushPromises();

    expect(oscillatorSpies.length).toBeGreaterThan(oscBeforeRetry);
    const feedbackBanner = activeWrapper.get(
      '[data-testid="think-play-feedback"]'
    );
    expect(feedbackBanner.text()).toContain(
      "Đó là đồ dùng trên bàn ăn, bé thử tìm quả ngọt xem sao nhé!"
    );
    expect(feedbackBanner.classes()).toContain("bg-retry-50");
    expect(activeWrapper.html()).not.toContain("danger-");
    expect(activeWrapper.html()).not.toContain("dark:");

    // Nút hoàn thành chưa xuất hiện khi chưa chọn đủ mục tiêu
    expect(
      activeWrapper.find('[data-testid="think-play-complete-btn"]').exists()
    ).toBe(false);

    // Chạm đủ 2 mục tiêu -> hiện lời khen + nút hoàn thành >= 64px
    await activeWrapper
      .get('[data-testid="pick-item-red-apple"]')
      .trigger("click");
    await activeWrapper
      .get('[data-testid="pick-item-ripe-banana"]')
      .trigger("click");
    await flushPromises();

    expect(
      activeWrapper.get('[data-testid="think-play-feedback"]').text()
    ).toContain("Hoan hô! Bé đã chọn đủ các quả ngọt rồi!");

    const completeBtn = activeWrapper.get(
      '[data-testid="think-play-complete-btn"]'
    );
    expect(completeBtn.classes()).toContain("min-h-16");
    expect(completeBtn.classes()).toContain("min-w-16");
    await completeBtn.trigger("click");
    await flushPromises();

    expect(activeWrapper.emitted("activity-complete")).toEqual([
      ["pick-sweet-fruits"],
    ]);
    expect(activeWrapper.emitted("unit-complete")).toEqual([
      ["unit-think-play-seam"],
    ]);
    expect(
      activeWrapper.find('[data-testid="activity-player-complete"]').exists()
    ).toBe(true);
  });

  it("Slice 2 — pair-match: ghép sai cặp hiện gợi ý hổ phách và mở chọn lại, ghép đúng khoá cặp kèm âm thanh và hoàn thành khi ghép hết", async () => {
    const pairActivity: ThinkPlayActivity = {
      key: "pair-match-animal-homes",
      kind: "think-play",
      title_vi: "Tìm ngôi nhà cho bạn nhỏ",
      summary_vi: "Bé nối mỗi bạn thú với ngôi nhà quen thuộc.",
      phase: "play-create",
      domain_key: "science-steam",
      strand_key: "living-world",
      age_stage: "mam-3-4",
      disposition_keys: ["curiosity"],
      access_tier: "free",
      estimated_minutes: 5,
      cognitive_load: {
        object_count: 4,
        criteria_count: 1,
        step_count: 2,
        difficulty: 2,
      },
      fallback: DEFAULT_FALLBACK,
      payload: {
        template: "pair-match",
        prompt_vi: "Bé chạm chọn bạn thú rồi chạm ngôi nhà tương ứng nhé!",
        items: [
          {
            item_key: "little-bird",
            label: "Chim non",
            match_key: "tree-nest",
            fallback: makeFallback({
              svg_shape: "cloud",
              palette_token: "sky-blue",
              symbol: "🐦",
              label: "Chim non",
              audio_cue: "chime-soft",
            }),
          },
          {
            item_key: "honey-bee",
            label: "Ong chăm chỉ",
            match_key: "flower-hive",
            fallback: makeFallback({
              svg_shape: "sun",
              palette_token: "warm-sun",
              symbol: "🐝",
              label: "Ong vàng",
              audio_cue: "bell-happy",
            }),
          },
          {
            item_key: "tree-nest",
            label: "Tổ ấm trên cây",
            match_key: "little-bird",
            fallback: makeFallback({
              svg_shape: "leaf",
              palette_token: "meadow-green",
              symbol: "🪺",
              label: "Tổ cây",
              audio_cue: "chime-soft",
            }),
          },
          {
            item_key: "flower-hive",
            label: "Tổ ong mật",
            match_key: "honey-bee",
            fallback: makeFallback({
              svg_shape: "house",
              palette_token: "coral-peach",
              symbol: "🍯",
              label: "Tổ ong",
              audio_cue: "bell-happy",
            }),
          },
        ],
        success_feedback_vi: "Giỏi lắm! Các bạn nhỏ đều đã về đúng ngôi nhà!",
        gentle_hint_vi:
          "Chưa đúng ngôi nhà rồi, bé quan sát lại và ghép cặp khác nhé!",
      },
    };

    activeWrapper = mount(ActivityPlayer, {
      props: {
        unit: buildThinkPlayUnit(pairActivity),
        isGuest: false,
      },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    const birdCard = activeWrapper.get('[data-testid="pair-item-little-bird"]');
    const hiveCard = activeWrapper.get('[data-testid="pair-item-flower-hive"]');
    expect(birdCard.classes()).toContain("min-h-16");
    expect(birdCard.classes()).toContain("min-w-16");

    // Ghép nhầm chim non với tổ ong -> hiện gợi ý hổ phách + reset lựa chọn
    await birdCard.trigger("click");
    expect(birdCard.attributes("aria-pressed")).toBe("true");
    await hiveCard.trigger("click");
    await flushPromises();

    expect(birdCard.attributes("aria-pressed")).toBe("false");
    const retryBanner = activeWrapper.get(
      '[data-testid="think-play-feedback"]'
    );
    expect(retryBanner.classes()).toContain("bg-retry-50");
    expect(retryBanner.text()).toContain(
      "Chưa đúng ngôi nhà rồi, bé quan sát lại và ghép cặp khác nhé!"
    );

    // Ghép đúng cả 2 cặp -> khoá cặp + hoàn thành
    await activeWrapper
      .get('[data-testid="pair-item-little-bird"]')
      .trigger("click");
    await activeWrapper
      .get('[data-testid="pair-item-tree-nest"]')
      .trigger("click");
    await flushPromises();

    expect(
      activeWrapper.find('[data-testid="think-play-complete-btn"]').exists()
    ).toBe(false);

    await activeWrapper
      .get('[data-testid="pair-item-honey-bee"]')
      .trigger("click");
    await activeWrapper
      .get('[data-testid="pair-item-flower-hive"]')
      .trigger("click");
    await flushPromises();

    expect(
      activeWrapper.get('[data-testid="think-play-feedback"]').text()
    ).toContain("Giỏi lắm! Các bạn nhỏ đều đã về đúng ngôi nhà!");

    await activeWrapper
      .get('[data-testid="think-play-complete-btn"]')
      .trigger("click");
    await flushPromises();

    expect(activeWrapper.emitted("activity-complete")).toEqual([
      ["pair-match-animal-homes"],
    ]);
  });

  it("Slice 3 — sort-groups: hỗ trợ cả chạm-chạm lẫn kéo-thả vào giỏ phân loại, sai giỏ báo hổ phách nhẹ nhàng, phân loại hết hoàn thành", async () => {
    const sortActivity: ThinkPlayActivity = {
      key: "sort-garden-harvest",
      kind: "think-play",
      title_vi: "Phân loại giỏ thu hoạch",
      summary_vi: "Bé chia quả ngọt và rau xanh vào hai giỏ.",
      phase: "play-create",
      domain_key: "mathematics",
      strand_key: "classification",
      age_stage: "choi-4-5",
      disposition_keys: ["persistence"],
      access_tier: "free",
      estimated_minutes: 6,
      cognitive_load: {
        object_count: 4,
        criteria_count: 2,
        step_count: 2,
        difficulty: 2,
      },
      fallback: DEFAULT_FALLBACK,
      payload: {
        template: "sort-groups",
        prompt_vi:
          "Bé hãy đặt quả ngọt và rau xanh vào đúng giỏ thu hoạch nhé!",
        items: [
          {
            item_key: "sweet-mango",
            label: "Quả xoài chín",
            group: "Quả ngọt",
            fallback: makeFallback({
              svg_shape: "circle",
              palette_token: "warm-sun",
              symbol: "🥭",
              label: "Xoài chín",
              audio_cue: "bell-happy",
            }),
          },
          {
            item_key: "green-spinach",
            label: "Bó rau cải",
            group: "Rau xanh",
            fallback: makeFallback({
              svg_shape: "leaf",
              palette_token: "meadow-green",
              symbol: "🥬",
              label: "Rau cải",
              audio_cue: "chime-soft",
            }),
          },
          {
            item_key: "pink-guava",
            label: "Quả ổi hồng",
            group: "Quả ngọt",
            fallback: makeFallback({
              svg_shape: "heart",
              palette_token: "berry-rose",
              symbol: "🍐",
              label: "Ổi hồng",
              audio_cue: "marimba-up",
            }),
          },
          {
            item_key: "fresh-broccoli",
            label: "Bông cải xanh",
            group: "Rau xanh",
            fallback: makeFallback({
              svg_shape: "cloud",
              palette_token: "meadow-green",
              symbol: "🥦",
              label: "Bông cải",
              audio_cue: "chime-soft",
            }),
          },
        ],
        success_feedback_vi:
          "Tuyệt vời! Hai giỏ quả ngọt và rau xanh đã gọn gàng rồi!",
        gentle_hint_vi:
          "Giỏ này dành cho nhóm khác rồi, bé thử đặt sang giỏ bên cạnh nhé!",
      },
    };

    activeWrapper = mount(ActivityPlayer, {
      props: {
        unit: buildThinkPlayUnit(sortActivity),
        isGuest: false,
      },
      global: { stubs: COMMON_STUBS },
    });
    await flushPromises();

    const fruitBasket = activeWrapper.get('[data-group="Quả ngọt"]');
    const veggieBasket = activeWrapper.get('[data-group="Rau xanh"]');
    const mangoCard = activeWrapper.get(
      '[data-testid="sort-item-sweet-mango"]'
    );
    expect(fruitBasket.classes()).toContain("min-h-16");
    expect(fruitBasket.classes()).toContain("min-w-16");
    expect(mangoCard.classes()).toContain("min-h-16");
    expect(mangoCard.classes()).toContain("min-w-16");

    // 1) Chạm chọn xoài rồi chạm nhầm giỏ Rau xanh -> hổ phách retry, xoài vẫn còn ở khay
    await mangoCard.trigger("click");
    await veggieBasket.trigger("click");
    await flushPromises();

    expect(
      activeWrapper.get('[data-testid="think-play-feedback"]').classes()
    ).toContain("bg-retry-50");
    expect(
      activeWrapper.get('[data-testid="think-play-feedback"]').text()
    ).toContain(
      "Giỏ này dành cho nhóm khác rồi, bé thử đặt sang giỏ bên cạnh nhé!"
    );
    expect(
      activeWrapper.find('[data-testid="sort-item-sweet-mango"]').exists()
    ).toBe(true);

    // 2) Chạm chọn xoài rồi chạm đúng giỏ Quả ngọt -> xoài vào giỏ
    await activeWrapper
      .get('[data-testid="sort-item-sweet-mango"]')
      .trigger("click");
    await fruitBasket.trigger("click");
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="sort-item-sweet-mango"]').exists()
    ).toBe(false);
    expect(fruitBasket.text()).toContain("Quả xoài chín");

    // 3) Kéo thả (dragstart -> drop) rau cải vào nhầm giỏ Quả ngọt -> retry, rồi thả đúng vào giỏ Rau xanh
    await activeWrapper
      .get('[data-testid="sort-item-green-spinach"]')
      .trigger("dragstart");
    await fruitBasket.trigger("drop");
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="sort-item-green-spinach"]').exists()
    ).toBe(true);

    await activeWrapper
      .get('[data-testid="sort-item-green-spinach"]')
      .trigger("dragstart");
    await veggieBasket.trigger("drop");
    await flushPromises();
    expect(
      activeWrapper.find('[data-testid="sort-item-green-spinach"]').exists()
    ).toBe(false);
    expect(veggieBasket.text()).toContain("Bó rau cải");

    // 4) Phân loại nốt 2 vật còn lại -> hoàn thành
    await activeWrapper
      .get('[data-testid="sort-item-pink-guava"]')
      .trigger("click");
    await fruitBasket.trigger("click");

    await activeWrapper
      .get('[data-testid="sort-item-fresh-broccoli"]')
      .trigger("dragstart");
    await veggieBasket.trigger("drop");
    await flushPromises();

    expect(
      activeWrapper.get('[data-testid="think-play-feedback"]').text()
    ).toContain("Tuyệt vời! Hai giỏ quả ngọt và rau xanh đã gọn gàng rồi!");

    await activeWrapper
      .get('[data-testid="think-play-complete-btn"]')
      .trigger("click");
    await flushPromises();

    expect(activeWrapper.emitted("activity-complete")).toEqual([
      ["sort-garden-harvest"],
    ]);
  });
});
