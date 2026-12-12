import { Router } from "express";
import { db, categoriesTable, listingsTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";
import { GetCategoriesQueryParams, CreateCategoryBody } from "@workspace/api-zod";

const router = Router();

// GET /categories
router.get("/categories", async (req, res) => {
  const parsed = GetCategoriesQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Invalid params" });

  const { vertical } = parsed.data;

  const baseQuery = db
    .select({
      id: categoriesTable.id,
      name: categoriesTable.name,
      slug: categoriesTable.slug,
      vertical: categoriesTable.vertical,
      icon: categoriesTable.icon,
      createdAt: categoriesTable.createdAt,
      listingCount: sql<number>`count(${listingsTable.id}) filter (where ${listingsTable.status} = 'ACTIVE')`,
    })
    .from(categoriesTable)
    .leftJoin(listingsTable, eq(listingsTable.categoryId, categoriesTable.id))
    .groupBy(
      categoriesTable.id,
      categoriesTable.name,
      categoriesTable.slug,
      categoriesTable.vertical,
      categoriesTable.icon,
      categoriesTable.createdAt
    );

  const categories = vertical
    ? await baseQuery.where(and(eq(categoriesTable.vertical, vertical), eq(categoriesTable.isActive, true)))
    : await baseQuery.where(eq(categoriesTable.isActive, true));

  return res.json(categories);
});

// POST /categories
router.post("/categories", async (req, res) => {
  const parsed = CreateCategoryBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error });

  const [category] = await db.insert(categoriesTable).values(parsed.data).returning();
  return res.status(201).json(category);
});

export default router;
