import { pgTable, serial, integer, text } from "drizzle-orm/pg-core";
import { listingsTable } from "./listings";

export const activityDetailsTable = pgTable("activity_details", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull().references(() => listingsTable.id, { onDelete: "cascade" }).unique(),
  activityType: text("activity_type"),
  skillLevel: text("skill_level").notNull().default("All levels"),
  schedule: text("schedule"),
  freeOrPaid: text("free_or_paid").notNull().default("Free"),
  indoorOutdoor: text("indoor_outdoor").notNull().default("Outdoor"),
  groupOrSolo: text("group_or_solo").notNull().default("Group"),
  equipmentNeeded: text("equipment_needed"),
  organizerName: text("organizer_name"),
  contactMethod: text("contact_method"),
});

export type ActivityDetails = typeof activityDetailsTable.$inferSelect;
