import { pgTable, serial, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const verticalConfigsTable = pgTable("vertical_configs", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  slug: text("slug").notNull().unique(),
  status: text("status").notNull().default("COMING_SOON"),
  sortOrder: integer("sort_order").notNull().default(0),
  showOnHome: boolean("show_on_home").notNull().default(true),
  showOnBrowse: boolean("show_on_browse").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertVerticalConfigSchema = createInsertSchema(verticalConfigsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertVerticalConfig = z.infer<typeof insertVerticalConfigSchema>;
export type VerticalConfig = typeof verticalConfigsTable.$inferSelect;
