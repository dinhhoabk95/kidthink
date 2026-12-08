// @vitest-environment happy-dom
import type {
  ActivityFallback,
  HydratedLearningUnit,
  ThinkPlayActivity,
  ThinkPlayItem,
  ThinkPlayPayload,
} from "@mindkid/curriculum";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ActivityPlayer from "~/components/curriculum/activity-player.vue";
import ThinkPlayPickBoard from "~/components/curriculum/think-play/think-play-pick-board.vue";
import { resetCurriculumAudioContext } from "~/utils/curriculum-sound";

const PENALTY_WORDS = /đếm ngược|hết giờ|trừ điểm|thua|sai rồi/i;

const STUBS = {
  UIcon: { props: ["name"], template: '<i :data-icon="name" />' },
  NuxtLink: { props: ["to"], template: '<a :href="to"><slot /></a>' },
};

const BASE_FALLBACK: ActivityFallback = {
  svg_shape: "star",
  palette_token: "warm-sun",
  symbol: "⭐",
  label: "Ngôi sao",
  audio_cue: "chime-soft",
};

function fb(
  svg_shape: ActivityFallback["svg_shape"],
  symbol: string
): ActivityFallback {
  return { ...BASE_FALLBACK, svg_shape, symbol, label: symbol };
}

function item(
  item_key: string,
  label: string,
  svg_shape: ActivityFallback["svg_shape"],
  extra: Partial<ThinkPlayItem> = {}
): ThinkPlayItem {
  return { item_key, label, fallback: fb(svg_shape, "🔸"), ...extra };
}

function makeActivity(
  key: string,
  payload: Omit<ThinkPlayPayload, "success_feedback_vi" | "gentle_hint_vi">
): ThinkPlayActivity {
  return {
    key,
    kind: "think-play",
    title_vi: "Trò chơi tư duy",
    summary_vi: "Bé chơi nhẹ nhàng.",
    phase: "play-create",
    domain_key: "thinking-ef",
    strand_key: "working-memory",
    age_stage: "choi-4-5",
    disposition_keys: ["persistence"],
    access_tier: "free",
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: BASE_FALLBACK,
    payload: {
      ...payload,
      success_feedback_vi: "Giỏi quá, bé làm được rồi!",
      gentle_hint_vi: "Chưa đúng, bé thử lại nhé!",
    },
  };
}

function mountPlayer(activity: ThinkPlayActivity): VueWrapper {
  const unit: HydratedLearningUnit = {
    key: "unit-boards",
    title_vi: "Bài tư duy",
    summary_vi: "Tóm tắt",
    theme_key: "toys-objects-materials",
    age_stage: activity.age_stage,
    primary_domain_key: activity.domain_key,
    domain_keys: [activity.domain_key],
    disposition_keys: activity.disposition_keys,
    access_tier: "free",
    estimated_minutes: 5,
    activity_keys: [activity.key],
    adult_guidance_vi: "Đồng hành cùng bé.",
    fallback: BASE_FALLBACK,
    activities: [activity],
  };
  return mount(ActivityPlayer, {
    props: { unit, isGuest: false },
    global: { stubs: STUBS },
  });
}

function mountUnit(activities: readonly ThinkPlayActivity[]): VueWrapper {
  const first = activities[0];
  if (!first) {
    throw new Error("cần ít nhất một hoạt động");
  }
  const unit: HydratedLearningUnit = {
    key: "unit-multi",
    title_vi: "Bài tư duy nhiều hoạt động",
    summary_vi: "Tóm tắt",
    theme_key: "toys-objects-materials",
    age_stage: first.age_stage,
    primary_domain_key: first.domain_key,
    domain_keys: [first.domain_key],
    disposition_keys: first.disposition_keys,
    access_tier: "free",
    estimated_minutes: 8,
    activity_keys: activities.map((activity) => activity.key),
    adult_guidance_vi: "Đồng hành cùng bé.",
    fallback: BASE_FALLBACK,
    activities: [...activities],
  };
  return mount(ActivityPlayer, {
    props: { unit, isGuest: false },
    global: { stubs: STUBS },
  });
}

const FOUR_SHAPES: readonly ActivityFallback["svg_shape"][] = [
  "circle",
  "star",
  "leaf",
  "sun",
];

function four(
  extraFor: (index: number, key: string) => Partial<ThinkPlayItem>
): ThinkPlayItem[] {
  return ["a", "b", "c", "d"].map((key, index) =>
    item(
      key,
      key.toUpperCase(),
      FOUR_SHAPES[index] ?? "circle",
      extraFor(index, key)
    )
  );
}

const TEMPLATE_PAYLOADS: Record<
  ThinkPlayPayload["template"],
  Omit<ThinkPlayPayload, "success_feedback_vi" | "gentle_hint_vi">
> = {
  pick: {
    template: "pick",
    prompt_vi: "Chọn nhé!",
    items: four((index) => ({ is_target: index === 0 })),
  },
  "pair-match": {
    template: "pair-match",
    prompt_vi: "Ghép đôi nhé!",
    items: four((index, key) => ({
      match_key: ["b", "a", "d", "c"][index] ?? key,
    })),
  },
  "sort-groups": {
    template: "sort-groups",
    prompt_vi: "Phân loại nhé!",
    items: four((index) => ({ group: index < 2 ? "Nhóm một" : "Nhóm hai" })),
  },
  "sequence-pattern": {
    template: "sequence-pattern",
    prompt_vi: "Xếp nhé!",
    items: four((index) => ({ order_index: index })),
  },
  "memory-cards": {
    template: "memory-cards",
    prompt_vi: "Tìm cặp nhé!",
    items: four((index, key) => ({
      match_key: ["b", "a", "d", "c"][index] ?? key,
    })),
  },
  "shape-puzzle": {
    template: "shape-puzzle",
    prompt_vi: "Ghép hình nhé!",
    items: four(() => ({})),
  },
  "grid-command": {
    template: "grid-command",
    prompt_vi: "Lập trình nhé!",
    items: four(() => ({})),
    grid: {
      rows: 3,
      cols: 3,
      start: { row: 2, col: 0 },
      goal: { row: 0, col: 2 },
      obstacles: [{ row: 1, col: 1 }],
      max_commands: 6,
    },
  },
};

const ALL_TEMPLATES = Object.keys(
  TEMPLATE_PAYLOADS
) as ThinkPlayPayload["template"][];

function idsOf(w: VueWrapper, prefix: string): string[] {
  return w
    .findAll(`[data-testid^="${prefix}"]`)
    .map((el) => (el.attributes("data-testid") ?? "").slice(prefix.length));
}

async function finish(wrapper: VueWrapper, activityKey: string): Promise<void> {
  await flushPromises();
  await wrapper.get('[data-testid="think-play-complete-btn"]').trigger("click");
  await flushPromises();
  expect(wrapper.emitted("activity-complete")).toEqual([[activityKey]]);
  expect(wrapper.emitted("unit-complete")).toEqual([["unit-boards"]]);
}

const ZERO_PROGRESS = /\b0 \//;

let wrapper: VueWrapper | null = null;

describe("Seam 3 — think-play: 4 mẫu còn lại chạy tới hoàn thành", () => {
  beforeEach(() => {
    resetCurriculumAudioContext();
  });
  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("sequence-pattern: chạm sai thứ tự chỉ gợi ý nhẹ, chạm đúng thứ tự hoàn thành", async () => {
    wrapper = mountPlayer(
      makeActivity("seq-1", {
        template: "sequence-pattern",
        prompt_vi: "Xếp theo thứ tự nhé!",
        items: [
          item("seed", "Hạt", "circle", { order_index: 0 }),
          item("sprout", "Mầm", "leaf", { order_index: 1 }),
          item("flower", "Hoa", "sun", { order_index: 2 }),
        ],
      })
    );
    await flushPromises();

    const flower = wrapper.get('[data-testid="sequence-item-flower"]');
    expect(flower.classes()).toContain("min-h-16");
    await flower.trigger("click");
    expect(wrapper.get('[data-testid="think-play-feedback"]').text()).toContain(
      "Chưa đúng, bé thử lại nhé!"
    );
    expect(wrapper.get('[data-testid="sequence-progress"]').text()).toContain(
      "0 / 3"
    );
    // Không phạt: thẻ sai vẫn còn, chưa có nút hoàn thành
    expect(wrapper.find('[data-testid="sequence-item-flower"]').exists()).toBe(
      true
    );
    expect(
      wrapper.find('[data-testid="think-play-complete-btn"]').exists()
    ).toBe(false);

    for (const key of ["seed", "sprout", "flower"]) {
      await wrapper
        .get(`[data-testid="sequence-item-${key}"]`)
        .trigger("click");
    }
    expect(wrapper.get('[data-testid="think-play-feedback"]').text()).toContain(
      "Giỏi quá"
    );
    await finish(wrapper, "seq-1");
  });

  it("memory-cards: item không có match_key được nhân đôi, lật sai giữ nguyên tới lần chạm kế (không hẹn giờ), tìm đủ cặp hoàn thành", async () => {
    vi.useFakeTimers();
    wrapper = mountPlayer(
      makeActivity("mem-1", {
        template: "memory-cards",
        prompt_vi: "Tìm cặp giống nhau!",
        items: [item("cat", "Mèo", "heart"), item("dog", "Chó", "cloud")],
      })
    );
    await flushPromises();

    // 2 item -> 4 thẻ
    expect(wrapper.findAll('[data-testid^="memory-card-"]')).toHaveLength(4);
    await wrapper.get('[data-testid="memory-card-cat-a"]').trigger("click");
    await wrapper.get('[data-testid="memory-card-dog-a"]').trigger("click");
    expect(wrapper.get('[data-testid="think-play-feedback"]').text()).toContain(
      "Chưa đúng, bé thử lại nhé!"
    );
    // Chạy tiến thời gian: thẻ sai KHÔNG tự úp lại (không timer)
    vi.advanceTimersByTime(60_000);
    await flushPromises();
    expect(
      wrapper.get('[data-testid="memory-card-dog-a"]').attributes("data-face")
    ).toBe("up");

    // Chạm tiếp: 2 thẻ sai úp lại, thẻ mới lật
    await wrapper.get('[data-testid="memory-card-cat-b"]').trigger("click");
    expect(
      wrapper.get('[data-testid="memory-card-dog-a"]').attributes("data-face")
    ).toBe("down");
    await wrapper.get('[data-testid="memory-card-cat-a"]').trigger("click");
    expect(wrapper.get('[data-testid="memory-progress"]').text()).toContain(
      "1 / 2"
    );

    await wrapper.get('[data-testid="memory-card-dog-a"]').trigger("click");
    await wrapper.get('[data-testid="memory-card-dog-b"]').trigger("click");
    await finish(wrapper, "mem-1");
  });

  it("memory-cards: item có match_key đối xứng ghép theo cặp", async () => {
    wrapper = mountPlayer(
      makeActivity("mem-2", {
        template: "memory-cards",
        prompt_vi: "Tìm cặp!",
        items: [
          item("sun", "Mặt trời", "sun", { match_key: "day" }),
          item("day", "Ban ngày", "cloud", { match_key: "sun" }),
        ],
      })
    );
    await flushPromises();
    await wrapper.get('[data-testid="memory-card-sun"]').trigger("click");
    await wrapper.get('[data-testid="memory-card-day"]').trigger("click");
    await finish(wrapper, "mem-2");
  });

  it("shape-puzzle: bóng SVG, đặt nhầm chỗ chỉ gợi ý nhẹ, đặt đúng hết mảnh hoàn thành", async () => {
    wrapper = mountPlayer(
      makeActivity("puz-1", {
        template: "shape-puzzle",
        prompt_vi: "Ghép mảnh vào chỗ bóng!",
        items: [
          item("p-circle", "Tròn", "circle"),
          item("p-star", "Sao", "star"),
        ],
      })
    );
    await flushPromises();

    const slot = wrapper.get('[data-testid="puzzle-slot-p-star"]');
    expect(slot.classes()).toContain("min-h-16");
    // Chạm chỗ bóng khi chưa chọn mảnh: không làm gì
    await slot.trigger("click");
    expect(wrapper.find('[data-testid="think-play-feedback"]').exists()).toBe(
      false
    );

    await wrapper.get('[data-testid="puzzle-piece-p-circle"]').trigger("click");
    await slot.trigger("click");
    expect(wrapper.get('[data-testid="think-play-feedback"]').text()).toContain(
      "Chưa đúng, bé thử lại nhé!"
    );
    expect(wrapper.get('[data-testid="puzzle-progress"]').text()).toContain(
      "0 / 2"
    );

    for (const key of ["p-circle", "p-star"]) {
      await wrapper.get(`[data-testid="puzzle-piece-${key}"]`).trigger("click");
      await wrapper.get(`[data-testid="puzzle-slot-${key}"]`).trigger("click");
    }
    await finish(wrapper, "puz-1");
  });

  it("grid-command: chương trình chạy sai không phạt và cho sửa, chạy tới đích hoàn thành", async () => {
    wrapper = mountPlayer(
      makeActivity("grid-1", {
        template: "grid-command",
        prompt_vi: "Đưa bạn robot tới đích!",
        items: [item("robot", "Robot", "circle"), item("flag", "Cờ", "star")],
        grid: {
          rows: 3,
          cols: 3,
          start: { row: 2, col: 0 },
          goal: { row: 0, col: 2 },
          obstacles: [{ row: 1, col: 1 }],
          max_commands: 4,
        },
      })
    );
    await flushPromises();

    const runBtn = wrapper.get('[data-testid="grid-run-btn"]');
    expect(runBtn.classes()).toContain("min-h-16");
    expect(runBtn.attributes("disabled")).toBeDefined();
    expect(wrapper.get('[data-testid="grid-cmd-up"]').classes()).toContain(
      "min-w-16"
    );

    // Chạy sai: lên 1 bước rồi dừng -> gợi ý nhẹ, robot ở (1,0)
    await wrapper.get('[data-testid="grid-cmd-up"]').trigger("click");
    await runBtn.trigger("click");
    expect(wrapper.get('[data-testid="think-play-feedback"]').text()).toContain(
      "Chưa đúng, bé thử lại nhé!"
    );
    const hero = wrapper.get('[data-testid="grid-hero"]');
    expect(hero.attributes("data-row")).toBe("1");
    expect(hero.attributes("data-col")).toBe("0");

    // Thêm lên, phải, phải -> tới (0,2) tránh chướng ngại
    await wrapper.get('[data-testid="grid-cmd-up"]').trigger("click");
    await wrapper.get('[data-testid="grid-cmd-right"]').trigger("click");
    await wrapper.get('[data-testid="grid-cmd-right"]').trigger("click");
    // Đủ max_commands -> khoá thêm lệnh
    expect(
      wrapper.get('[data-testid="grid-cmd-left"]').attributes("disabled")
    ).toBeDefined();
    await wrapper.get('[data-testid="grid-run-btn"]').trigger("click");
    await finish(wrapper, "grid-1");
  });
});

describe("Seam 3 — fallback và không áp lực", () => {
  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
  });

  it.each(ALL_TEMPLATES)(
    "không có image_asset_key/audio_key: mẫu %s render SVG fallback, không có ảnh",
    async (template) => {
      wrapper = mountPlayer(
        makeActivity(`fb-${template}`, TEMPLATE_PAYLOADS[template])
      );
      await flushPromises();
      if (template === "memory-cards") {
        await wrapper.get('[data-testid="memory-card-a"]').trigger("click");
      }
      expect(
        wrapper.find('[data-testid="think-play-item-image"]').exists()
      ).toBe(false);
      const hasSvg =
        wrapper.find('[data-testid="think-play-svg-fallback"]').exists() ||
        wrapper.find('[data-testid="grid-board-svg"]').exists();
      expect(hasSvg).toBe(true);
    }
  );

  it("không có đồng hồ đếm ngược, không từ ngữ phạt/điểm trừ trong giao diện", async () => {
    const intervalSpy = vi.spyOn(globalThis, "setInterval");
    wrapper = mountPlayer(
      makeActivity("np-1", {
        template: "sequence-pattern",
        prompt_vi: "Xếp nhé!",
        items: [
          item("x", "X", "circle", { order_index: 0 }),
          item("y", "Y", "star", { order_index: 1 }),
        ],
      })
    );
    await flushPromises();
    await wrapper.get('[data-testid="sequence-item-y"]').trigger("click");
    const html = wrapper.html();
    expect(wrapper.text()).not.toMatch(PENALTY_WORDS);
    expect(html).not.toContain("danger-");
    expect(html).not.toContain("dark:");
    expect(intervalSpy).not.toHaveBeenCalled();
  });
});

describe("Bố cục khởi đầu không lộ đáp án", () => {
  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
  });

  it("sequence-pattern: khay không theo thứ tự đúng hay đảo ngược của nó", async () => {
    wrapper = mountPlayer(
      makeActivity("lay-seq", TEMPLATE_PAYLOADS["sequence-pattern"])
    );
    await flushPromises();
    const tray = idsOf(wrapper, "sequence-item-");
    expect([...tray].sort()).toEqual(["a", "b", "c", "d"]);
    expect(tray).not.toEqual(["a", "b", "c", "d"]);
    expect(tray).not.toEqual(["d", "c", "b", "a"]);
  });

  it("memory-cards: các cặp không đứng kề nhau cũng không đối xứng gương", async () => {
    wrapper = mountPlayer(
      makeActivity("lay-mem", TEMPLATE_PAYLOADS["memory-cards"])
    );
    await flushPromises();
    const order = idsOf(wrapper, "memory-card-");
    const partner: Record<string, string> = { a: "b", b: "a", c: "d", d: "c" };
    const n = order.length;
    const adjacent = order.every(
      (id, i) => partner[id] === order[i % 2 === 0 ? i + 1 : i - 1]
    );
    const mirrored = order.every((id, i) => partner[id] === order[n - 1 - i]);
    expect(adjacent).toBe(false);
    expect(mirrored).toBe(false);
  });

  it("memory-cards nhân đôi: hai thẻ cùng item không đứng kề toàn bộ hay đối xứng gương", async () => {
    wrapper = mountPlayer(
      makeActivity("lay-mem-dup", {
        template: "memory-cards",
        prompt_vi: "Tìm cặp nhé!",
        items: four(() => ({})),
      })
    );
    await flushPromises();
    const order = idsOf(wrapper, "memory-card-").map((id) => id.slice(0, 1));
    const n = order.length;
    expect(n).toBe(8);
    expect(
      order.every((id, i) => id === order[i % 2 === 0 ? i + 1 : i - 1])
    ).toBe(false);
    expect(order.every((id, i) => id === order[n - 1 - i])).toBe(false);
  });

  it("pair-match: thứ tự hiển thị khác thứ tự soạn và không có hàng nào là cặp đúng", async () => {
    wrapper = mountPlayer(
      makeActivity("lay-pair", TEMPLATE_PAYLOADS["pair-match"])
    );
    await flushPromises();
    const order = idsOf(wrapper, "pair-item-");
    const partner: Record<string, string> = { a: "b", b: "a", c: "d", d: "c" };
    expect(order).not.toEqual(["a", "b", "c", "d"]);
    const rowPairs = [0, 2].filter(
      (i) => partner[order[i] ?? ""] === order[i + 1]
    );
    expect(rowPairs).toHaveLength(0);
  });

  it("shape-puzzle: khay mảnh khác thứ tự chỗ bóng và không đảo ngược", async () => {
    wrapper = mountPlayer(
      makeActivity("lay-puz", TEMPLATE_PAYLOADS["shape-puzzle"])
    );
    await flushPromises();
    const tray = idsOf(wrapper, "puzzle-piece-");
    expect(tray).not.toEqual(["a", "b", "c", "d"]);
    expect(tray).not.toEqual(["d", "c", "b", "a"]);
  });

  it("bố cục tất định: cùng activity key cho cùng thứ tự", async () => {
    wrapper = mountPlayer(
      makeActivity("lay-same", TEMPLATE_PAYLOADS["sequence-pattern"])
    );
    await flushPromises();
    const first = idsOf(wrapper, "sequence-item-");
    wrapper.unmount();
    wrapper = mountPlayer(
      makeActivity("lay-same", TEMPLATE_PAYLOADS["sequence-pattern"])
    );
    await flushPromises();
    expect(idsOf(wrapper, "sequence-item-")).toEqual(first);
  });
});

describe("pick: khoá sau khi hoàn thành", () => {
  it("chạm lại sau khi đã giải xong không phát lại step-correct/solved; reset khi đổi activityKey", async () => {
    const items = four((index) => ({ is_target: index < 2 }));
    const board = mount(ThinkPlayPickBoard, {
      props: { activityKey: "pick-lock-1", items },
      global: { stubs: STUBS },
    });
    await board.get('[data-testid="pick-item-a"]').trigger("click");
    await board.get('[data-testid="pick-item-b"]').trigger("click");
    expect(board.emitted("solved")).toHaveLength(1);
    expect(board.emitted("step-correct")).toHaveLength(2);

    await board.get('[data-testid="pick-item-a"]').trigger("click");
    await board.get('[data-testid="pick-item-c"]').trigger("click");
    expect(board.emitted("solved")).toHaveLength(1);
    expect(board.emitted("step-correct")).toHaveLength(2);
    expect(board.emitted("gentle-retry")).toBeUndefined();

    await board.setProps({ activityKey: "pick-lock-2" });
    await board.get('[data-testid="pick-item-a"]').trigger("click");
    expect(board.emitted("step-correct")).toHaveLength(3);
    board.unmount();
  });
});

describe("Hai hoạt động liên tiếp cùng mẫu: trạng thái bảng được reset", () => {
  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
  });

  it.each(ALL_TEMPLATES)(
    "mẫu %s: hoạt động thứ hai bắt đầu sạch",
    async (template) => {
      const payload = TEMPLATE_PAYLOADS[template];
      wrapper = mountUnit([
        makeActivity("multi-1", payload),
        makeActivity("multi-2", payload),
      ]);
      await flushPromises();
      await solve(wrapper, template);
      expect(
        wrapper.find('[data-testid="think-play-complete-btn"]').exists()
      ).toBe(true);
      await wrapper
        .get('[data-testid="think-play-complete-btn"]')
        .trigger("click");
      await flushPromises();

      expect(wrapper.emitted("activity-complete")).toEqual([["multi-1"]]);
      expect(
        wrapper.find('[data-testid="think-play-complete-btn"]').exists()
      ).toBe(false);
      expect(wrapper.find('[data-testid="think-play-feedback"]').exists()).toBe(
        false
      );
      expect(
        wrapper.find('[data-testid="activity-player-complete"]').exists()
      ).toBe(false);
      const progress = wrapper.find(
        '[data-testid$="-progress"]:not([data-testid="player-step-indicator"])'
      );
      if (progress.exists()) {
        expect(progress.text()).toMatch(ZERO_PROGRESS);
      }
      if (template === "grid-command") {
        expect(
          wrapper.get('[data-testid="grid-hero"]').attributes("data-row")
        ).toBe("2");
      }
    }
  );
});

async function solve(
  w: VueWrapper,
  template: ThinkPlayPayload["template"]
): Promise<void> {
  const click = async (id: string): Promise<void> => {
    await w.get(`[data-testid="${id}"]`).trigger("click");
  };
  switch (template) {
    case "pick":
      await click("pick-item-a");
      break;
    case "pair-match":
      for (const id of ["a", "b", "c", "d"]) {
        await click(`pair-item-${id}`);
      }
      break;
    case "sort-groups":
      for (const [id, group] of [
        ["a", 0],
        ["b", 0],
        ["c", 1],
        ["d", 1],
      ] as const) {
        await click(`sort-item-${id}`);
        await w
          .findAll('[data-testid^="sort-basket-"]')
          [group]?.trigger("click");
      }
      break;
    case "sequence-pattern":
      for (const id of ["a", "b", "c", "d"]) {
        await click(`sequence-item-${id}`);
      }
      break;
    case "memory-cards":
      for (const id of ["a", "b", "c", "d"]) {
        await click(`memory-card-${id}`);
      }
      break;
    case "shape-puzzle":
      for (const id of ["a", "b", "c", "d"]) {
        await click(`puzzle-piece-${id}`);
        await click(`puzzle-slot-${id}`);
      }
      break;
    case "grid-command":
      for (const id of ["up", "up", "right", "right"]) {
        await click(`grid-cmd-${id}`);
      }
      await click("grid-run-btn");
      break;
    default:
      break;
  }
  await flushPromises();
}
