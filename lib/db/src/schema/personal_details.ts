import { pgTable, serial, integer, text } from "drizzle-orm/pg-core";
import { listingsTable } from "./listings";

export const personalDetailsTable = pgTable("personal_details", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull().references(() => listingsTable.id, { onDelete: "cascade" }).unique(),
  intent: text("intent"),
  eventDate: text("event_date"),
  lookingFor: text("looking_for"),
  ageRange: text("age_range"),
  safetyPreference: text("safety_preference").default("Public meetup"),
});

export type PersonalDetails = typeof personalDetailsTable.$inferSelect;
