import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import { describe, expect, it } from "vitest";
import {
  createMindKidManagerAuth,
  createMindKidUserAuth,
  InMemoryAuthKeyspace,
} from "#src/index";

/** Mock DB: các test này chỉ khởi tạo auth, không bao giờ chạm truy vấn thật. */
const noopExecutors = {
  get: () => Promise.resolve([]),
  all: () => Promise.resolve([]),
  run: () => Promise.resolve({ changes: 0, lastInsertRowid: 0 }),
};

const dummyCols = {
  id: text("id").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
};

describe("Better Auth Dual-Instance Initialization (BR-AUT-39, BR-AUT-45)", () => {
  it("initializes both userAuth and managerAuth with twoFactor and passkey plugins without conflict", () => {
    const mockDb = drizzle(noopExecutors);
    const keyspace = new InMemoryAuthKeyspace();
    const rootSecret = "0123456789abcdef0123456789abcdef";

    const userAuth = createMindKidUserAuth({
      db: mockDb,
      schema: {
        users: sqliteTable("users", dummyCols),
        userAccounts: sqliteTable("user_accounts", dummyCols),
        userSessions: sqliteTable("user_sessions", dummyCols),
        userVerifications: sqliteTable("user_verifications", dummyCols),
        userTwoFactors: sqliteTable("user_two_factors", dummyCols),
        userPasskeys: sqliteTable("user_passkeys", dummyCols),
      },
      keyspace,
      rootSecret,
      siteUrl: "http://localhost:3000",
      trustedOrigins: ["http://localhost:3000"],
      isProduction: false,
    });

    const managerAuth = createMindKidManagerAuth({
      db: mockDb,
      schema: {
        managers: sqliteTable("managers", dummyCols),
        managerAccounts: sqliteTable("manager_accounts", dummyCols),
        managerSessions: sqliteTable("manager_sessions", dummyCols),
        managerVerifications: sqliteTable("manager_verifications", dummyCols),
        managerTwoFactors: sqliteTable("manager_two_factors", dummyCols),
        managerPasskeys: sqliteTable("manager_passkeys", dummyCols),
      },
      keyspace,
      rootSecret,
      siteUrl: "http://localhost:3000",
      trustedOrigins: ["http://localhost:3000", "http://localhost:3001"],
      isProduction: false,
    });

    expect(userAuth.options.basePath).toBe("/api/auth/users");
    expect(managerAuth.options.basePath).toBe("/api/auth/managers");
    expect(userAuth.options.advanced?.cookiePrefix).toBe("mindkid-user");
    expect(managerAuth.options.advanced?.cookiePrefix).toBe("mindkid-manager");
    expect(managerAuth.options.emailAndPassword?.disableSignUp).toBe(true);
    expect("socialProviders" in managerAuth.options).toBe(false);
  });
});
