import type {
  IdbDatabaseLike,
  IdbFactoryLike,
  IdbObjectStoreLike,
  IdbOpenRequestLike,
  IdbRequestLike,
  IdbTransactionLike,
} from "~/utils/keepsake-idb";
import type { KeepsakeRecord } from "~/utils/keepsake-store";

/**
 * IndexedDB giả tối thiểu cho kiểm thử (không có `fake-indexeddb` trong workspace).
 * Chỉ hiện thực phần API mà `keepsake-idb.ts` dùng, bất đồng bộ như thật. Kho dữ liệu
 * nằm trong `FakeIndexedDb.stores`, dùng chung giữa các lần `open` để kiểm lưu bền.
 */

function fire(handler: ((event: Event) => void) | null): void {
  handler?.(new Event("fake"));
}

class FakeRequest<T> implements IdbRequestLike<T> {
  onsuccess: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  result: T;
  error: Error | null = null;

  constructor(result: T) {
    this.result = result;
  }
}

class FakeTransaction implements IdbTransactionLike {
  oncomplete: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onabort: ((event: Event) => void) | null = null;
  error: Error | null = null;
  private readonly records: Map<string, KeepsakeRecord>;

  constructor(records: Map<string, KeepsakeRecord>) {
    this.records = records;
  }

  objectStore(): IdbObjectStoreLike {
    const finish = <T>(request: FakeRequest<T>): FakeRequest<T> => {
      setTimeout(() => {
        fire(request.onsuccess);
        setTimeout(() => fire(this.oncomplete), 0);
      }, 0);
      return request;
    };
    return {
      put: (value) => {
        this.records.set(value.id, value);
        return finish(new FakeRequest<IDBValidKey>(value.id));
      },
      getAll: () => finish(new FakeRequest([...this.records.values()])),
      delete: (id) => {
        this.records.delete(id);
        return finish(new FakeRequest<undefined>(undefined));
      },
      clear: () => {
        this.records.clear();
        return finish(new FakeRequest<undefined>(undefined));
      },
    };
  }
}

export class FakeIndexedDb implements IdbFactoryLike {
  readonly stores = new Map<string, Map<string, KeepsakeRecord>>();
  openCount = 0;
  /** Số lần `open` kế tiếp sẽ lỗi, mô phỏng chế độ riêng tư chặn IndexedDB. */
  failOpens = 0;

  open(name: string): IdbOpenRequestLike {
    this.openCount += 1;
    const isNew = !this.stores.has(name);
    const records = this.stores.get(name) ?? new Map<string, KeepsakeRecord>();
    this.stores.set(name, records);
    const database: IdbDatabaseLike = {
      objectStoreNames: { contains: () => !isNew },
      createObjectStore: () => ({}),
      transaction: () => new FakeTransaction(records),
    };
    const base = new FakeRequest(database);
    const request: IdbOpenRequestLike = Object.assign(base, {
      onupgradeneeded: null as ((event: IDBVersionChangeEvent) => void) | null,
    });
    if (this.failOpens > 0) {
      this.failOpens -= 1;
      setTimeout(() => {
        base.error = new Error("InvalidStateError");
        fire(request.onerror);
      }, 0);
      return request;
    }
    setTimeout(() => {
      if (isNew) {
        request.onupgradeneeded?.(
          Object.assign(new Event("upgradeneeded"), {
            oldVersion: 0,
            newVersion: 1,
          })
        );
      }
      fire(request.onsuccess);
    }, 0);
    return request;
  }
}
