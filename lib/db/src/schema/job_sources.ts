import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const jobSourcesTable = pgTable("job_sources", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertJobSourceSchema = createInsertSchema(jobSourcesTable).omit({
  id: true,
  createdAt: true,
});

export type InsertJobSource = z.infer<typeof insertJobSourceSchema>;
export type JobSource = typeof jobSourcesTable.$inferSelect;
