# Workspace

## Overview

NearMe — a full-stack location-based marketplace for South Africa. pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Wouter + shadcn/ui + TailwindCSS (`@workspace/nearme`)
- **API framework**: Express 5 (`@workspace/api-server`)
- **Database**: PostgreSQL + Drizzle ORM (`@workspace/db`)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec → `@workspace/api-client-react`, `@workspace/api-zod`)
- **Build**: esbuild (CJS bundle)

## Authentication

Custom session-based auth (email + password):
- **Packages**: `bcryptjs`, `express-session`, `connect-pg-simple`
- **Sessions**: Stored in PostgreSQL `sessions` table (created manually via SQL, NOT via `createTableIfMissing` — that fails with esbuild builds)
- **Session type declarations**: `artifacts/api-server/src/types/session.d.ts`
- **Auth routes**: `POST /api/auth/login`, `POST /api/auth/signup`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Auth middleware**: `artifacts/api-server/src/middlewares/auth.ts` — `requireAuth`, `requireRole(...roles)`
- **Frontend**: `AuthContext` at `artifacts/nearme/src/context/auth.tsx`, `AuthModal` component
- **SESSION_SECRET**: Set as environment secret

### Demo accounts
- `admin@nearme.co.za` / `admin123` — ADMIN role
- `provider@nearme.co.za` / `provider123` — PROVIDER role
- `customer@nearme.co.za` / `customer123` — CUSTOMER role

Re-seed with: `pnpm --filter @workspace/scripts run seed-demo-users`

## Role-Based Access

- **CUSTOMER**: browse, view listings/profiles
- **PROVIDER**: + create listings (go to PENDING), access dashboard
- **ADMIN**: + approve/reject listings (go to ACTIVE immediately), admin panel

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed-demo-users` — seed demo accounts

## DB Schema Tables

- `users` — id, name, email, phone, role (CUSTOMER/PROVIDER/ADMIN), password_hash, is_verified
- `sessions` — sid, sess, expire (for express-session/connect-pg-simple)
- `categories` — id, name, slug, vertical, icon, is_active, sort_order, created_at (is_active/sort_order added via raw SQL)
- `listings`, `service_details`, `restaurant_details`, `enquiries`, `reviews`, `event_details`
- `platform_settings` — id, key, value, type, updated_at (key-value store for all admin settings)
- `vertical_configs` — id, key, label, slug, status (ACTIVE/COMING_SOON/HIDDEN), sort_order, show_on_home, show_on_browse
- `locations` — id, province, city, suburb, is_active, sort_order

**CRITICAL**: Never run `pnpm --filter @workspace/db run push` — it will try to drop the manually-created `sessions` table. Always use direct SQL (`psql $DATABASE_URL`) for schema changes.

## Admin Settings

- Route: `/admin/settings` — ADMIN-only settings dashboard with 6 tabs
- API: `/api/admin/settings`, `/api/admin/verticals`, `/api/admin/categories`, `/api/admin/locations`
- Seed: `pnpm --filter @workspace/scripts run seed-admin-settings` (27 settings, 9 verticals, 29 SA locations)
- Categories are filtered by `is_active=true` on all public endpoints (browse, home, stats)
- Admin sees all categories including inactive ones

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/scripts run seed-demo-users` — seed demo accounts
- `pnpm --filter @workspace/scripts run seed-admin-settings` — seed platform settings, verticals, SA locations

## Verticals

- **SERVICES** — live, 24 categories (IDs 1–24)
- **SHOPS_DEALS** — live, 12 categories (IDs 42–53); Takealot-style /shops page
- **RESTAURANTS** — live, 19 categories (IDs 13–18, 67–79); /restaurants page, RestaurantCard component, restaurant_details table, full CRUD
- **PROPERTY** — live, 12 categories (IDs 19–23, 85–91); /property page, PropertyCard component, property_details table, full CRUD
- **PERSONAL** — live, 12 categories (IDs 92–103); /personal page, PersonalCard component, personal_details table, full CRUD; 18+ gated with safety disclaimers
- **JOBS** — live, 15 categories (IDs 104–118); /jobs page, JobCard component, job_details table, full CRUD; 15 seed listings (IDs 126–140)
- **EVENTS** — live, 16 categories (IDs 36–41, 113–124); /events page, EventCard component, event_details table, full CRUD; 15 seed listings (IDs 149–163); expiry = eventDate + 24h
- Others (LEARNING, COMMUNITY) — Coming Soon

### DB Schema Tables (updated)
- `property_details` — listing_id, property_type, bedrooms, bathrooms, rent_or_sale, deposit, furnished, floor_size, parking_available, pet_friendly
- `personal_details` — listing_id, intent, event_date, looking_for, age_range, safety_preference

### Restaurants vertical details
- DB table: `restaurant_details` (listing_id, cuisine, opening_hours, menu_url, booking_url, delivery_options, price_level, dine_in_available, takeaway_available, delivery_available)
- Drizzle schema: `lib/db/src/schema/restaurant_details.ts`
- Backend: `artifacts/api-server/src/routes/listings.ts` — GET /listings/:id includes restaurantDetails, POST /listings inserts restaurantDetails for RESTAURANTS vertical
- Frontend: RestaurantCard component, /restaurants browse page, restaurant-specific form fields in /list, restaurant info section in /listing/:id detail page
- Seeded: 12 restaurant listings across Johannesburg, Cape Town, Durban, Pretoria

### Property vertical details
- DB table: `property_details` (listing_id, property_type, bedrooms, bathrooms, rent_or_sale, deposit, furnished, floor_size, parking_available, pet_friendly)
- Drizzle schema: `lib/db/src/schema/property_details.ts`
- Backend: `artifacts/api-server/src/routes/listings.ts` — GET /listings (PROPERTY vertical), GET /listings/featured, GET /listings/:id all include propertyDetails; POST /listings inserts propertyDetails for PROPERTY vertical
- Frontend: PropertyCard component (`artifacts/nearme/src/components/property-card.tsx`), /property browse page, property-specific form fields in /list, property details section in /listing/:id detail page
- Home tab: PROPERTY tab active, quick chips (Rooms/Apartments/Houses/Student Accommodation/Commercial/Backyard Rooms), "Properties near you" section
- Nav: Property link in desktop nav and mobile menu
- Seeded: 15 property listings across SA (Soweto, Tembisa, Braamfontein, Midrand, Pretoria, JHB CBD, Cape Town, Durban, Sandton, Centurion, Gqeberha, Polokwane, Randburg, Bloemfontein, Limpopo)
- Category IDs: 19=Rooms, 20=Apartments, 21=Houses, 22=Student Accommodation, 23=Commercial Property, 85=Offices, 86=Shops & Retail Space, 87=Shared Accommodation, 88=Backyard Rooms, 89=Townhouses, 90=Land, 91=Agents

### Personal vertical details
- DB table: `personal_details` (listing_id, intent, event_date, looking_for, age_range, safety_preference)
- Drizzle schema: `lib/db/src/schema/personal_details.ts`
- Backend: `artifacts/api-server/src/routes/listings.ts` — GET /listings (PERSONAL vertical), GET /listings/featured, GET /listings/:id all include personalDetails; POST /listings inserts personalDetails for PERSONAL vertical
- Frontend: PersonalCard component (`artifacts/nearme/src/components/personal-card.tsx`), /personal browse page, personal-specific form fields in /list (with 18+ checkbox + agreeAdult state), personal details section in /listing/:id detail page; pricing auto-locked to FREE
- Home tab: PERSONAL tab active (live: true), violet-themed quick chips (Events & Plus-Ones/Activity Partners/Friendship/Dating/Travel Buddies/Gym & Sport), "Social plans near you" section, PersonalCard in featured and recent grids
- Nav: Personal link in desktop nav and mobile menu
- Seeded: 12 personal listings (IDs 114–125) with personal_details (IDs inserted) across Johannesburg, Cape Town, Durban, Pretoria, Midrand, Soweto, Braamfontein, Gqeberha, Beachfront
- Category IDs: 92=Events & Plus-Ones, 93=Activity Partners, 94=Friendship, 95=Dating, 96=Travel Buddies, 97=Gym & Sport Partners, 98=Food Coffee & Drinks, 99=Concerts & Nightlife, 100=Community Meetups, 101=Study Partners, 102=Hobby Groups, 103=New in Town
- Safety: 18+ badge, safety preference overlay on cards, amber safety notice on browse page and listing detail, 18+ checkbox required in form

### Jobs vertical details
- DB table: `job_details` (listing_id, job_type, salary_range, remote_or_onsite, experience_required)
- Drizzle schema: `lib/db/src/schema/job_details.ts`
- Backend: full CRUD, job_details attached to GET /listings and GET /listings/:id; POST sets 30-day expiresAt
- Frontend: JobCard component, /jobs browse page, job-specific form fields in /list (safety checkbox for upfront fees), job details section in listing-detail.tsx
- Seeded: 15 job listings (IDs 126–140) across SA cities

### Events vertical details
- DB table: `event_details` (listing_id, event_date, event_time, venue, free_or_paid, indoor_outdoor, family_friendly, ticket_available, ticket_url, organizer_name, created_at)
- Drizzle schema: `lib/db/src/schema/event_details.ts`
- Backend: full CRUD; event_details attached to GET /listings (EVENTS), GET /listings/featured, GET /listings/:id; POST inserts event_details and sets expiresAt = eventDate + 24h
- Frontend: EventCard component (`artifacts/nearme/src/components/event-card.tsx`), /events browse page (date filter chips, category chips, free/paid/family/indoor-outdoor toggles, sidebar, orange theme), events-specific form section in /list (date, time, venue, organizer, admission, venue type, ticket URL/toggle, family-friendly toggle), events details section in listing-detail.tsx
- Home tab: EVENTS tab active (live: true), orange-themed quick chips (Concerts/Comedy Shows/Markets/Nightlife/Sports/Community Events), "Events near you" / "Upcoming events" sections, EventCard in featured and recent grids
- Nav: Events link in desktop nav and mobile menu
- Seeded: 15 event listings (IDs 149–163) across SA cities with event_details (organizer, venue, dates May–Sep 2026)
- Expiry: EVENTS listings expire at eventDate + 24 hours (hard expiry)
- Category IDs: 36=Concerts, 37=Comedy Shows, 38=Markets, 39=Nightlife, 40=Sports, 41=Community Events, 113=Food & Drink, 114=Church & Faith, 115=Workshops, 116=Networking, 117=Family & Kids, 118=Festivals, 119=Art & Culture, 120=Fitness & Wellness, 121=Charity Events, 122=School & Campus, 123=Business Events, 124=Other Events

## Freshness & Expiry System

All verticals now have explicit lifecycle rules enforced on the backend and surfaced in the dashboard/admin.

### Hard-expiry verticals (status → EXPIRED when expiresAt < NOW())
| Vertical     | Lifespan | Renewal |
|-------------|----------|---------|
| PERSONAL    | 48 hours | Renew button → another 48h |
| JOBS        | 30 days  | Renew button → another 30d |
| SHOPS_DEALS | 30 days  | Renew button → another 30d |
| PROPERTY    | 45 days  | Renew button → another 45d |
| EVENTS      | eventDate + 24h | Auto-expires after event ends |

### Freshness-check verticals (no hard expiry — owner confirms accuracy)
| Vertical    | After 90d: NEEDS_REFRESH | After 120d: hidden from browse |
|-------------|--------------------------|-------------------------------|
| SERVICES    | ✓ | ✓ |
| RESTAURANTS | ✓ | ✓ |

### Background expiry job (`artifacts/api-server/src/jobs/expiry.ts`)
- Runs on server startup and every hour via `setInterval`
- Marks ACTIVE listings with `expiresAt < NOW()` → EXPIRED
- Marks SERVICES/RESTAURANTS with `freshnessConfirmedAt < NOW() - 90d` → NEEDS_REFRESH

### API endpoints added
- `POST /api/listings/:id/renew` — extends expiresAt and sets status back to ACTIVE
- `POST /api/listings/:id/confirm-freshness` — updates freshnessConfirmedAt; if NEEDS_REFRESH → ACTIVE

### Dashboard UX (`artifacts/nearme/src/pages/dashboard.tsx`)
- Per-listing countdown timer (e.g. "12d 3h left", "Expired")
- Callout banners: pending, rejected, expiring-soon (≤3d), needs-refresh
- **Renew** button on expired/expiring hard-expiry listings
- **Still accurate** button on SERVICES/RESTAURANTS when freshnessConfirmedAt ≥ 80 days old
- Summary stat cards including Expired and Needs Refresh counts

### Admin panel (`artifacts/nearme/src/pages/admin.tsx`)
- Four-tab layout: **Pending** / **Expired** / **Needs Refresh** / **Category Review**
- Pending tab: Approve / Reject buttons (unchanged)
- Expired tab: **Renew** (via renewListing) + Suspend buttons
- Needs Refresh tab: **Reactivate** (force ACTIVE) + Suspend buttons
- Category Review tab: shows listings flagged with `needsCategoryReview=true`; admin can Keep / Move to suggested / Reject

### OpenAPI spec
- `Vertical` enum now includes `SHOPS_DEALS` (was accidentally omitted)
- `ListingStatus` enum: PENDING, ACTIVE, SUSPENDED, REJECTED, EXPIRED, NEEDS_REFRESH, PAUSED, RENEWED
- `Listing` schema includes `freshnessConfirmedAt` field
- Two new endpoints: `renewListing`, `confirmListingFreshness`

## Wrong-Category Detection

### Overview
When a provider creates a listing, the backend and frontend both run keyword-based detection to check whether the listing text belongs to a different vertical than selected.

### Detection utility
- `artifacts/nearme/src/utils/detect-category.ts` — frontend version (pure TS)
- `artifacts/api-server/src/utils/detect-category.ts` — backend version (identical logic)
- Function: `detectListingCategory({ title, description, selectedVertical })` → `{ predictedVertical, confidence, matchedKeywords, suggestionMessage }`
- Confidence: `high` = ≥3 keyword matches, `medium` = 2, `low` = 1

### DB columns (added via raw SQL — already applied)
- `listings.needs_category_review` — boolean, default false
- `listings.suggested_vertical` — text, nullable
- `listings.category_review_reason` — text, nullable

### Backend (`POST /listings`)
- Runs detection after parsing body
- If `confidence=high` AND mismatch AND no `confirmCategoryOverride` → returns **422** with `{ error: "category_mismatch", predictedVertical, confidence, matchedKeywords, suggestionMessage }`
- If user confirms override (`confirmCategoryOverride: true`) → saves listing with `needsCategoryReview=true`, `suggestedVertical`, `categoryReviewReason`
- `GET /listings` accepts `needsCategoryReview: boolean` query param to filter flagged listings

### New endpoint
- `POST /api/listings/:id/resolve-category-review` (admin only) — body `{ action: "keep" | "move" | "reject" }`
  - `keep` → clears `needsCategoryReview` flag
  - `move` → updates `vertical` to `suggestedVertical` + clears flag
  - `reject` → sets `status=REJECTED` + clears flag

### Frontend (`artifacts/nearme/src/pages/list.tsx`)
- Debounced detection (800ms) runs on title/description/vertical change
- Shows amber warning card below the listing details card with:
  - Mismatch message and matched keywords
  - "Move to [predicted]" button — switches vertical selector
  - "Keep current category" button — sets `confirmOverride=true`, shows blue confirmation banner
- Backend 422 response also triggers the warning card as fallback

## Location-First Feature

NearMe is location-aware — the app prompts for geolocation on first visit and uses it to show nearest listings first.

### Frontend
- **LocationProvider** (`artifacts/nearme/src/context/location.tsx`) — context that wraps the app, stores coords in localStorage, requests browser geolocation
- **LocationPrompt** (`artifacts/nearme/src/components/location-prompt.tsx`) — first-visit modal with "Use my location" / "Not now" buttons; shown after auth loads
- **`useUserLocation()` hook** — returns `{ coords: { lat, lng } | null, status, requestLocation, clearLocation }`
- All browse pages (browse, shops, restaurants, property, jobs, personal, events, activities) + home.tsx pass `lat` / `lng` from `useUserLocation` to `useGetListings`
- All browse pages include "Nearest first" sort option via `buildSortOptions(BASE_OPTIONS, !!coords)` (from filter-chips.tsx)
- Home page defaults to `sortBy: "nearest"` when location is known
- All 8 card components show `distanceKm` badge (e.g. "1.2 km") when provided

### Backend (`artifacts/api-server/src/routes/listings.ts`)
- Accepts `lat`, `lng`, `radiusKm` query params (via OpenAPI spec + Zod)
- Haversine distance expression: `CASE WHEN lat IS NULL OR lng IS NULL THEN NULL ELSE 6371 * acos(LEAST(1.0, ...)) END` — NULL guard required because PostgreSQL LEAST() ignores NULLs (unlike standard SQL), causing `LEAST(1.0, NULL)` = `1.0` → `acos(1.0)` = 0 → distance 0 for unlisted coords
- `nearest` sort: orders by Haversine expression ASC NULLS LAST
- `radiusKm`: filters to only listings within radius when location provided
- `distanceKm` returned in select (null when no user location or listing has no coords)

### OpenAPI spec
- `GET /listings`: added `lat`, `lng`, `radiusKm` params; `nearest` added to `sortBy` enum
- `Listing` schema: added `distanceKm` (nullable number)

### Seed data
- 176 listings seeded with realistic lat/lng offsets for 15+ SA cities (Joburg, Cape Town, Durban, Pretoria, Sandton, Port Elizabeth, Bloemfontein, Nelspruit, Polokwane, Kimberley, Stellenbosch, George, Paarl, Centurion, Midrand, Ekurhuleni, Soweto, Randburg, Roodepoort, Umhlanga, Ballito, Pietermaritzburg, etc.)
- Coordinates include ±random offset so listings in same city are spread realistically

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
