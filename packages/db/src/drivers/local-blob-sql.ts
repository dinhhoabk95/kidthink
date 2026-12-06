import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type {
  DatabaseSync as NodeDatabaseSync,
  SQLInputValue,
  SQLOutputValue,
} from "node:sqlite";

/**
 * Adapter `node:sqlite` mang hình dạng D1 (`prepare().bind().raw()/run()`) cho
 * `private_blobs` ở dev (D15): cùng driver `D1BlobObjectStorageDriver` và DDL với
 * `mindkid-blobs` trên Cloudflare, chỉ khác nơi chứa. Nằm ở `packages/db` vì đây là
 * chỗ duy nhất được nạp `node:sqlite` (BR-MPA-01).
 */
export type LocalBlobBindValue = string | number | null | Uint8Array;
export type LocalBlobCell = string | number | null | Uint8Array;

export interface LocalBlobStatement {
  bind(...values: LocalBlobBindValue[]): LocalBlobStatement;
  raw(): Promise<LocalBlobCell[][]>;
  run(): Promise<{ readonly meta: { readonly changes: number } }>;
}

export interface LocalBlobDatabase {
  close(): void;
  /** Chạy nhiều câu DDL, ví dụ `STORED_BLOBS_DDL`. */
  exec(sql: string): void;
  prepare(query: string): LocalBlobStatement;
}

interface NodeSqliteModule {
  readonly DatabaseSync: typeof NodeDatabaseSync;
}

const BUSY_TIMEOUT_MS = 5000;

let cachedModule: NodeSqliteModule | undefined;

function loadNodeSqlite(): NodeSqliteModule {
  if (!cachedModule) {
    cachedModule = createRequire(import.meta.url)(
      "node:sqlite"
    ) as NodeSqliteModule;
  }
  return cachedModule;
}

function toCell(value: SQLOutputValue): LocalBlobCell {
  return typeof value === "bigint" ? Number(value) : value;
}

/** `filePath` là đường dẫn file hoặc `":memory:"`. */
export function createLocalBlobDatabase(filePath: string): LocalBlobDatabase {
  const { DatabaseSync } = loadNodeSqlite();
  const inMemory = filePath === ":memory:";
  if (!inMemory) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }
  const db = new DatabaseSync(filePath);
  db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
  if (!inMemory) {
    db.exec("PRAGMA journal_mode = WAL");
  }

  return {
    close: () => db.close(),
    exec: (sql) => db.exec(sql),
    prepare(query) {
      const statement = db.prepare(query);
      let bound: SQLInputValue[] = [];
      const api: LocalBlobStatement = {
        bind(...values) {
          bound = values;
          return api;
        },
        raw() {
          const rows = statement.all(...bound);
          return Promise.resolve(
            rows.map((row) => Object.values(row).map(toCell))
          );
        },
        run() {
          const result = statement.run(...bound);
          return Promise.resolve({
            meta: { changes: Number(result.changes) },
          });
        },
      };
      return api;
    },
  };
}
