import { Router } from "express";
import { db, listingsTable, usersTable, enquiriesTable, reviewsTable, categoriesTable } from "@workspace/db";
import { eq, sql, count, and } from "drizzle-orm";
import { GetCategoryStatsQueryParams } from "@workspace/api-zod";

const router = Router();

// GET /stats/summary
router.get("/stats/summary", async (req, res) => {
  const [
    [listingStats],
    [userStats],
    [enquiryStats],
    [reviewStats],
    verticalBreakdown,
  ] = await Promise.all([
    db.select({
      totalListings: count(listingsTable.id),
      activeListings: sql<number>`count(*) filter (where status = 'ACTIVE')::int`,
      pendingListings: sql<number>`count(*) filter (where status = 'PENDING')::int`,
    }).from(listingsTable),
    db.select({ totalUsers: count(usersTable.id) }).from(usersTable),
    db.select({ totalEnquiries: count(enquiriesTable.id) }).from(enquiriesTable),
    db.select({ totalReviews: count(reviewsTable.id) }).from(reviewsTable),
    db.select({
      vertical: listingsTable.vertical,
      count: count(listingsTable.id),
    }).from(listingsTable).groupBy(listingsTable.vertical),
  ]);

  return res.json({
    totalListings: listingStats.totalListings,
    activeListings: listingStats.activeListings,
    pendingListings: listingStats.pendingListings,
    totalUsers: userStats.totalUsers,
    totalEnquiries: enquiryStats.totalEnquiries,
    totalReviews: reviewStats.totalReviews,
    listingsByVertical: verticalBreakdown.map(v => ({ vertical: v.vertical, count: v.count })),
  });
});

// GET /stats/categories
router.get("/stats/categories", async (req, res) => {
  const parsed = GetCategoryStatsQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Invalid params" });

  const { vertical } = parsed.data;

  const query = db
    .select({
      categoryId: categoriesTable.id,
      categoryName: categoriesTable.name,
      categoryIcon: categoriesTable.icon,
      vertical: categoriesTable.vertical,
      listingCount: sql<number>`count(${listingsTable.id}) filter (where ${listingsTable.status} = 'ACTIVE')::int`,
    })
    .from(categoriesTable)
    .leftJoin(listingsTable, eq(listingsTable.categoryId, categoriesTable.id))
    .groupBy(categoriesTable.id);

  const stats = vertical
    ? await query.where(and(eq(categoriesTable.vertical, vertical), eq(categoriesTable.isActive, true)))
    : await query.where(eq(categoriesTable.isActive, true));

  return res.json(stats);
});

export default router;
