import { DatabaseSync } from "node:sqlite";

/**
 * BR-DEP-18: lược đồ D1 và SQLite local sinh từ một nguồn. Module này chỉ chứa
 * logic đo; file `.test.ts` cạnh nó nạp nguồn thật và ca âm.
 */

/** Câu lệnh D1 từ chối (D1 tự quản giao dịch và cấu hình PRAGMA). */
const D1_REJECTED_STATEMENT =
  /^\s*(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|PRAGMA)\b/i;
const LINE_COMMENT = /^\s*--.*$/gm;
const STATEMENT_SPLIT = /;\s*(?:\r?\n|$)/;

export interface SchemaObject {
  readonly type: string;
  readonly name: string;
  readonly sql: string;
}

const WHITESPACE = /\s+/g;

function normalise(sql: string): string {
  return sql.replace(WHITESPACE, " ").trim();
}

/** Tách DDL thô thành từng câu (file `.sql` của D1 là chuỗi câu cách nhau `;`). */
export function splitStatements(sqlText: string): string[] {
  return sqlText
    .replace(LINE_COMMENT, "")
    .split(STATEMENT_SPLIT)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0);
}

/** Các câu lệnh D1 từ chối trong một file DDL. */
export function findD1RejectedStatements(sqlText: string): string[] {
  return splitStatements(sqlText).filter((stmt) =>
    D1_REJECTED_STATEMENT.test(stmt)
  );
}

/** Dựng SQLite `:memory:` từ danh sách câu lệnh rồi đọc `sqlite_master`. */
export function schemaOf(statements: readonly string[]): SchemaObject[] {
  const db = new DatabaseSync(":memory:");
  try {
    for (const stmt of statements) {
      db.exec(stmt);
    }
    const rows = db
      .prepare(
        "SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND sql IS NOT NULL ORDER BY type, name"
      )
      .all();
    return rows.map((row) => ({
      type: String(row.type),
      name: String(row.name),
      sql: normalise(String(row.sql)),
    }));
  } finally {
    db.close();
  }
}

/** So hai lược đồ, trả về mô tả từng điểm lệch (rỗng = trùng). */
export function diffSchemas(
  expected: readonly SchemaObject[],
  actual: readonly SchemaObject[]
): string[] {
  const key = (o: SchemaObject): string => `${o.type}:${o.name}`;
  const want = new Map(expected.map((o) => [key(o), o.sql]));
  const have = new Map(actual.map((o) => [key(o), o.sql]));
  const problems: string[] = [];
  for (const [k, sql] of want) {
    const other = have.get(k);
    if (other === undefined) {
      problems.push(`thiếu ${k}`);
    } else if (other !== sql) {
      problems.push(`khác ${k}`);
    }
  }
  for (const k of have.keys()) {
    if (!want.has(k)) {
      problems.push(`thừa ${k}`);
    }
  }
  return problems;
}
