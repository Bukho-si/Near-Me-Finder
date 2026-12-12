import { pgTable, serial, integer, text } from "drizzle-orm/pg-core";
import { listingsTable } from "./listings";

export const serviceDetailsTable = pgTable("service_details", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull().references(() => listingsTable.id, { onDelete: "cascade" }).unique(),
  yearsExperience: text("years_experience"),
  availability: text("availability"),
  serviceArea: text("service_area"),
});

export type ServiceDetails = typeof serviceDetailsTable.$inferSelect;
