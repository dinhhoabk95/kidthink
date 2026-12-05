import { browserKeepsakeDriver } from "~/utils/keepsake-idb";
import {
  createKeepsakeStore,
  createMemoryKeepsakeDriver,
  type KeepsakeStore,
} from "~/utils/keepsake-store";

let cached: KeepsakeStore | null = null;

/** Tủ kỷ niệm của thiết bị này; tạo lười ở trình duyệt, không có đường lên máy chủ. */
export function useKeepsakeStore(): KeepsakeStore {
  cached ??= createKeepsakeStore(
    browserKeepsakeDriver() ?? createMemoryKeepsakeDriver()
  );
  return cached;
}
