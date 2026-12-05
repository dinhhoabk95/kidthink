import type { KeepsakeDriver, KeepsakeRecord } from "./keepsake-store";

/**
 * Driver IndexedDB cho tủ kỷ niệm. Chỉ dùng API IndexedDB của trình duyệt; không mạng.
 * Tên CSDL khoá theo phiên bản để đổi cấu trúc về sau không đụng dữ liệu cũ.
 *
 * Phụ thuộc vào các giao diện hẹp `Idb*Like` thay vì kiểu DOM đầy đủ: `indexedDB` thật
 * thoả chúng về cấu trúc, và bản giả trong kiểm thử không cần ép kiểu.
 */

export const KEEPSAKE_DB_NAME = "mindkid-keepsakes";
export const KEEPSAKE_DB_VERSION = 1;
export const KEEPSAKE_STORE_NAME = "keepsakes";

type IdbHandler = ((event: Event) => void) | null;

export interface IdbRequestLike<T> {
  onsuccess: IdbHandler;
  onerror: IdbHandler;
  readonly result: T;
  readonly error: Error | null;
}

export interface IdbObjectStoreLike {
  put(value: KeepsakeRecord): IdbRequestLike<IDBValidKey>;
  getAll(): IdbRequestLike<KeepsakeRecord[]>;
  delete(id: string): IdbRequestLike<undefined>;
  clear(): IdbRequestLike<undefined>;
}

export interface IdbTransactionLike {
  oncomplete: IdbHandler;
  onerror: IdbHandler;
  onabort: IdbHandler;
  readonly error: Error | null;
  objectStore(name: string): IdbObjectStoreLike;
}

export interface IdbDatabaseLike {
  readonly objectStoreNames: { contains(name: string): boolean };
  createObjectStore(name: string, options: { keyPath: string }): object;
  transaction(name: string, mode: "readonly" | "readwrite"): IdbTransactionLike;
}

export interface IdbOpenRequestLike extends IdbRequestLike<IdbDatabaseLike> {
  onupgradeneeded: ((event: IDBVersionChangeEvent) => void) | null;
}

export interface IdbFactoryLike {
  open(name: string, version: number): IdbOpenRequestLike;
}

function requestToPromise<T>(request: IdbRequestLike<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB request failed"));
  });
}

function transactionDone(transaction: IdbTransactionLike): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction failed"));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction aborted"));
  });
}

function openDatabase(factory: IdbFactoryLike): Promise<IdbDatabaseLike> {
  return new Promise((resolve, reject) => {
    const request = factory.open(KEEPSAKE_DB_NAME, KEEPSAKE_DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(KEEPSAKE_STORE_NAME)) {
        database.createObjectStore(KEEPSAKE_STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Cannot open IndexedDB"));
  });
}

export function createIndexedDbKeepsakeDriver(
  factory: IdbFactoryLike
): KeepsakeDriver {
  let opened: Promise<IdbDatabaseLike> | null = null;
  const database = (): Promise<IdbDatabaseLike> => {
    // Mở lỗi (chế độ riêng tư, bị chặn) thì không giữ promise hỏng: lần sau thử lại.
    opened ??= openDatabase(factory).catch((error: Error) => {
      opened = null;
      throw error;
    });
    return opened;
  };

  async function run<T>(
    mode: "readonly" | "readwrite",
    action: (store: IdbObjectStoreLike) => IdbRequestLike<T>
  ): Promise<T> {
    const db = await database();
    const transaction = db.transaction(KEEPSAKE_STORE_NAME, mode);
    const request = action(transaction.objectStore(KEEPSAKE_STORE_NAME));
    const [result] = await Promise.all([
      requestToPromise(request),
      transactionDone(transaction),
    ]);
    return result;
  }

  return {
    async put(record) {
      await run("readwrite", (store) => store.put(record));
    },
    getAll() {
      return run("readonly", (store) => store.getAll());
    },
    async delete(id) {
      await run("readwrite", (store) => store.delete(id));
    },
    async clear() {
      await run("readwrite", (store) => store.clear());
    },
  };
}

/** Trả `null` khi môi trường không có IndexedDB. */
export function browserKeepsakeDriver(): KeepsakeDriver | null {
  try {
    return typeof indexedDB === "undefined"
      ? null
      : createIndexedDbKeepsakeDriver(indexedDB);
  } catch {
    return null;
  }
}
