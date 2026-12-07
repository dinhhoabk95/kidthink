import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  unique,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { childProfiles } from "./child.ts";
import { idPk, timestampMs, timestamps } from "./columns.ts";

export type ChildProgramSourceType = "static" | "user_program";

export type ChildActivityProgressStatus =
  | "not_started"
  | "in_progress"
  | "completed";

export const childProgramPlans = sqliteTable(
  "child_program_plans",
  {
    id: idPk(),
    childId: integer("child_id")
      .notNull()
      .references(() => childProfiles.id, { onDelete: "cascade" }),
    sourceType: text("source_type")
      .$type<ChildProgramSourceType>()
      .notNull()
      .default("static"),
    programKey: text("program_key"),
    userProgramId: integer("user_program_id"),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("uq_child_program_plans_child_active")
      .on(table.childId)
      .where(sql`${table.isActive} = 1`),
    index("idx_child_program_plans_child_id").on(table.childId),
    index("idx_child_program_plans_program_key")
      .on(table.programKey)
      .where(sql`${table.programKey} IS NOT NULL`),
  ]
);

export const childActivityProgress = sqliteTable(
  "child_activity_progress",
  {
    id: idPk(),
    childId: integer("child_id")
      .notNull()
      .references(() => childProfiles.id, { onDelete: "cascade" }),
    unitKey: text("unit_key").notNull(),
    activityKey: text("activity_key").notNull(),
    status: text("status")
      .$type<ChildActivityProgressStatus>()
      .notNull()
      .default("not_started"),
    completedCount: integer("completed_count").notNull().default(0),
    lastPlayedAt: timestampMs("last_played_at"),
    ...timestamps(),
  },
  (table) => [
    unique("uq_child_activity_progress_child_unit_activity").on(
      table.childId,
      table.unitKey,
      table.activityKey
    ),
    index("idx_child_activity_progress_child_id").on(table.childId),
    index("idx_child_activity_progress_child_unit").on(
      table.childId,
      table.unitKey
    ),
  ]
);
