import { Router } from "express";
import { db, listingsTable, categoriesTable, usersTable, serviceDetailsTable, restaurantDetailsTable, propertyDetailsTable, personalDetailsTable, jobDetailsTable, eventDetailsTable, activityDetailsTable, reviewsTable } from "@workspace/db";
import { eq, and, ilike, gte, lte, sql, desc, asc, inArray, or, lt, isNotNull, isNull } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";
import {
  GetListingsQueryParams,
  CreateListingBody,
  UpdateListingBody,
  UpdateListingStatusBody,
  GetFeaturedListingsQueryParams,
  GetListingParams,
  UpdateListingParams,
  DeleteListingParams,
  UpdateListingStatusParams,
  ResolveListingCategoryReviewBody,
} from "@workspace/api-zod";
import { detectListingCategory, VERTICAL_LABELS } from "../utils/detect-category";

const router = Router();

// GET /listings - browse with filters
router.get("/listings", async (req, res) => {
  const parsed = GetListingsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid query params" });
  }

  const {
    vertical, categoryId, province, city, suburb,
    priceType, minRating, search, status, isPromoted,
    sortBy, verifiedOnly, minPrice, maxPrice,
    lat, lng, radiusKm, needsCategoryReview,
    limit = 20, offset = 0
  } = parsed.data;

  const hasLocation = lat !== undefined && lng !== undefined;

  // Haversine distance expression (km)
  // Haversine: NULL-guarded (PostgreSQL LEAST ignores NULLs, so we use CASE)
  const haversineExpr = hasLocation
    ? sql<number>`CASE WHEN ${listingsTable.latitude} IS NULL OR ${listingsTable.longitude} IS NULL THEN NULL ELSE 6371.0 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(${listingsTable.latitude})) * cos(radians(${listingsTable.longitude}) - radians(${lng})) + sin(radians(${lat})) * sin(radians(${listingsTable.latitude})))) END`
    : sql<null>`NULL::double precision`;

  const conditions = [];
  if (vertical) conditions.push(eq(listingsTable.vertical, vertical));
  if (categoryId) conditions.push(eq(listingsTable.categoryId, categoryId));
  if (province) conditions.push(ilike(listingsTable.province, `%${province}%`));
  if (city) conditions.push(ilike(listingsTable.city, `%${city}%`));
  if (suburb) conditions.push(ilike(listingsTable.suburb, `%${suburb}%`));
  if (priceType) conditions.push(eq(listingsTable.priceType, priceType));
  if (minRating) conditions.push(gte(listingsTable.ratingAverage, String(minRating)));
  if (search) conditions.push(ilike(listingsTable.title, `%${search}%`));
  if (status) conditions.push(eq(listingsTable.status, status));
  else conditions.push(eq(listingsTable.status, "ACTIVE"));

  // Exclude listings whose expiresAt has passed (applies to PERSONAL/JOBS/SHOPS_DEALS/PROPERTY)
  if (!status || status === "ACTIVE") {
    conditions.push(
      sql`(${listingsTable.expiresAt} IS NULL OR ${listingsTable.expiresAt} > NOW())`
    );
  }

  if (needsCategoryReview !== undefined) conditions.push(eq(listingsTable.needsCategoryReview, needsCategoryReview));
  if (isPromoted !== undefined) conditions.push(eq(listingsTable.isPromoted, isPromoted));
  if (verifiedOnly) conditions.push(eq(usersTable.isVerified, true));
  if (minPrice !== undefined) conditions.push(sql`${listingsTable.priceAmount}::numeric >= ${minPrice}`);
  if (maxPrice !== undefined) conditions.push(sql`${listingsTable.priceAmount}::numeric <= ${maxPrice}`);

  // Radius filter: only include listings within radiusKm when location provided
  if (hasLocation && radiusKm !== undefined) {
    conditions.push(
      sql`${listingsTable.latitude} IS NOT NULL AND ${listingsTable.longitude} IS NOT NULL AND 6371.0 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(${listingsTable.latitude})) * cos(radians(${listingsTable.longitude}) - radians(${lng})) + sin(radians(${lat})) * sin(radians(${listingsTable.latitude})))) <= ${radiusKm}`
    );
  }

  const nearestOrderExpr = hasLocation
    ? sql`CASE WHEN ${listingsTable.latitude} IS NULL OR ${listingsTable.longitude} IS NULL THEN NULL ELSE 6371.0 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(${listingsTable.latitude})) * cos(radians(${listingsTable.longitude}) - radians(${lng})) + sin(radians(${lat})) * sin(radians(${listingsTable.latitude})))) END ASC NULLS LAST`
    : sql`${listingsTable.isPromoted} DESC, ${listingsTable.ratingAverage} DESC`;

  const orderClause =
    sortBy === "newest"       ? [desc(listingsTable.createdAt)]
    : sortBy === "rating"     ? [desc(listingsTable.ratingAverage), desc(listingsTable.createdAt)]
    : sortBy === "price_asc"  ? [sql`${listingsTable.priceAmount}::numeric ASC NULLS LAST`, desc(listingsTable.createdAt)]
    : sortBy === "price_desc" ? [sql`${listingsTable.priceAmount}::numeric DESC NULLS LAST`]
    : sortBy === "expiring_soon" ? [sql`${listingsTable.expiresAt} ASC NULLS LAST`]
    : sortBy === "nearest"    ? [nearestOrderExpr]
    : [desc(listingsTable.isPromoted), desc(listingsTable.ratingAverage), desc(listingsTable.createdAt)];

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [listings, [{ count }]] = await Promise.all([
    db
      .select({
        id: listingsTable.id,
        ownerId: listingsTable.ownerId,
        ownerName: usersTable.name,
        ownerEmail: usersTable.email,
        vertical: listingsTable.vertical,
        categoryId: listingsTable.categoryId,
        categoryName: categoriesTable.name,
        categoryIcon: categoriesTable.icon,
        title: listingsTable.title,
        description: listingsTable.description,
        province: listingsTable.province,
        city: listingsTable.city,
        suburb: listingsTable.suburb,
        latitude: listingsTable.latitude,
        longitude: listingsTable.longitude,
        priceType: listingsTable.priceType,
        priceAmount: listingsTable.priceAmount,
        whatsappNumber: listingsTable.whatsappNumber,
        status: listingsTable.status,
        isPromoted: listingsTable.isPromoted,
        ownerIsVerified: usersTable.isVerified,
        ratingAverage: listingsTable.ratingAverage,
        reviewCount: listingsTable.reviewCount,
        createdAt: listingsTable.createdAt,
        updatedAt: listingsTable.updatedAt,
        expiresAt: listingsTable.expiresAt,
        expiredAt: listingsTable.expiredAt,
        freshnessConfirmedAt: listingsTable.freshnessConfirmedAt,
        needsCategoryReview: listingsTable.needsCategoryReview,
        suggestedVertical: listingsTable.suggestedVertical,
        categoryReviewReason: listingsTable.categoryReviewReason,
        distanceKm: haversineExpr,
      })
      .from(listingsTable)
      .leftJoin(usersTable, eq(listingsTable.ownerId, usersTable.id))
      .leftJoin(categoriesTable, eq(listingsTable.categoryId, categoriesTable.id))
      .where(where)
      .orderBy(...orderClause)
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(listingsTable).where(where),
  ]);

  // Attach vertical-specific details
  let listingsOut: any[] = listings;
  if (listings.length > 0) {
    const ids = listings.map(l => l.id);
    if (vertical === "RESTAURANTS") {
      const details = await db.select().from(restaurantDetailsTable).where(inArray(restaurantDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      listingsOut = listings.map(l => ({ ...l, restaurantDetails: detailsMap[l.id] ?? null }));
    } else if (vertical === "PROPERTY") {
      const details = await db.select().from(propertyDetailsTable).where(inArray(propertyDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      listingsOut = listings.map(l => ({ ...l, propertyDetails: detailsMap[l.id] ?? null }));
    } else if (vertical === "PERSONAL") {
      const details = await db.select().from(personalDetailsTable).where(inArray(personalDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      listingsOut = listings.map(l => ({ ...l, personalDetails: detailsMap[l.id] ?? null }));
    } else if (vertical === "JOBS") {
      const details = await db.select().from(jobDetailsTable).where(inArray(jobDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      listingsOut = listings.map(l => ({ ...l, jobDetails: detailsMap[l.id] ?? null }));
    } else if (vertical === "EVENTS") {
      const details = await db.select().from(eventDetailsTable).where(inArray(eventDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      listingsOut = listings.map(l => ({ ...l, eventDetails: detailsMap[l.id] ?? null }));
    } else if (vertical === "SPORTS_ACTIVITIES") {
      const details = await db.select().from(activityDetailsTable).where(inArray(activityDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      listingsOut = listings.map(l => ({ ...l, activityDetails: detailsMap[l.id] ?? null }));
    }
  }

  return res.json({ listings: listingsOut, total: count, limit, offset });
});

// GET /listings/featured
router.get("/listings/featured", async (req, res) => {
  const parsed = GetFeaturedListingsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid query params" });
  }

  const { vertical, limit = 8 } = parsed.data;

  const conditions = [
    eq(listingsTable.status, "ACTIVE"),
    // Exclude listings whose expiresAt has passed
    sql`(${listingsTable.expiresAt} IS NULL OR ${listingsTable.expiresAt} > NOW())`,
  ];
  if (vertical) conditions.push(eq(listingsTable.vertical, vertical));

  const listings = await db
    .select({
      id: listingsTable.id,
      ownerId: listingsTable.ownerId,
      ownerName: usersTable.name,
      ownerEmail: usersTable.email,
      vertical: listingsTable.vertical,
      categoryId: listingsTable.categoryId,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      title: listingsTable.title,
      description: listingsTable.description,
      province: listingsTable.province,
      city: listingsTable.city,
      suburb: listingsTable.suburb,
      latitude: listingsTable.latitude,
      longitude: listingsTable.longitude,
      priceType: listingsTable.priceType,
      priceAmount: listingsTable.priceAmount,
      whatsappNumber: listingsTable.whatsappNumber,
      status: listingsTable.status,
      isPromoted: listingsTable.isPromoted,
      ownerIsVerified: usersTable.isVerified,
      ratingAverage: listingsTable.ratingAverage,
      reviewCount: listingsTable.reviewCount,
      createdAt: listingsTable.createdAt,
      updatedAt: listingsTable.updatedAt,
      expiresAt: listingsTable.expiresAt,
      expiredAt: listingsTable.expiredAt,
      freshnessConfirmedAt: listingsTable.freshnessConfirmedAt,
    })
    .from(listingsTable)
    .leftJoin(usersTable, eq(listingsTable.ownerId, usersTable.id))
    .leftJoin(categoriesTable, eq(listingsTable.categoryId, categoriesTable.id))
    .where(and(...conditions))
    .orderBy(desc(listingsTable.isPromoted), desc(listingsTable.ratingAverage))
    .limit(limit);

  // Attach vertical-specific details for featured
  if (listings.length > 0) {
    const ids = listings.map(l => l.id);
    if (vertical === "RESTAURANTS") {
      const details = await db.select().from(restaurantDetailsTable).where(inArray(restaurantDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      return res.json(listings.map(l => ({ ...l, restaurantDetails: detailsMap[l.id] ?? null })));
    }
    if (vertical === "PROPERTY") {
      const details = await db.select().from(propertyDetailsTable).where(inArray(propertyDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      return res.json(listings.map(l => ({ ...l, propertyDetails: detailsMap[l.id] ?? null })));
    }
    if (vertical === "PERSONAL") {
      const details = await db.select().from(personalDetailsTable).where(inArray(personalDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      return res.json(listings.map(l => ({ ...l, personalDetails: detailsMap[l.id] ?? null })));
    }
    if (vertical === "JOBS") {
      const details = await db.select().from(jobDetailsTable).where(inArray(jobDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      return res.json(listings.map(l => ({ ...l, jobDetails: detailsMap[l.id] ?? null })));
    }
    if (vertical === "EVENTS") {
      const details = await db.select().from(eventDetailsTable).where(inArray(eventDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      return res.json(listings.map(l => ({ ...l, eventDetails: detailsMap[l.id] ?? null })));
    }
    if (vertical === "SPORTS_ACTIVITIES") {
      const details = await db.select().from(activityDetailsTable).where(inArray(activityDetailsTable.listingId, ids));
      const detailsMap = Object.fromEntries(details.map(d => [d.listingId, d]));
      return res.json(listings.map(l => ({ ...l, activityDetails: detailsMap[l.id] ?? null })));
    }
  }

  return res.json(listings);
});

// GET /listings/:id
router.get("/listings/:id", async (req, res) => {
  const parsed = GetListingParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  const [listing] = await db
    .select({
      id: listingsTable.id,
      ownerId: listingsTable.ownerId,
      ownerName: usersTable.name,
      ownerEmail: usersTable.email,
      vertical: listingsTable.vertical,
      categoryId: listingsTable.categoryId,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      title: listingsTable.title,
      description: listingsTable.description,
      province: listingsTable.province,
      city: listingsTable.city,
      suburb: listingsTable.suburb,
      latitude: listingsTable.latitude,
      longitude: listingsTable.longitude,
      priceType: listingsTable.priceType,
      priceAmount: listingsTable.priceAmount,
      whatsappNumber: listingsTable.whatsappNumber,
      status: listingsTable.status,
      isPromoted: listingsTable.isPromoted,
      ownerIsVerified: usersTable.isVerified,
      ratingAverage: listingsTable.ratingAverage,
      reviewCount: listingsTable.reviewCount,
      createdAt: listingsTable.createdAt,
      updatedAt: listingsTable.updatedAt,
      expiresAt: listingsTable.expiresAt,
      expiredAt: listingsTable.expiredAt,
      freshnessConfirmedAt: listingsTable.freshnessConfirmedAt,
    })
    .from(listingsTable)
    .leftJoin(usersTable, eq(listingsTable.ownerId, usersTable.id))
    .leftJoin(categoriesTable, eq(listingsTable.categoryId, categoriesTable.id))
    .where(eq(listingsTable.id, parsed.data.id));

  if (!listing) return res.status(404).json({ error: "Not found" });

  const [[serviceDetails], [restaurantDetails], [propertyDetails], [personalDetails], [jobDetails], [eventDetails], [activityDetails], recentReviews] = await Promise.all([
    db.select().from(serviceDetailsTable).where(eq(serviceDetailsTable.listingId, listing.id)),
    db.select().from(restaurantDetailsTable).where(eq(restaurantDetailsTable.listingId, listing.id)),
    db.select().from(propertyDetailsTable).where(eq(propertyDetailsTable.listingId, listing.id)),
    db.select().from(personalDetailsTable).where(eq(personalDetailsTable.listingId, listing.id)),
    db.select().from(jobDetailsTable).where(eq(jobDetailsTable.listingId, listing.id)),
    db.select().from(eventDetailsTable).where(eq(eventDetailsTable.listingId, listing.id)),
    db.select().from(activityDetailsTable).where(eq(activityDetailsTable.listingId, listing.id)),
    db.select().from(reviewsTable).where(eq(reviewsTable.listingId, listing.id)).orderBy(desc(reviewsTable.createdAt)).limit(5),
  ]);

  return res.json({
    ...listing,
    serviceDetails: serviceDetails ?? null,
    restaurantDetails: restaurantDetails ?? null,
    propertyDetails: propertyDetails ?? null,
    personalDetails: personalDetails ?? null,
    jobDetails: jobDetails ?? null,
    eventDetails: eventDetails ?? null,
    activityDetails: activityDetails ?? null,
    recentReviews,
  });
});

// POST /listings
router.post("/listings", requireAuth, requireRole("PROVIDER", "ADMIN"), async (req, res) => {
  const parsed = CreateListingBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error });

  // Category mismatch detection
  const { confirmCategoryOverride, ...parsedRest } = parsed.data as typeof parsed.data & { confirmCategoryOverride?: boolean };
  const detection = detectListingCategory({
    title: parsedRest.title,
    description: parsedRest.description,
    selectedVertical: parsedRest.vertical,
  });

  if (
    detection.predictedVertical &&
    detection.confidence === "high" &&
    detection.predictedVertical !== parsedRest.vertical &&
    !confirmCategoryOverride
  ) {
    return res.status(422).json({
      error: "category_mismatch",
      predictedVertical: detection.predictedVertical,
      confidence: detection.confidence,
      matchedKeywords: detection.matchedKeywords,
      suggestionMessage: detection.suggestionMessage,
    });
  }

  const { serviceDetails: svcInput, restaurantDetails: restInput, propertyDetails: propInput, personalDetails: personalInput, jobDetails: jobInput, eventDetails: evtInput, activityDetails: actInput, ...listingData } = parsedRest as typeof parsedRest & {
    serviceDetails?: { yearsExperience?: string; availability?: string; serviceArea?: string };
    restaurantDetails?: { cuisine?: string; openingHours?: string; menuUrl?: string; bookingUrl?: string; deliveryOptions?: string; priceLevel?: string; dineInAvailable?: boolean; takeawayAvailable?: boolean; deliveryAvailable?: boolean };
    propertyDetails?: { propertyType?: string; bedrooms?: number; bathrooms?: number; rentOrSale?: string; deposit?: string; furnished?: boolean; floorSize?: string; parkingAvailable?: boolean; petFriendly?: boolean };
    personalDetails?: { intent?: string; eventDate?: string; lookingFor?: string; ageRange?: string; safetyPreference?: string };
    jobDetails?: { jobType?: string; salaryRange?: string; remoteOrOnsite?: string; experienceRequired?: string };
    eventDetails?: { eventDate?: string; eventTime?: string; venue?: string; ticketUrl?: string; ticketAvailable?: boolean; freeOrPaid?: string; familyFriendly?: boolean; indoorOutdoor?: string; organizerName?: string };
    activityDetails?: { activityType?: string; skillLevel?: string; schedule?: string; freeOrPaid?: string; indoorOutdoor?: string; groupOrSolo?: string; equipmentNeeded?: string; organizerName?: string; contactMethod?: string };
  };

  const hasMismatch =
    detection.predictedVertical !== null &&
    detection.predictedVertical !== parsedRest.vertical &&
    detection.confidence !== "none";

  const categoryReviewReason = hasMismatch && detection.predictedVertical
    ? `Detected as ${VERTICAL_LABELS[detection.predictedVertical]} (${detection.confidence} confidence, keywords: ${detection.matchedKeywords.slice(0, 5).join(", ")})`
    : undefined;

  const ownerId = req.session.userId!;
  const isAdmin = req.session.userRole === "ADMIN";
  const isPersonalVertical = listingData.vertical === "PERSONAL";

  // ── Auto-approval logic ────────────────────────────────────────
  // 1. ADMIN-created listings → always ACTIVE
  // 2. Verified provider → ACTIVE (except Personal — see below)
  // 3. Provider with at least 1 previously ACTIVE listing → ACTIVE (except Personal)
  // 4. New unverified provider with no approved listings → PENDING
  // PERSONAL: non-admin posts always start as PENDING regardless of verified status;
  //           only ADMIN-created Personal plans can be immediately ACTIVE.
  let autoApprove = isAdmin;

  if (!autoApprove && !isPersonalVertical) {
    const [owner] = await db
      .select({ isVerified: usersTable.isVerified })
      .from(usersTable)
      .where(eq(usersTable.id, ownerId));

    if (owner?.isVerified) {
      autoApprove = true;
    } else {
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(listingsTable)
        .where(and(eq(listingsTable.ownerId, ownerId), eq(listingsTable.status, "ACTIVE")));
      if (count > 0) autoApprove = true;
    }
  }

  // Vertical-specific expiry rules
  const vertical = listingData.vertical;
  const now = Date.now();
  const eventDateStr = evtInput?.eventDate;
  const expiresAt =
    vertical === "PERSONAL"    ? new Date(now + 48 * 60 * 60 * 1000)          // 48 hours
    : vertical === "JOBS"      ? new Date(now + 30 * 24 * 60 * 60 * 1000)     // 30 days
    : vertical === "SHOPS_DEALS" ? new Date(now + 30 * 24 * 60 * 60 * 1000)   // 30 days
    : vertical === "PROPERTY"  ? new Date(now + 45 * 24 * 60 * 60 * 1000)     // 45 days
    : vertical === "EVENTS" && eventDateStr
      ? new Date(new Date(eventDateStr + "T00:00:00").getTime() + 24 * 60 * 60 * 1000)  // event date + 24h
    : undefined; // SERVICES, RESTAURANTS, SPORTS_ACTIVITIES: no hard expiry (freshness check instead)

  // SERVICES, RESTAURANTS, and SPORTS_ACTIVITIES get freshnessConfirmedAt set on creation
  const freshnessConfirmedAt =
    (vertical === "SERVICES" || vertical === "RESTAURANTS" || vertical === "SPORTS_ACTIVITIES")
      ? new Date()
      : undefined;

  const [listing] = await db
    .insert(listingsTable)
    .values({
      ...listingData,
      ownerId,
      status: autoApprove ? "ACTIVE" : "PENDING",
      priceAmount: listingData.priceAmount ? String(listingData.priceAmount) : undefined,
      ...(expiresAt ? { expiresAt } : {}),
      ...(freshnessConfirmedAt ? { freshnessConfirmedAt } : {}),
      ...(hasMismatch ? {
        needsCategoryReview: true,
        suggestedVertical: detection.predictedVertical ?? undefined,
        categoryReviewReason,
      } : {}),
    })
    .returning();

  if (svcInput && listing.vertical === "SERVICES") {
    await db.insert(serviceDetailsTable).values({ listingId: listing.id, ...svcInput });
  }

  if (restInput && listing.vertical === "RESTAURANTS") {
    await db.insert(restaurantDetailsTable).values({ listingId: listing.id, ...restInput });
  }

  if (propInput && listing.vertical === "PROPERTY") {
    await db.insert(propertyDetailsTable).values({ listingId: listing.id, ...propInput });
  }

  if (personalInput && listing.vertical === "PERSONAL") {
    await db.insert(personalDetailsTable).values({ listingId: listing.id, ...personalInput });
  }

  if (jobInput && listing.vertical === "JOBS") {
    await db.insert(jobDetailsTable).values({ listingId: listing.id, ...jobInput });
  }

  if (evtInput && listing.vertical === "EVENTS") {
    await db.insert(eventDetailsTable).values({ listingId: listing.id, ...evtInput } as any);
  }

  if (actInput && listing.vertical === "SPORTS_ACTIVITIES") {
    await db.insert(activityDetailsTable).values({ listingId: listing.id, ...actInput } as any);
  }

  return res.status(201).json(listing);
});

// PUT /listings/:id
router.put("/listings/:id", async (req, res) => {
  const paramsParsed = UpdateListingParams.safeParse(req.params);
  if (!paramsParsed.success) return res.status(400).json({ error: "Invalid id" });

  const bodyParsed = UpdateListingBody.safeParse(req.body);
  if (!bodyParsed.success) return res.status(400).json({ error: bodyParsed.error });

  const { priceAmount, ...rest } = bodyParsed.data;
  const [updated] = await db
    .update(listingsTable)
    .set({ ...rest, priceAmount: priceAmount !== undefined ? String(priceAmount) : undefined, updatedAt: new Date() })
    .where(eq(listingsTable.id, paramsParsed.data.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(updated);
});

// DELETE /listings/:id
router.delete("/listings/:id", async (req, res) => {
  const parsed = DeleteListingParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  await db.delete(listingsTable).where(eq(listingsTable.id, parsed.data.id));
  return res.status(204).send();
});

// POST /listings/:id/renew — extend expiresAt for another full period, re-activate if expired
router.post("/listings/:id/renew", requireAuth, async (req, res) => {
  const parsed = GetListingParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, parsed.data.id));
  if (!listing) return res.status(404).json({ error: "Not found" });

  // Only owner or admin can renew
  if (listing.ownerId !== req.session.userId && req.session.userRole !== "ADMIN") {
    return res.status(403).json({ error: "Forbidden" });
  }

  const renewalDays =
    listing.vertical === "PERSONAL"    ? 2 / 24   // 48h expressed as days
    : listing.vertical === "JOBS"      ? 30
    : listing.vertical === "SHOPS_DEALS" ? 30
    : listing.vertical === "PROPERTY"  ? 45
    : null;

  const newExpiresAt = renewalDays
    ? new Date(Date.now() + renewalDays * 24 * 60 * 60 * 1000)
    : null;

  const [updated] = await db
    .update(listingsTable)
    .set({
      status: "ACTIVE",
      expiredAt: null,
      ...(newExpiresAt ? { expiresAt: newExpiresAt } : {}),
      updatedAt: new Date(),
    })
    .where(eq(listingsTable.id, parsed.data.id))
    .returning();

  return res.json(updated);
});

// POST /listings/:id/confirm-freshness — mark Services/Restaurants as still accurate
router.post("/listings/:id/confirm-freshness", requireAuth, async (req, res) => {
  const parsed = GetListingParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, parsed.data.id));
  if (!listing) return res.status(404).json({ error: "Not found" });

  if (listing.ownerId !== req.session.userId && req.session.userRole !== "ADMIN") {
    return res.status(403).json({ error: "Forbidden" });
  }

  const [updated] = await db
    .update(listingsTable)
    .set({
      freshnessConfirmedAt: new Date(),
      status: listing.status === "NEEDS_REFRESH" ? "ACTIVE" : listing.status,
      updatedAt: new Date(),
    })
    .where(eq(listingsTable.id, parsed.data.id))
    .returning();

  return res.json(updated);
});

// POST /listings/:id/resolve-category-review — admin resolves a category flag
router.post("/listings/:id/resolve-category-review", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const paramsParsed = GetListingParams.safeParse(req.params);
  if (!paramsParsed.success) return res.status(400).json({ error: "Invalid id" });

  const bodyParsed = ResolveListingCategoryReviewBody.safeParse(req.body);
  if (!bodyParsed.success) return res.status(400).json({ error: bodyParsed.error });

  const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, paramsParsed.data.id));
  if (!listing) return res.status(404).json({ error: "Not found" });

  const { action } = bodyParsed.data;

  let updateValues: Partial<typeof listingsTable.$inferInsert> = {
    needsCategoryReview: false,
    updatedAt: new Date(),
  };

  if (action === "move" && listing.suggestedVertical) {
    updateValues = { ...updateValues, vertical: listing.suggestedVertical as typeof listingsTable.$inferInsert["vertical"] };
  } else if (action === "reject") {
    updateValues = { ...updateValues, status: "REJECTED" };
  }

  const [updated] = await db
    .update(listingsTable)
    .set(updateValues)
    .where(eq(listingsTable.id, paramsParsed.data.id))
    .returning();

  return res.json(updated);
});

// PATCH /listings/:id/status
router.patch("/listings/:id/status", async (req, res) => {
  const paramsParsed = UpdateListingStatusParams.safeParse(req.params);
  if (!paramsParsed.success) return res.status(400).json({ error: "Invalid id" });

  const bodyParsed = UpdateListingStatusBody.safeParse(req.body);
  if (!bodyParsed.success) return res.status(400).json({ error: bodyParsed.error });

  const [updated] = await db
    .update(listingsTable)
    .set({ status: bodyParsed.data.status, updatedAt: new Date() })
    .where(eq(listingsTable.id, paramsParsed.data.id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(updated);
});

export default router;
