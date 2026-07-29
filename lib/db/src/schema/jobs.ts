import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const jobsTable = pgTable("jobs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  description: text("description"),
  url: text("url").notNull(),
  sourceType: text("source_type").notNull().default("other"),
  sourceName: text("source_name"),
  location: text("location"),
  salaryRange: text("salary_range"),
  postedAt: text("posted_at"),
  matchScore: integer("match_score"),
  matchReason: text("match_reason"),
  status: text("status").notNull().default("new"),
  scrapedAt: timestamp("scraped_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertJobSchema = createInsertSchema(jobsTable).omit({
  id: true,
  scrapedAt: true,
});

export type InsertJob = z.infer<typeof insertJobSchema>;
export type Job = typeof jobsTable.$inferSelect;
