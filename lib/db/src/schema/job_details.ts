import { pgTable, serial, integer, text } from "drizzle-orm/pg-core";
import { listingsTable } from "./listings";

export const jobDetailsTable = pgTable("job_details", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull().references(() => listingsTable.id, { onDelete: "cascade" }).unique(),
  jobType: text("job_type"),
  salaryRange: text("salary_range"),
  remoteOrOnsite: text("remote_or_onsite").default("Onsite"),
  experienceRequired: text("experience_required"),
});

export type JobDetails = typeof jobDetailsTable.$inferSelect;
