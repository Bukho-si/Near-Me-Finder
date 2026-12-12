import { Router } from "express";
import { db, enquiriesTable, listingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateEnquiryBody, GetEnquiriesByListingParams } from "@workspace/api-zod";

const router = Router();

// POST /enquiries
router.post("/enquiries", async (req, res) => {
  const parsed = CreateEnquiryBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error });

  const [enquiry] = await db.insert(enquiriesTable).values(parsed.data).returning();
  return res.status(201).json(enquiry);
});

// GET /enquiries/listing/:listingId
router.get("/enquiries/listing/:listingId", async (req, res) => {
  const parsed = GetEnquiriesByListingParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid listingId" });

  const enquiries = await db
    .select()
    .from(enquiriesTable)
    .where(eq(enquiriesTable.listingId, parsed.data.listingId))
    .orderBy(enquiriesTable.createdAt);

  return res.json(enquiries);
});

export default router;
