import {
  pgTable, serial, text, timestamp, pgEnum,
  integer, numeric, boolean, doublePrecision
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { categoriesTable } from "./categories";

export const priceTypeEnum = pgEnum("price_type", ["FIXED", "FROM", "QUOTE", "FREE", "CONTACT"]);
export const listingStatusEnum = pgEnum("listing_status", ["PENDING", "ACTIVE", "SUSPENDED", "REJECTED", "EXPIRED", "NEEDS_REFRESH", "PAUSED", "RENEWED"]);

export const listingsTable = pgTable("listings", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  vertical: text("vertical").notNull(),
  categoryId: integer("category_id").notNull().references(() => categoriesTable.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  province: text("province").notNull(),
  city: text("city").notNull(),
  suburb: text("suburb").notNull(),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  priceType: priceTypeEnum("price_type").notNull().default("QUOTE"),
  priceAmount: numeric("price_amount", { precision: 10, scale: 2 }),
  whatsappNumber: text("whatsapp_number").notNull(),
  status: listingStatusEnum("status").notNull().default("PENDING"),
  isPromoted: boolean("is_promoted").notNull().default(false),
  ratingAverage: numeric("rating_average", { precision: 3, scale: 2 }).notNull().default("0"),
  reviewCount: integer("review_count").notNull().default(0),
  expiresAt: timestamp("expires_at"),
  expiredAt: timestamp("expired_at"),
  freshnessConfirmedAt: timestamp("freshness_confirmed_at"),
  needsCategoryReview: boolean("needs_category_review").notNull().default(false),
  suggestedVertical: text("suggested_vertical"),
  categoryReviewReason: text("category_review_reason"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertListingSchema = createInsertSchema(listingsTable).omit({ id: true, createdAt: true, updatedAt: true, ratingAverage: true, reviewCount: true });
export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listingsTable.$inferSelect;
