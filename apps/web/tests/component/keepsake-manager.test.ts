// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import KeepsakeManager from "~/components/keepsake-manager.vue";
import {
  createKeepsakeStore,
  createMemoryKeepsakeDriver,
  type KeepsakeStore,
} from "~/utils/keepsake-store";

const CHILD = "00000000-0000-4000-8000-000000000001";
let wrapper: VueWrapper | null = null;

function sequentialIds(): () => string {
  let counter = 0;
  return () => {
    counter += 1;
    return `k${counter}`;
  };
}

async function seededStore(count: number): Promise<KeepsakeStore> {
  const ids = sequentialIds();
  const store = createKeepsakeStore(createMemoryKeepsakeDriver(), {
    newId: ids,
  });
  for (let i = 0; i < count; i += 1) {
    await store.save({
      kind: "drawing",
      childUuid: CHILD,
      data: new Blob(["x"], { type: "image/png" }),
    });
  }
  return store;
}

async function mountManager(store: KeepsakeStore): Promise<VueWrapper> {
  wrapper = mount(KeepsakeManager, { props: { store } });
  await flushPromises();
  return wrapper;
}

describe("Tủ kỷ niệm: giao diện cho phụ huynh", () => {
  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    vi.unstubAllGlobals();
  });

  it("tủ trống hiện thông báo trống", async () => {
    const view = await mountManager(await seededStore(0));
    expect(view.find('[data-testid="keepsake-empty"]').exists()).toBe(true);
    expect(view.find('[data-testid="keepsake-clear"]').exists()).toBe(false);
  });

  it("xoá từng mục", async () => {
    const store = await seededStore(2);
    const view = await mountManager(store);
    await view.get('[data-testid="keepsake-delete-k1"]').trigger("click");
    await flushPromises();
    expect(view.find('[data-testid="keepsake-item-k1"]').exists()).toBe(false);
    expect(view.find('[data-testid="keepsake-item-k2"]').exists()).toBe(true);
    expect((await store.list()).map((item) => item.id)).toEqual(["k2"]);
  });

  it("xoá toàn bộ cần xác nhận rồi làm rỗng tủ", async () => {
    const store = await seededStore(3);
    const view = await mountManager(store);
    await view.get('[data-testid="keepsake-clear"]').trigger("click");
    expect(await store.list()).toHaveLength(3);
    await view.get('[data-testid="keepsake-clear-confirm"]').trigger("click");
    await flushPromises();
    expect(await store.list()).toEqual([]);
    expect(view.find('[data-testid="keepsake-empty"]').exists()).toBe(true);
  });

  it("đổi ý khi xác nhận thì giữ nguyên", async () => {
    const store = await seededStore(2);
    const view = await mountManager(store);
    await view.get('[data-testid="keepsake-clear"]').trigger("click");
    await view.get('[data-testid="keepsake-clear-cancel"]').trigger("click");
    expect(await store.list()).toHaveLength(2);
    expect(view.find('[data-testid="keepsake-clear"]').exists()).toBe(true);
  });

  it("IndexedDB không mở được (chế độ riêng tư): báo cho phụ huynh, không hiện là tủ trống", async () => {
    const unavailable = new Error("InvalidStateError");
    const store: KeepsakeStore = {
      save: () => Promise.reject(unavailable),
      list: () => Promise.reject(unavailable),
      remove: () => Promise.reject(unavailable),
      removeAll: () => Promise.reject(unavailable),
      read: () => Promise.reject(unavailable),
    };
    const view = await mountManager(store);
    expect(view.find('[data-testid="keepsake-error"]').exists()).toBe(true);
    expect(view.find('[data-testid="keepsake-empty"]').exists()).toBe(false);
  });

  it("xoá lỗi thì báo lỗi, không giả vờ đã xoá", async () => {
    const store = await seededStore(1);
    const failing: KeepsakeStore = {
      ...store,
      remove: () => Promise.reject(new Error("QuotaExceededError")),
    };
    const view = await mountManager(failing);
    await view.get('[data-testid="keepsake-delete-k1"]').trigger("click");
    await flushPromises();
    expect(view.find('[data-testid="keepsake-error"]').exists()).toBe(true);
    expect(await store.list()).toHaveLength(1);
  });

  it("giao diện không gọi mạng", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    vi.stubGlobal("$fetch", fetchSpy);
    const store = await seededStore(1);
    const view = await mountManager(store);
    await view.get('[data-testid="keepsake-delete-k1"]').trigger("click");
    await flushPromises();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
