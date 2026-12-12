import { pgTable, serial, integer, text, boolean } from "drizzle-orm/pg-core";
import { listingsTable } from "./listings";

export const eventDetailsTable = pgTable("event_details", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull().references(() => listingsTable.id, { onDelete: "cascade" }).unique(),
  eventDate: text("event_date").notNull(),
  eventTime: text("event_time"),
  venue: text("venue").notNull(),
  ticketUrl: text("ticket_url"),
  ticketAvailable: boolean("ticket_available").notNull().default(false),
  freeOrPaid: text("free_or_paid").notNull().default("Free"),
  familyFriendly: boolean("family_friendly").notNull().default(false),
  indoorOutdoor: text("indoor_outdoor").notNull().default("Indoor"),
  organizerName: text("organizer_name"),
});

export type EventDetails = typeof eventDetailsTable.$inferSelect;
