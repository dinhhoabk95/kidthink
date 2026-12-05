import {
  index,
  integer,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core";
import { childProfiles } from "./child.ts";
import { idPk, timestampMs, timestamps } from "./columns.ts";

export type MilestoneObservationStatus =
  | "not_yet"
  | "emerging"
  | "developing"
  | "consistent";

export const milestoneObservations = sqliteTable(
  "milestone_observations",
  {
    id: idPk(),
    childProfileId: integer("child_profile_id")
      .notNull()
      .references(() => childProfiles.id, { onDelete: "cascade" }),
    skillKey: text("skill_key").notNull(),
    referenceAgeProfile: text("reference_age_profile").notNull(),
    status: text("status").notNull(),
    observedAt: timestampMs("observed_at").notNull(),
    note: text("note"),
    ...timestamps(),
  },
  (table) => [
    unique("milestone_observations_child_skill_unique").on(
      table.childProfileId,
      table.skillKey
    ),
    index("idx_milestone_observations_child_id").on(table.childProfileId),
  ]
);
