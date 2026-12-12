import { Router } from "express";
import { db, usersTable, listingsTable, categoriesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateUserBody, GetUserParams, GetListingsByUserParams } from "@workspace/api-zod";

const router = Router();

// POST /users
router.post("/users", async (req, res) => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error });

  const [user] = await db
    .insert(usersTable)
    .values(parsed.data)
    .onConflictDoUpdate({ target: usersTable.email, set: { name: parsed.data.name, role: parsed.data.role } })
    .returning();

  return res.status(201).json(user);
});

// GET /users/:id
router.get("/users/:id", async (req, res) => {
  const parsed = GetUserParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, parsed.data.id));

  if (!user) return res.status(404).json({ error: "Not found" });
  return res.json(user);
});

// GET /users/:id/listings
router.get("/users/:id/listings", async (req, res) => {
  const parsed = GetListingsByUserParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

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
    })
    .from(listingsTable)
    .leftJoin(usersTable, eq(listingsTable.ownerId, usersTable.id))
    .leftJoin(categoriesTable, eq(listingsTable.categoryId, categoriesTable.id))
    .where(eq(listingsTable.ownerId, parsed.data.id))
    .orderBy(desc(listingsTable.createdAt));

  return res.json(listings);
});

export default router;
