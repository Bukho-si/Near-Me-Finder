import { Router } from "express";
import { db, reviewsTable, listingsTable } from "@workspace/db";
import { eq, avg, count, desc } from "drizzle-orm";
import { CreateReviewBody, GetReviewsByListingParams } from "@workspace/api-zod";

const router = Router();

// POST /reviews
router.post("/reviews", async (req, res) => {
  const parsed = CreateReviewBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error });

  const [review] = await db.insert(reviewsTable).values(parsed.data).returning();

  // Update listing rating average and count
  const [stats] = await db
    .select({
      avg: avg(reviewsTable.rating),
      count: count(reviewsTable.id),
    })
    .from(reviewsTable)
    .where(eq(reviewsTable.listingId, parsed.data.listingId));

  await db
    .update(listingsTable)
    .set({
      ratingAverage: stats.avg ?? "0",
      reviewCount: stats.count,
    })
    .where(eq(listingsTable.id, parsed.data.listingId));

  return res.status(201).json(review);
});

// GET /reviews/listing/:listingId
router.get("/reviews/listing/:listingId", async (req, res) => {
  const parsed = GetReviewsByListingParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid listingId" });

  const reviews = await db
    .select()
    .from(reviewsTable)
    .where(eq(reviewsTable.listingId, parsed.data.listingId))
    .orderBy(desc(reviewsTable.createdAt));

  return res.json(reviews);
});

export default router;
