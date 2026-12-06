import path from "node:path";
import {
  createLocalBlobDatabase,
  resolveSqliteDatabasePath,
} from "@mindkid/db";
import {
  createD1BlobSqlPort,
  D1BlobObjectStorageDriver,
  STORED_BLOBS_DDL,
  setActiveObjectStorageDriver,
} from "@mindkid/storage";

/**
 * Dev tương đương `mindkid-blobs` của Cloudflare: cùng `D1BlobObjectStorageDriver`,
 * cùng DDL `private_blobs`, chỉ khác nơi chứa (file SQLite thay cho D1). Trước đây dev
 * rơi về driver in-memory nên biên lai/PDF mất khi restart và không chịu giới hạn D1.
 */

/** File blobs cạnh DB dev; `":memory:"` khi `SQLITE_DATA_DIR=":memory:"`. */
export function resolveLocalBlobsPath(): string {
  const resolved = resolveSqliteDatabasePath();
  if (resolved.isMemory) {
    return ":memory:";
  }
  return path.join(resolved.dataDir, "blobs.sqlite");
}

export interface LocalBlobStorageHandle {
  readonly path: string;
  close(): void;
}

export function installLocalBlobStorage(
  dbPath: string = resolveLocalBlobsPath()
): LocalBlobStorageHandle {
  const db = createLocalBlobDatabase(dbPath);
  db.exec(STORED_BLOBS_DDL);
  setActiveObjectStorageDriver(
    new D1BlobObjectStorageDriver(createD1BlobSqlPort(db))
  );
  return { path: dbPath, close: () => db.close() };
}
