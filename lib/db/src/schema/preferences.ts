import { pgTable, text, serial, boolean, timestamp } from "drizzle-orm/pg-core";

export const userPreferencesTable = pgTable("user_preferences", {
  id: serial("id").primaryKey(),
  jobTitle: text("job_title").default(""),
  location: text("location").default(""),
  openToRemote: boolean("open_to_remote").default(true),
  companyType: text("company_type").default("any"),        // startup | scaleup | enterprise | any
  companySize: text("company_size").default("any"),         // small | medium | large | any
  experienceLevel: text("experience_level").default("any"), // junior | mid | senior | any
  additionalKeywords: text("additional_keywords").default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type UserPreferences = typeof userPreferencesTable.$inferSelect;
