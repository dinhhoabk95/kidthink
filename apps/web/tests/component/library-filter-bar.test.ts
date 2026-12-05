// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import LibraryFilterBar, {
  type LibraryFilterState,
} from "~/components/library-filter-bar.vue";

const stubs = {
  UIcon: {
    props: ["name"],
    template: '<i :data-icon="name" />',
  },
};

const EMPTY_FILTER: LibraryFilterState = {
  domains: [],
  profile: null,
  excludeCamera: false,
};

describe("LibraryFilterBar (product-map 3.3)", () => {
  it("hiển thị đủ 8 domain, 4 hồ sơ tuổi và nút gạt Không cần camera", () => {
    const wrapper = mount(LibraryFilterBar, {
      props: { modelValue: EMPTY_FILTER },
      global: { stubs },
    });

    const domainButtons = wrapper
      .find('[data-testid="library-domain-filters"]')
      .findAll("button");
    expect(domainButtons).toHaveLength(8);

    const profileButtons = wrapper
      .find('[data-testid="library-profile-filters"]')
      .findAll("button");
    expect(profileButtons).toHaveLength(4);

    const cameraBtn = wrapper.find('[data-testid="filter-exclude-camera-btn"]');
    expect(cameraBtn.exists()).toBe(true);
    expect(cameraBtn.text()).toContain("Không cần camera");
    expect(cameraBtn.classes()).toContain("min-h-11");
  });

  it("chọn domain, hồ sơ tuổi và bật Không cần camera phát update:modelValue đúng", async () => {
    const wrapper = mount(LibraryFilterBar, {
      props: { modelValue: EMPTY_FILTER },
      global: { stubs },
    });

    await wrapper
      .find('[data-testid="filter-domain-mathematics"]')
      .trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([
      { domains: ["mathematics"], profile: null, excludeCamera: false },
    ]);

    await wrapper
      .find('[data-testid="filter-profile-toddler"]')
      .trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[1]).toEqual([
      { domains: [], profile: "toddler", excludeCamera: false },
    ]);

    await wrapper
      .find('[data-testid="filter-exclude-camera-btn"]')
      .trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[2]).toEqual([
      { domains: [], profile: null, excludeCamera: true },
    ]);
  });

  it("hiện nút Xoá bộ lọc khi có bộ lọc đang bật và reset về rỗng khi bấm", async () => {
    const wrapper = mount(LibraryFilterBar, {
      props: {
        modelValue: {
          domains: ["arts"],
          profile: "pre-k",
          excludeCamera: true,
        },
      },
      global: { stubs },
    });

    const resetBtn = wrapper.find('[data-testid="filter-reset-btn"]');
    expect(resetBtn.exists()).toBe(true);
    await resetBtn.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([EMPTY_FILTER]);
  });
});
