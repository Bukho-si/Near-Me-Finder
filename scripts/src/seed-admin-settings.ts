import { db, platformSettingsTable, verticalConfigsTable, locationsTable, categoriesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const DEFAULT_SETTINGS = [
  { key: "platform_name", value: "NearMe", type: "string" },
  { key: "support_email", value: "support@nearme.co.za", type: "string" },
  { key: "support_whatsapp", value: "+27 60 000 0000", type: "string" },
  { key: "default_country", value: "South Africa", type: "string" },
  { key: "default_currency", value: "ZAR", type: "string" },
  { key: "default_vertical", value: "SERVICES", type: "string" },
  { key: "maintenance_mode", value: "false", type: "boolean" },
  { key: "hero_headline", value: "Find trusted services near you.", type: "string" },
  { key: "hero_subtext", value: "Search local services, shops, deals, restaurants, property, jobs, events, and social plans across South Africa.", type: "string" },
  { key: "show_popular_services", value: "true", type: "boolean" },
  { key: "show_recently_listed", value: "true", type: "boolean" },
  { key: "show_trusted_providers", value: "true", type: "boolean" },
  { key: "show_deals_section", value: "true", type: "boolean" },
  { key: "popular_chips", value: "Cleaning,Plumbing,Electrical,Tutoring,Transport", type: "string" },
  { key: "require_approval", value: "true", type: "boolean" },
  { key: "admin_auto_approve", value: "true", type: "boolean" },
  { key: "allow_whatsapp", value: "true", type: "boolean" },
  { key: "require_location", value: "true", type: "boolean" },
  { key: "require_category", value: "true", type: "boolean" },
  { key: "description_min_length", value: "30", type: "number" },
  { key: "max_images", value: "6", type: "number" },
  { key: "allow_promoted_badge", value: "true", type: "boolean" },
  { key: "enable_reports", value: "true", type: "boolean" },
  { key: "enable_reviews", value: "true", type: "boolean" },
  { key: "enable_verified_badges", value: "true", type: "boolean" },
  { key: "auto_hide_reported", value: "false", type: "boolean" },
  { key: "min_rating_display", value: "3.0", type: "number" },
];

const DEFAULT_VERTICALS = [
  { key: "SERVICES", label: "Services", slug: "services", status: "ACTIVE", sortOrder: 1, showOnHome: true, showOnBrowse: true },
  { key: "SHOPS_DEALS", label: "Shops & Deals", slug: "shops-deals", status: "ACTIVE", sortOrder: 2, showOnHome: true, showOnBrowse: true },
  { key: "RESTAURANTS", label: "Restaurants", slug: "restaurants", status: "COMING_SOON", sortOrder: 3, showOnHome: true, showOnBrowse: true },
  { key: "PROPERTY", label: "Property", slug: "property", status: "COMING_SOON", sortOrder: 4, showOnHome: true, showOnBrowse: true },
  { key: "PERSONAL", label: "Personal", slug: "personal", status: "COMING_SOON", sortOrder: 5, showOnHome: true, showOnBrowse: true },
  { key: "JOBS", label: "Jobs", slug: "jobs", status: "COMING_SOON", sortOrder: 6, showOnHome: true, showOnBrowse: true },
  { key: "EVENTS", label: "Events", slug: "events", status: "COMING_SOON", sortOrder: 7, showOnHome: true, showOnBrowse: true },
  { key: "LEARNING", label: "Learning", slug: "learning", status: "COMING_SOON", sortOrder: 8, showOnHome: false, showOnBrowse: false },
  { key: "COMMUNITY", label: "Community", slug: "community", status: "COMING_SOON", sortOrder: 9, showOnHome: false, showOnBrowse: false },
];

const SA_LOCATIONS = [
  // Gauteng
  { province: "Gauteng", city: "Johannesburg", suburb: null, isActive: true, sortOrder: 1 },
  { province: "Gauteng", city: "Soweto", suburb: null, isActive: true, sortOrder: 2 },
  { province: "Gauteng", city: "Pretoria", suburb: null, isActive: true, sortOrder: 3 },
  { province: "Gauteng", city: "Tembisa", suburb: null, isActive: true, sortOrder: 4 },
  { province: "Gauteng", city: "Midrand", suburb: null, isActive: true, sortOrder: 5 },
  { province: "Gauteng", city: "Sandton", suburb: null, isActive: true, sortOrder: 6 },
  { province: "Gauteng", city: "Roodepoort", suburb: null, isActive: true, sortOrder: 7 },
  { province: "Gauteng", city: "Randburg", suburb: null, isActive: true, sortOrder: 8 },
  { province: "Gauteng", city: "Centurion", suburb: null, isActive: true, sortOrder: 9 },
  // Western Cape
  { province: "Western Cape", city: "Cape Town", suburb: null, isActive: true, sortOrder: 10 },
  { province: "Western Cape", city: "Bellville", suburb: null, isActive: true, sortOrder: 11 },
  { province: "Western Cape", city: "Khayelitsha", suburb: null, isActive: true, sortOrder: 12 },
  { province: "Western Cape", city: "Mitchells Plain", suburb: null, isActive: true, sortOrder: 13 },
  { province: "Western Cape", city: "Stellenbosch", suburb: null, isActive: true, sortOrder: 14 },
  // KwaZulu-Natal
  { province: "KwaZulu-Natal", city: "Durban", suburb: null, isActive: true, sortOrder: 15 },
  { province: "KwaZulu-Natal", city: "Umlazi", suburb: null, isActive: true, sortOrder: 16 },
  { province: "KwaZulu-Natal", city: "Pinetown", suburb: null, isActive: true, sortOrder: 17 },
  { province: "KwaZulu-Natal", city: "Pietermaritzburg", suburb: null, isActive: true, sortOrder: 18 },
  { province: "KwaZulu-Natal", city: "Umhlanga", suburb: null, isActive: true, sortOrder: 19 },
  // Eastern Cape
  { province: "Eastern Cape", city: "Gqeberha", suburb: null, isActive: true, sortOrder: 20 },
  { province: "Eastern Cape", city: "East London", suburb: null, isActive: true, sortOrder: 21 },
  { province: "Eastern Cape", city: "Mthatha", suburb: null, isActive: true, sortOrder: 22 },
  // Free State
  { province: "Free State", city: "Bloemfontein", suburb: null, isActive: true, sortOrder: 23 },
  // Limpopo
  { province: "Limpopo", city: "Polokwane", suburb: null, isActive: true, sortOrder: 24 },
  // Mpumalanga
  { province: "Mpumalanga", city: "Mbombela", suburb: null, isActive: true, sortOrder: 25 },
  { province: "Mpumalanga", city: "Witbank", suburb: null, isActive: true, sortOrder: 26 },
  // North West
  { province: "North West", city: "Rustenburg", suburb: null, isActive: true, sortOrder: 27 },
  { province: "North West", city: "Mahikeng", suburb: null, isActive: true, sortOrder: 28 },
  // Northern Cape
  { province: "Northern Cape", city: "Kimberley", suburb: null, isActive: true, sortOrder: 29 },
];

async function seedAdminSettings() {
  console.log("Seeding admin settings...");

  // Platform settings
  for (const setting of DEFAULT_SETTINGS) {
    const existing = await db.select().from(platformSettingsTable).where(eq(platformSettingsTable.key, setting.key));
    if (existing.length === 0) {
      await db.insert(platformSettingsTable).values(setting);
      console.log(`  Created setting: ${setting.key}`);
    } else {
      console.log(`  Skipped (exists): ${setting.key}`);
    }
  }

  // Vertical configs
  for (const vc of DEFAULT_VERTICALS) {
    const existing = await db.select().from(verticalConfigsTable).where(eq(verticalConfigsTable.key, vc.key));
    if (existing.length === 0) {
      await db.insert(verticalConfigsTable).values(vc);
      console.log(`  Created vertical: ${vc.key}`);
    } else {
      console.log(`  Skipped (exists): ${vc.key}`);
    }
  }

  // Locations
  const existingLocations = await db.select({ count: sql<number>`count(*)` }).from(locationsTable);
  if (Number(existingLocations[0]?.count) === 0) {
    await db.insert(locationsTable).values(SA_LOCATIONS);
    console.log(`  Created ${SA_LOCATIONS.length} SA locations`);
  } else {
    console.log(`  Skipped locations (already seeded)`);
  }

  // Update category sort orders if needed
  await db.execute(sql`
    UPDATE categories SET sort_order = id WHERE sort_order = 0
  `);
  console.log("  Updated category sort orders");

  console.log("Done.");
  process.exit(0);
}

seedAdminSettings().catch(err => {
  console.error(err);
  process.exit(1);
});
