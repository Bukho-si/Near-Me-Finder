import { pgTable, serial, integer, text, boolean } from "drizzle-orm/pg-core";
import { listingsTable } from "./listings";

export const restaurantDetailsTable = pgTable("restaurant_details", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull().references(() => listingsTable.id, { onDelete: "cascade" }).unique(),
  cuisine: text("cuisine"),
  openingHours: text("opening_hours"),
  menuUrl: text("menu_url"),
  bookingUrl: text("booking_url"),
  deliveryOptions: text("delivery_options"),
  priceLevel: text("price_level").default("R"),
  dineInAvailable: boolean("dine_in_available").default(true),
  takeawayAvailable: boolean("takeaway_available").default(true),
  deliveryAvailable: boolean("delivery_available").default(false),
});

export type RestaurantDetails = typeof restaurantDetailsTable.$inferSelect;
