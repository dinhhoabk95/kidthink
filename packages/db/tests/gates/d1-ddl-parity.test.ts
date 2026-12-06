import fs from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import { loadSquashedMigrationStatements } from "#src/drivers/sqlite-migration-runner";
import {
  diffSchemas,
  findD1RejectedStatements,
  schemaOf,
  splitStatements,
} from "./d1-ddl-parity.ts";

const CORE_DDL = repoPath(".d1-ddl", "core.sql");
const FORBIDDEN_FIXTURE = repoPath(
  "packages",
  "db",
  "tests",
  "gates",
  "fixtures",
  "d1-forbidden.sql"
);

describe("BR-DEP-18 — lược đồ D1 trùng SQLite local", () => {
  const generated = `${loadSquashedMigrationStatements().join("\n\n")}\n`;

  it(".d1-ddl/core.sql đã commit trùng byte với bản sinh lại từ migration", () => {
    expect(fs.readFileSync(CORE_DDL, "utf8")).toBe(generated);
  });

  it("áp core.sql vào SQLite :memory: cho đúng lược đồ local dựng", () => {
    const local = schemaOf(loadSquashedMigrationStatements());
    const d1 = schemaOf(splitStatements(fs.readFileSync(CORE_DDL, "utf8")));
    expect(local.length).toBeGreaterThan(0);
    expect(diffSchemas(local, d1)).toEqual([]);
  });

  it("core.sql không chứa câu lệnh D1 từ chối", () => {
    expect(findD1RejectedStatements(generated)).toEqual([]);
  });

  it("ca âm: fixture có BEGIN/PRAGMA/COMMIT bị bắt", () => {
    const bad = findD1RejectedStatements(
      fs.readFileSync(FORBIDDEN_FIXTURE, "utf8")
    );
    expect(bad).toHaveLength(3);
  });

  it("ca âm: lược đồ thiếu một bảng bị bắt", () => {
    const local = schemaOf(loadSquashedMigrationStatements());
    const drifted = schemaOf(
      loadSquashedMigrationStatements().filter(
        (stmt) => !stmt.includes("`ai_credit_balance`")
      )
    );
    expect(diffSchemas(local, drifted).length).toBeGreaterThan(0);
  });
});
