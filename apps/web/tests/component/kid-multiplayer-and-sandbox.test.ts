// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import CoPlayAdultStrip from "~/components/kid/co-play-adult-strip.vue";
import CoPlayCelebrationModal from "~/components/kid/co-play-celebration-modal.vue";
import PlayGentleReminder from "~/components/kid/play-gentle-reminder.vue";
import PlayModeSelector from "~/components/kid/play-mode-selector.vue";
import SandboxIdeaChip from "~/components/kid/sandbox-idea-chip.vue";
import SandboxUsageSummary from "~/components/kid/sandbox-usage-summary.vue";
import TurnCueBanner from "~/components/kid/turn-cue-banner.vue";

const stubs = {
  UIcon: {
    props: ["name"],
    template: '<i :data-icon="name" />',
  },
};

describe("Kid Multiplayer, Co-Play, Sandbox & Gentle Reminder components", () => {
  describe("PlayGentleReminder (commerce-entitlements 3.1)", () => {
    it("hiển thị nhắc nhẹ gentle-warning và nút đóng đạt sàn 64px", async () => {
      const wrapper = mount(PlayGentleReminder, {
        props: { status: "gentle-warning" },
        global: { stubs },
      });

      expect(wrapper.text()).toContain("Bé chơi sắp xong lượt hôm nay rồi!");
      const dismissBtn = wrapper.find(
        '[data-testid="play-gentle-reminder-dismiss"]'
      );
      expect(dismissBtn.classes()).toContain("min-h-16");
      expect(dismissBtn.classes()).toContain("min-w-16");

      await dismissBtn.trigger("click");
      expect(wrapper.emitted("dismiss")).toHaveLength(1);
    });

    it("hiển thị nhắc nghỉ mắt due không chặn chơi và không chứa màu danger", () => {
      const wrapper = mount(PlayGentleReminder, {
        props: { status: "due" },
        global: { stubs },
      });

      expect(wrapper.text()).toContain("Đôi mắt bé cần nghỉ ngơi một chút!");
      expect(wrapper.html()).not.toContain("danger");
    });
  });

  describe("TurnCueBanner (engine-kernel 4.3)", () => {
    it("hiển thị lượt người chơi và emit announce khi bấm nút đọc lại", async () => {
      const cue = { playerId: "p1", visual: true, voice: true } as const;
      const wrapper = mount(TurnCueBanner, {
        props: { cue, playerLabel: "Bé Na" },
        global: { stubs },
      });

      expect(wrapper.text()).toContain("Đến lượt của Bé Na");
      const btn = wrapper.find('[data-testid="turn-cue-announce-btn"]');
      expect(btn.classes()).toContain("min-h-16");
      await btn.trigger("click");
      expect(wrapper.emitted("announce")).toEqual([[cue]]);
    });

    it("ẩn hoàn toàn khi cue là null", () => {
      const wrapper = mount(TurnCueBanner, {
        props: { cue: null },
        global: { stubs },
      });
      expect(wrapper.find('[data-testid="turn-cue-banner"]').exists()).toBe(
        false
      );
    });
  });

  describe("CoPlayCelebrationModal (product-map 4.1)", () => {
    it("ăn mừng đồng đều mọi người chơi, không có điểm số hay xếp hạng", async () => {
      const wrapper = mount(CoPlayCelebrationModal, {
        props: {
          celebration: { celebratePlayerIds: ["child-1", "parent-1"] },
          playerNames: { "child-1": "Bé Bi", "parent-1": "Mẹ" },
        },
        global: { stubs },
      });

      const items = wrapper.findAll(
        '[data-testid="co-play-celebrated-player"]'
      );
      expect(items).toHaveLength(2);
      expect(wrapper.text()).toContain("Bé Bi");
      expect(wrapper.text()).toContain("Mẹ");
      expect(wrapper.text()).not.toContain("điểm");
      expect(wrapper.text()).not.toContain("Hạng");

      const btn = wrapper.find(
        '[data-testid="co-play-celebration-continue-btn"]'
      );
      expect(btn.classes()).toContain("min-h-16");
      await btn.trigger("click");
      expect(wrapper.emitted("continue")).toHaveLength(1);
    });
  });

  describe("PlayModeSelector (engine-kernel 4.3)", () => {
    it("cho phép chọn chế độ được hỗ trợ và từ chối chế độ không hỗ trợ", async () => {
      const wrapper = mount(PlayModeSelector, {
        props: {
          supported: ["turn", "co-op"],
          modelValue: "turn",
        },
        global: { stubs },
      });

      const coopBtn = wrapper.find('[data-testid="play-mode-btn-co-op"]');
      expect(coopBtn.classes()).toContain("min-h-16");
      await coopBtn.trigger("click");
      expect(wrapper.emitted("update:modelValue")).toEqual([["co-op"]]);

      // Ca âm: chọn versus khi activity không hỗ trợ
      await wrapper
        .find('[data-testid="play-mode-btn-versus"]')
        .trigger("click");
      expect(wrapper.emitted("update:modelValue")).toHaveLength(1);
      expect(wrapper.emitted("rejected")).toEqual([[["turn", "co-op"]]]);
    });
  });

  describe("CoPlayAdultStrip (product-map 4.1)", () => {
    it("hiển thị gợi ý đối thoại cho người lớn và chuyển câu tiếp theo", async () => {
      const wrapper = mount(CoPlayAdultStrip, {
        props: {
          dialogicPromptsVi: [
            "Con thấy có mấy hình tròn?",
            "Màu nào con thích nhất?",
          ],
        },
        global: { stubs },
      });

      expect(
        wrapper.find('[data-testid="co-play-adult-prompt-text"]').text()
      ).toBe("Con thấy có mấy hình tròn?");
      const nextBtn = wrapper.find('[data-testid="co-play-adult-next-btn"]');
      expect(nextBtn.classes()).toContain("min-h-16");
      await nextBtn.trigger("click");
      expect(
        wrapper.find('[data-testid="co-play-adult-prompt-text"]').text()
      ).toBe("Màu nào con thích nhất?");
    });
  });

  describe("SandboxIdeaChip & SandboxUsageSummary (engine-kernel 5.1)", () => {
    it("SandboxIdeaChip hiển thị gợi ý và emit dismiss khi bỏ qua", async () => {
      const wrapper = mount(SandboxIdeaChip, {
        props: { idea: "Thử vẽ một ngôi nhà nhỏ nhé" },
        global: { stubs },
      });

      expect(wrapper.text()).toContain("Thử vẽ một ngôi nhà nhỏ nhé");
      const dismissBtn = wrapper.find(
        '[data-testid="sandbox-idea-dismiss-btn"]'
      );
      expect(dismissBtn.classes()).toContain("min-h-16");
      await dismissBtn.trigger("click");
      expect(wrapper.emitted("dismiss")).toEqual([
        ["Thử vẽ một ngôi nhà nhỏ nhé"],
      ]);
    });

    it("SandboxUsageSummary hiển thị thời lượng, số thao tác, công cụ — không điểm/sao", async () => {
      const wrapper = mount(SandboxUsageSummary, {
        props: {
          report: {
            durationMs: 120_000,
            actionCount: 15,
            toolCounts: { brush: 10, stamp: 5 },
          },
        },
        global: { stubs },
      });

      expect(
        wrapper.find('[data-testid="sandbox-summary-duration"]').text()
      ).toBe("2 phút");
      expect(
        wrapper.find('[data-testid="sandbox-summary-actions"]').text()
      ).toBe("15");
      expect(
        wrapper.find('[data-testid="sandbox-summary-tools"]').text()
      ).toContain("brush");
      expect(wrapper.text()).not.toContain("điểm");
      expect(wrapper.text()).not.toContain("sao");

      await wrapper
        .find('[data-testid="sandbox-summary-close-btn"]')
        .trigger("click");
      expect(wrapper.emitted("close")).toHaveLength(1);
    });
  });
});
