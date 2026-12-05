/**
 * Tủ kỷ niệm trên thiết bị (child-safety-privacy, "Sản phẩm của bé lưu trên thiết bị").
 *
 * Tranh, bản thu và ảnh do bé tạo **chỉ nằm trong IndexedDB của trình duyệt**; không có
 * hàm nào ở đây gọi mạng, và dữ liệu không có đường lên máy chủ (cổng `sensor-upload`
 * quét file này). Logic tách khỏi IndexedDB qua `KeepsakeDriver` để kiểm thử được.
 */

export const KEEPSAKE_KINDS = ["drawing", "recording", "photo"] as const;
export type KeepsakeKind = (typeof KEEPSAKE_KINDS)[number];

export interface KeepsakeRecord {
  readonly id: string;
  readonly kind: KeepsakeKind;
  /** Mã hồ sơ bé (uuid) để lọc theo bé; không chứa tên hay ảnh khuôn mặt. */
  readonly childUuid: string;
  readonly createdAt: number;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly data: Blob;
}

export interface KeepsakeSummary {
  readonly id: string;
  readonly kind: KeepsakeKind;
  readonly childUuid: string;
  readonly createdAt: number;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface KeepsakeDriver {
  put(record: KeepsakeRecord): Promise<void>;
  getAll(): Promise<readonly KeepsakeRecord[]>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;
}

export interface NewKeepsake {
  readonly kind: KeepsakeKind;
  readonly childUuid: string;
  readonly data: Blob;
}

export interface KeepsakeStore {
  save(input: NewKeepsake): Promise<KeepsakeSummary>;
  list(): Promise<readonly KeepsakeSummary[]>;
  remove(id: string): Promise<void>;
  removeAll(): Promise<void>;
  /** Lấy nội dung để xem lại trên chính thiết bị này. */
  read(id: string): Promise<Blob | null>;
}

export interface KeepsakeStoreOptions {
  readonly now?: () => number;
  readonly newId?: () => string;
}

function toSummary(record: KeepsakeRecord): KeepsakeSummary {
  return {
    id: record.id,
    kind: record.kind,
    childUuid: record.childUuid,
    createdAt: record.createdAt,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
  };
}

export function createKeepsakeStore(
  driver: KeepsakeDriver,
  options: KeepsakeStoreOptions = {}
): KeepsakeStore {
  const now = options.now ?? Date.now;
  const newId = options.newId ?? (() => crypto.randomUUID());
  return {
    async save(input) {
      const record: KeepsakeRecord = {
        id: newId(),
        kind: input.kind,
        childUuid: input.childUuid,
        createdAt: now(),
        mimeType: input.data.type || "application/octet-stream",
        sizeBytes: input.data.size,
        data: input.data,
      };
      await driver.put(record);
      return toSummary(record);
    },
    async list() {
      const records = await driver.getAll();
      return records.map(toSummary).sort((a, b) => b.createdAt - a.createdAt);
    },
    async remove(id) {
      await driver.delete(id);
    },
    async removeAll() {
      await driver.clear();
    },
    async read(id) {
      const records = await driver.getAll();
      return records.find((record) => record.id === id)?.data ?? null;
    },
  };
}

/** Bộ nhớ trong dùng khi trình duyệt không có IndexedDB (SSR, chế độ riêng tư bị chặn). */
export function createMemoryKeepsakeDriver(): KeepsakeDriver {
  const records = new Map<string, KeepsakeRecord>();
  return {
    put(record) {
      records.set(record.id, record);
      return Promise.resolve();
    },
    getAll() {
      return Promise.resolve([...records.values()]);
    },
    delete(id) {
      records.delete(id);
      return Promise.resolve();
    },
    clear() {
      records.clear();
      return Promise.resolve();
    },
  };
}
