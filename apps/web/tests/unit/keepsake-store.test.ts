// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createIndexedDbKeepsakeDriver,
  KEEPSAKE_DB_NAME,
} from "~/utils/keepsake-idb";
import {
  createKeepsakeStore,
  createMemoryKeepsakeDriver,
  type KeepsakeDriver,
  type KeepsakeStore,
} from "~/utils/keepsake-store";
import { FakeIndexedDb } from "./fixtures/fake-indexeddb";

const CHILD = "00000000-0000-4000-8000-000000000001";

function blobOf(text: string, type: string): Blob {
  return new Blob([text], { type });
}

function newStore(driver: KeepsakeDriver): KeepsakeStore {
  let counter = 0;
  let clock = 1000;
  return createKeepsakeStore(driver, {
    newId: () => {
      counter += 1;
      return `k${counter}`;
    },
    now: () => {
      clock += 10;
      return clock;
    },
  });
}

const networkSpies = {
  fetch: vi.fn(),
  beacon: vi.fn(),
  xhr: vi.fn(),
};

describe("Tủ kỷ niệm trên thiết bị (child-safety-privacy 3.2)", () => {
  beforeEach(() => {
    for (const spy of Object.values(networkSpies)) {
      spy.mockReset();
    }
    vi.stubGlobal("fetch", networkSpies.fetch);
    vi.stubGlobal("XMLHttpRequest", networkSpies.xhr);
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: networkSpies.beacon,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  for (const [name, makeDriver] of [
    ["bộ nhớ trong", () => createMemoryKeepsakeDriver()],
    [
      "IndexedDB (bản giả)",
      () => createIndexedDbKeepsakeDriver(new FakeIndexedDb()),
    ],
  ] as const) {
    describe(`driver ${name}`, () => {
      it("lưu tranh, bản thu, ảnh và liệt kê mới nhất trước", async () => {
        const store = newStore(makeDriver());
        await store.save({
          kind: "drawing",
          childUuid: CHILD,
          data: blobOf("a", "image/png"),
        });
        await store.save({
          kind: "recording",
          childUuid: CHILD,
          data: blobOf("bb", "audio/webm"),
        });
        await store.save({
          kind: "photo",
          childUuid: CHILD,
          data: blobOf("ccc", "image/jpeg"),
        });
        const list = await store.list();
        expect(list.map((item) => item.kind)).toEqual([
          "photo",
          "recording",
          "drawing",
        ]);
        expect(list.map((item) => item.sizeBytes)).toEqual([3, 2, 1]);
        const content = await store.read("k2");
        expect(content?.type).toBe("audio/webm");
      });

      it("xoá từng mục chỉ bỏ đúng mục đó", async () => {
        const store = newStore(makeDriver());
        await store.save({
          kind: "drawing",
          childUuid: CHILD,
          data: blobOf("a", "image/png"),
        });
        await store.save({
          kind: "drawing",
          childUuid: CHILD,
          data: blobOf("b", "image/png"),
        });
        await store.remove("k1");
        expect((await store.list()).map((item) => item.id)).toEqual(["k2"]);
        expect(await store.read("k1")).toBeNull();
      });

      it("xoá toàn bộ tủ kỷ niệm làm rỗng danh sách", async () => {
        const store = newStore(makeDriver());
        for (const kind of ["drawing", "recording", "photo"] as const) {
          await store.save({
            kind,
            childUuid: CHILD,
            data: blobOf("x", "image/png"),
          });
        }
        await store.removeAll();
        expect(await store.list()).toEqual([]);
      });

      it("không có yêu cầu mạng nào khi lưu, xoá từng mục và xoá toàn bộ", async () => {
        const store = newStore(makeDriver());
        await store.save({
          kind: "drawing",
          childUuid: CHILD,
          data: blobOf("a", "image/png"),
        });
        await store.save({
          kind: "recording",
          childUuid: CHILD,
          data: blobOf("b", "audio/webm"),
        });
        await store.remove("k1");
        await store.removeAll();
        expect(networkSpies.fetch).not.toHaveBeenCalled();
        expect(networkSpies.beacon).not.toHaveBeenCalled();
        expect(networkSpies.xhr).not.toHaveBeenCalled();
      });
    });
  }

  it("IndexedDB: dữ liệu bền qua lần mở lại và xoá toàn bộ thật sự xoá khỏi kho", async () => {
    const factory = new FakeIndexedDb();
    const first = newStore(createIndexedDbKeepsakeDriver(factory));
    await first.save({
      kind: "drawing",
      childUuid: CHILD,
      data: blobOf("a", "image/png"),
    });
    const second = newStore(createIndexedDbKeepsakeDriver(factory));
    expect(await second.list()).toHaveLength(1);
    expect(factory.stores.get(KEEPSAKE_DB_NAME)?.size).toBe(1);
    await second.removeAll();
    expect(factory.stores.get(KEEPSAKE_DB_NAME)?.size).toBe(0);
  });

  it("IndexedDB: mở lỗi (chế độ riêng tư) thì báo lỗi và lần sau mở lại được", async () => {
    const factory = new FakeIndexedDb();
    factory.failOpens = 1;
    const store = newStore(createIndexedDbKeepsakeDriver(factory));
    await expect(store.list()).rejects.toThrow("InvalidStateError");
    expect(await store.list()).toEqual([]);
    expect(factory.openCount).toBe(2);
  });

  it("IndexedDB: mở CSDL một lần cho nhiều thao tác", async () => {
    const factory = new FakeIndexedDb();
    const store = newStore(createIndexedDbKeepsakeDriver(factory));
    await store.save({
      kind: "drawing",
      childUuid: CHILD,
      data: blobOf("a", "image/png"),
    });
    await store.list();
    await store.removeAll();
    expect(factory.openCount).toBe(1);
  });
});
