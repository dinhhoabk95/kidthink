// @vitest-environment happy-dom
import { AGE_PROFILES, TOUCH_FLOOR_BY_AGE_PROFILE } from "@mindkid/shared";
import { ZONE_KEYS } from "@mindkid/taxonomy";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import KidZoneMap from "~/components/kid/zone-map.vue";
import { buildZoneMapView } from "~/utils/zone-map";

const stubs = { UIcon: { template: "<i />" } };

function tileOf(
  wrapper: ReturnType<typeof mount>,
  key: string
): { exists: boolean; minHeight: string; minWidth: string } {
  const tile = wrapper.find(`[data-testid="zone-tile-${key}"]`);
  const el = tile.exists() ? tile.element : null;
  return {
    exists: tile.exists(),
    minHeight: el instanceof HTMLElement ? el.style.minHeight : "",
    minWidth: el instanceof HTMLElement ? el.style.minWidth : "",
  };
}

describe("Bản đồ zone của bé (task 1.2)", () => {
  it("hồ sơ lớn hơn thấy đủ chín zone, tên tiếng Việt, mỗi zone một nút", () => {
    const wrapper = mount(KidZoneMap, {
      props: { profile: "pre-k" },
      global: { stubs },
    });
    for (const key of ZONE_KEYS) {
      expect(tileOf(wrapper, key).exists).toBe(true);
    }
    expect(wrapper.findAll("button")).toHaveLength(9);
    expect(wrapper.text()).toContain("Công viên câu đố");
  });

  it("toddler thấy bản rút gọn và vùng chạm 120px", () => {
    const wrapper = mount(KidZoneMap, {
      props: { profile: "toddler" },
      global: { stubs },
    });
    const buttons = wrapper.findAll("button");
    expect(buttons.length).toBeLessThan(9);
    expect(buttons.length).toBeGreaterThan(0);
    const playground = tileOf(wrapper, "playground");
    expect(playground.minHeight).toBe("120px");
    expect(playground.minWidth).toBe("120px");
    expect(tileOf(wrapper, "puzzle-park").exists).toBe(false);
  });

  it("vùng chạm theo hồ sơ tuổi, không nhỏ hơn sàn của hồ sơ", () => {
    for (const profile of AGE_PROFILES) {
      const floor = TOUCH_FLOOR_BY_AGE_PROFILE[profile];
      const view = buildZoneMapView(profile);
      expect(view.tiles.length).toBeGreaterThan(0);
      const wrapper = mount(KidZoneMap, {
        props: { profile },
        global: { stubs },
      });
      for (const tile of view.tiles) {
        const rendered = tileOf(wrapper, tile.key);
        expect(rendered.exists).toBe(true);
        expect(Number.parseFloat(rendered.minHeight)).toBeGreaterThanOrEqual(
          floor
        );
        expect(Number.parseFloat(rendered.minWidth)).toBeGreaterThanOrEqual(
          floor
        );
      }
    }
  });

  it("chạm vào zone phát sự kiện select kèm khóa zone", async () => {
    const wrapper = mount(KidZoneMap, {
      props: { profile: "middle-preschool" },
      global: { stubs },
    });
    await wrapper.find('[data-testid="zone-tile-music-hall"]').trigger("click");
    expect(wrapper.emitted("select")).toEqual([["music-hall"]]);
  });
});
