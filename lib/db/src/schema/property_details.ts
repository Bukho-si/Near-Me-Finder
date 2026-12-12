import { pgTable, serial, integer, text, boolean } from "drizzle-orm/pg-core";
import { listingsTable } from "./listings";

export const propertyDetailsTable = pgTable("property_details", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull().references(() => listingsTable.id, { onDelete: "cascade" }).unique(),
  propertyType: text("property_type"),
  bedrooms: integer("bedrooms"),
  bathrooms: integer("bathrooms"),
  rentOrSale: text("rent_or_sale").default("RENT"),
  deposit: text("deposit"),
  furnished: boolean("furnished").default(false),
  floorSize: text("floor_size"),
  parkingAvailable: boolean("parking_available").default(false),
  petFriendly: boolean("pet_friendly").default(false),
});

export type PropertyDetails = typeof propertyDetailsTable.$inferSelect;
