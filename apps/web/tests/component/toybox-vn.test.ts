// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import path from "node:path";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";
import BalanceScaleToy from "~/components/kid/toybox/balance-scale-toy.vue";
import MirrorBlocksToy from "~/components/kid/toybox/mirror-blocks-toy.vue";
import NumberRodsToy from "~/components/kid/toybox/number-rods-toy.vue";
import ToyboxParentGuideCard from "~/components/kid/toybox/toybox-parent-guide-card.vue";

const apiMock = vi.fn();
const pushMock = vi.fn();
const replaceMock = vi.fn();
const pageMetaMock = vi.fn();
const playSfxMock = vi.fn();
const playMarimbaMock = vi.fn();
const speakViMock = vi.fn();

const routeState = reactive<{ params: Record<string, string> }>({
  params: { tool: "mirror-blocks" },
});

vi.mock("~/composables/use-api", () => ({
  useApi: () => apiMock,
}));

vi.mock("~/composables/play/use-kid-sound", () => ({
  useKidSound: () => ({
    playSfx: playSfxMock,
    playMarimba: playMarimbaMock,
    speakVi: speakViMock,
  }),
}));

vi.stubGlobal("definePageMeta", pageMetaMock);
vi.stubGlobal("useRouter", () => ({
  push: pushMock,
  replace: replaceMock,
}));
vi.stubGlobal("useRoute", () => routeState);

const stubs = {
  UIcon: {
    props: ["name"],
    template: '<i :data-icon="name" />',
  },
  NuxtLink: {
    props: ["to"],
    template: '<a :href="to"><slot /></a>',
  },
  ParentGateModal: {
    emits: ["verified", "cancel"],
    template:
      '<button data-testid="gate-verify" type="button" @click="$emit(\'verified\')" />',
  },
};

const DIGIT_PATTERN = /\d/;
const HEX_PATTERN = /#[0-9a-fA-F]{3,8}\b/;
const DARK_PATTERN = /\bdark:/;
const DANGER_PATTERN = /\bdanger\b|--color-danger/;
const FORBIDDEN_RADIUS_PATTERN = /\brounded-(?:md|lg)\b/;
const UPPERCASE_CLASS_PATTERN = /\buppercase\b|text-transform\s*:\s*uppercase/i;
const ANY_UNKNOWN_PATTERN = /\b(?:any|unknown)\b/;
const PARENT_RELATIVE_IMPORT_PATTERN = /from\s+["']\.\.\//;
const PERCENT_TEXT_PATTERN = /\d+\s*%/;
const NUMBER_RODS_IDEA_PATTERN = /múi quýt|hạt sen/;

let activeWrapper: VueWrapper | null = null;

function track(wrapper: VueWrapper): VueWrapper {
  activeWrapper = wrapper;
  return wrapper;
}

describe("Montessori Concrete Toybox & Family Guide", () => {
  beforeEach(() => {
    apiMock.mockReset();
    pushMock.mockReset();
    replaceMock.mockReset();
    pageMetaMock.mockReset();
    playSfxMock.mockReset();
    playMarimbaMock.mockReset();
    speakViMock.mockReset();
    routeState.params = { tool: "mirror-blocks" };
  });

  afterEach(() => {
    activeWrapper?.unmount();
    activeWrapper = null;
  });

  it("mirror-blocks-toy.vue: chuyển mượt giữa Gương Khối Gỗ và Gấp Giấy Dó Hoa Sen / Ông Sao đối xứng 1-trục & 2-trục", async () => {
    const mirror = track(mount(MirrorBlocksToy, { global: { stubs } }));

    const blocksModeBtn = mirror.get('[data-testid="mirror-mode-blocks"]');
    const origamiModeBtn = mirror.get('[data-testid="mirror-mode-origami"]');
    expect(blocksModeBtn.classes()).toContain("min-h-16");
    expect(origamiModeBtn.classes()).toContain("min-h-16");

    await mirror.get('[data-testid="mirror-left-cell-0"]').trigger("click");
    expect(
      mirror
        .get('[data-testid="mirror-right-cell-2"]')
        .attributes("data-filled")
    ).toBe("true");

    await origamiModeBtn.trigger("click");
    expect(speakViMock).toHaveBeenCalled();
    expect(playSfxMock).toHaveBeenCalled();

    await mirror.get('[data-testid="origami-fold-quad"]').trigger("click");
    await mirror.get('[data-testid="origami-cell-0"]').trigger("click");

    expect(
      mirror.get('[data-testid="origami-cell-0"]').attributes("data-stamped")
    ).toBe("true");
    expect(
      mirror.get('[data-testid="origami-cell-3"]').attributes("data-stamped")
    ).toBe("true");
    expect(
      mirror.get('[data-testid="origami-cell-12"]').attributes("data-stamped")
    ).toBe("true");
    expect(
      mirror.get('[data-testid="origami-cell-15"]').attributes("data-stamped")
    ).toBe("true");

    await mirror.get('[data-testid="origami-fold-vertical"]').trigger("click");
    await mirror.get('[data-testid="toybox-reset"]').trigger("click");
    await mirror.get('[data-testid="origami-cell-4"]').trigger("click");
    expect(
      mirror.get('[data-testid="origami-cell-7"]').attributes("data-stamped")
    ).toBe("true");
    expect(
      mirror.get('[data-testid="origami-cell-12"]').attributes("data-stamped")
    ).toBe("false");

    await mirror.get('[data-testid="origami-preset-lotus"]').trigger("click");
    expect(mirror.findAll('[data-stamped="true"]').length).toBeGreaterThan(0);
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("number-rods-toy.vue: Khay Tre Hạt Sen tách–gộp tự do và đọc câu tiếng Việt tự nhiên", async () => {
    const rods = track(mount(NumberRodsToy, { global: { stubs } }));

    const frameModeBtn = rods.get('[data-testid="rods-mode-ten-frame"]');
    const lotusModeBtn = rods.get('[data-testid="rods-mode-lotus-split"]');
    expect(frameModeBtn.classes()).toContain("min-h-16");
    expect(lotusModeBtn.classes()).toContain("min-h-16");

    await lotusModeBtn.trigger("click");
    expect(speakViMock).toHaveBeenCalled();

    await rods.get('[data-testid="lotus-total-5"]').trigger("click");
    expect(rods.findAll('[data-compartment="left"]')).toHaveLength(5);
    expect(rods.findAll('[data-compartment="right"]')).toHaveLength(0);

    await rods.get('[data-testid="lotus-seed-0"]').trigger("click");
    await rods.get('[data-testid="lotus-seed-1"]').trigger("click");
    expect(rods.findAll('[data-compartment="left"]')).toHaveLength(3);
    expect(rods.findAll('[data-compartment="right"]')).toHaveLength(2);
    expect(rods.get('[data-testid="lotus-split-narration"]').text()).toContain(
      "Ba hạt sen"
    );
    expect(rods.get('[data-testid="lotus-split-narration"]').text()).toContain(
      "hai hạt sen"
    );

    await rods.get('[data-testid="lotus-total-10"]').trigger("click");
    const totalTenSeeds =
      rods.findAll('[data-compartment="left"]').length +
      rods.findAll('[data-compartment="right"]').length;
    expect(totalTenSeeds).toBe(10);
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("balance-scale-toy.vue: Quả quê Việt Nam (bưởi, cam, chanh, bánh chưng) cân bắc cầu ẩn toàn bộ chữ số", async () => {
    const scale = track(mount(BalanceScaleToy, { global: { stubs } }));

    expect(scale.find('[data-testid="tray-token-pomelo-a"]').exists()).toBe(
      true
    );
    expect(scale.find('[data-testid="tray-token-orange-a"]').exists()).toBe(
      true
    );
    expect(scale.find('[data-testid="tray-token-lime-a"]').exists()).toBe(true);
    expect(scale.find('[data-testid="tray-token-banh-chung-a"]').exists()).toBe(
      true
    );
    expect(scale.text()).not.toMatch(DIGIT_PATTERN);

    await scale.get('[data-testid="tray-token-pomelo-a"]').trigger("click");
    await scale.get('[data-testid="balance-pan-left"]').trigger("click");
    expect(scale.get('[data-testid="balance-status-banner"]').text()).toContain(
      "trái"
    );

    await scale.get('[data-testid="tray-token-orange-a"]').trigger("click");
    await scale.get('[data-testid="balance-pan-right"]').trigger("click");
    await scale.get('[data-testid="tray-token-lime-a"]').trigger("click");
    await scale.get('[data-testid="balance-pan-right"]').trigger("click");

    expect(scale.get('[data-testid="balance-status-banner"]').text()).toContain(
      "cân bằng"
    );
    expect(scale.text()).not.toMatch(DIGIT_PATTERN);
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("ToyboxParentGuideCard (/play/toybox/[tool].vue): thẻ gợi ý Ba Mẹ chơi cùng bé mở gọn 1 chạm cho cả 3 bàn giáo cụ", async () => {
    const ToolPage = (await import("~/pages/play/toybox/[tool].vue")).default;

    routeState.params = { tool: "mirror-blocks" };
    const page = track(mount(ToolPage, { global: { stubs } }));
    await flushPromises();

    const toggleBtn = page.get('[data-testid="toybox-parent-guide-toggle"]');
    expect(toggleBtn.classes()).toContain("min-h-16");
    expect(toggleBtn.text()).toContain("Gợi ý Ba Mẹ chơi cùng bé");
    expect(page.find('[data-testid="toybox-parent-guide-body"]').exists()).toBe(
      false
    );

    await toggleBtn.trigger("click");
    const mirrorBody = page.get('[data-testid="toybox-parent-guide-body"]');
    expect(mirrorBody.text()).toContain("gấp đôi");

    await page
      .get('[data-testid="toybox-parent-guide-speak"]')
      .trigger("click");
    expect(speakViMock).toHaveBeenCalled();

    routeState.params = { tool: "number-rods" };
    await flushPromises();
    expect(page.find('[data-testid="toybox-parent-guide-body"]').exists()).toBe(
      false
    );

    await page
      .get('[data-testid="toybox-parent-guide-toggle"]')
      .trigger("click");
    expect(page.get('[data-testid="toybox-parent-guide-body"]').text()).toMatch(
      NUMBER_RODS_IDEA_PATTERN
    );

    const balanceCard = track(
      mount(ToyboxParentGuideCard, {
        props: { toolSlug: "balance-scale" },
        global: { stubs },
      })
    );
    await balanceCard
      .get('[data-testid="toybox-parent-guide-toggle"]')
      .trigger("click");
    expect(
      balanceCard.get('[data-testid="toybox-parent-guide-body"]').text()
    ).toContain("cân sống");
  });

  it("Tuân thủ tuyệt đối luật bề mặt trẻ 13-ui-ux.md (0 dark:, 0 hex, 0 rounded-md/lg, 0 danger, 0 uppercase, 0 any/unknown, <= 800 dòng)", () => {
    const appDir = path.resolve(import.meta.dirname, "../../app");
    const files = [
      "pages/play/toybox/index.vue",
      "pages/play/toybox/[tool].vue",
      "components/kid/toybox/balance-scale-toy.vue",
      "components/kid/toybox/number-rods-toy.vue",
      "components/kid/toybox/mirror-blocks-toy.vue",
      "components/kid/toybox/toybox-parent-guide-card.vue",
    ];

    for (const rel of files) {
      const content = readFileSync(path.join(appDir, rel), "utf8");
      const lines = content.split("\n");
      expect(lines.length, `${rel} vượt quá 800 dòng`).toBeLessThanOrEqual(800);
      expect(content, `${rel} chứa hex literal`).not.toMatch(HEX_PATTERN);
      expect(content, `${rel} chứa dark:`).not.toMatch(DARK_PATTERN);
      expect(content, `${rel} chứa danger`).not.toMatch(DANGER_PATTERN);
      expect(content, `${rel} chứa rounded-md/lg`).not.toMatch(
        FORBIDDEN_RADIUS_PATTERN
      );
      expect(content, `${rel} chứa uppercase`).not.toMatch(
        UPPERCASE_CLASS_PATTERN
      );
      expect(content, `${rel} chứa any/unknown`).not.toMatch(
        ANY_UNKNOWN_PATTERN
      );
      expect(content, `${rel} chứa ../ import`).not.toMatch(
        PARENT_RELATIVE_IMPORT_PATTERN
      );
      expect(content, `${rel} chứa số %`).not.toMatch(PERCENT_TEXT_PATTERN);

      const tIdx = content.indexOf("<template>");
      const sIdx = content.indexOf("<script");
      const stIdx = content.indexOf("<style");
      expect(tIdx).toBeGreaterThanOrEqual(0);
      expect(sIdx).toBeGreaterThan(tIdx);
      expect(stIdx).toBeGreaterThan(sIdx);
    }
  });
});
