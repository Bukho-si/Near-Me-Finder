import { Router } from "express";
import { db, platformSettingsTable, verticalConfigsTable, categoriesTable, locationsTable, listingsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireRole } from "../middlewares/auth";

const router = Router();

router.use(requireRole("ADMIN"));

// ── Platform Settings ────────────────────────────────────────

router.get("/admin/settings", async (_req, res) => {
  const settings = await db.select().from(platformSettingsTable).orderBy(platformSettingsTable.key);
  return res.json(settings);
});

router.put("/admin/settings", async (req, res) => {
  const { settings } = req.body as { settings: { key: string; value: string | null; type: string }[] };
  if (!Array.isArray(settings)) return res.status(400).json({ error: "settings must be an array" });

  const results = [];
  for (const s of settings) {
    const [row] = await db
      .insert(platformSettingsTable)
      .values({ key: s.key, value: s.value ?? null, type: s.type, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: platformSettingsTable.key,
        set: { value: s.value ?? null, type: s.type, updatedAt: new Date() },
      })
      .returning();
    results.push(row);
  }
  return res.json(results);
});

// ── Vertical Configs ─────────────────────────────────────────

router.get("/admin/verticals", async (_req, res) => {
  const verticals = await db.select().from(verticalConfigsTable).orderBy(verticalConfigsTable.sortOrder);
  return res.json(verticals);
});

router.post("/admin/verticals", async (req, res) => {
  const { key, label, slug, status, sortOrder, showOnHome, showOnBrowse } = req.body as {
    key: string; label: string; slug: string; status?: string;
    sortOrder?: number; showOnHome?: boolean; showOnBrowse?: boolean;
  };
  if (!key || !label || !slug) return res.status(400).json({ error: "key, label, slug required" });

  const [row] = await db.insert(verticalConfigsTable).values({
    key, label, slug,
    status: status ?? "COMING_SOON",
    sortOrder: sortOrder ?? 0,
    showOnHome: showOnHome ?? true,
    showOnBrowse: showOnBrowse ?? true,
  }).returning();
  return res.status(201).json(row);
});

router.patch("/admin/verticals/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const { label, status, sortOrder, showOnHome, showOnBrowse } = req.body as {
    label?: string; status?: string; sortOrder?: number; showOnHome?: boolean; showOnBrowse?: boolean;
  };

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (label !== undefined) updates.label = label;
  if (status !== undefined) updates.status = status;
  if (sortOrder !== undefined) updates.sortOrder = sortOrder;
  if (showOnHome !== undefined) updates.showOnHome = showOnHome;
  if (showOnBrowse !== undefined) updates.showOnBrowse = showOnBrowse;

  const [row] = await db.update(verticalConfigsTable).set(updates).where(eq(verticalConfigsTable.id, id)).returning();
  if (!row) return res.status(404).json({ error: "Not found" });
  return res.json(row);
});

// ── Categories (admin) ───────────────────────────────────────

router.get("/admin/categories", async (req, res) => {
  const { vertical } = req.query as { vertical?: string };

  let query = db
    .select({
      id: categoriesTable.id,
      name: categoriesTable.name,
      slug: categoriesTable.slug,
      vertical: categoriesTable.vertical,
      icon: categoriesTable.icon,
      isActive: categoriesTable.isActive,
      sortOrder: categoriesTable.sortOrder,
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
      categoriesTable.isActive,
      categoriesTable.sortOrder,
      categoriesTable.createdAt,
    )
    .orderBy(categoriesTable.sortOrder, categoriesTable.name);

  if (vertical) {
    const cats = await query.where(eq(categoriesTable.vertical, vertical as any));
    return res.json(cats);
  }
  const cats = await query;
  return res.json(cats);
});

router.post("/admin/categories", async (req, res) => {
  const { name, slug, vertical, icon, isActive, sortOrder } = req.body as {
    name: string; slug: string; vertical: string; icon: string;
    isActive?: boolean; sortOrder?: number;
  };
  if (!name || !slug || !vertical || !icon) return res.status(400).json({ error: "name, slug, vertical, icon required" });

  const [row] = await db.insert(categoriesTable).values({
    name, slug, vertical: vertical as any,
    icon,
    isActive: isActive ?? true,
    sortOrder: sortOrder ?? 0,
  }).returning();
  return res.status(201).json({ ...row, listingCount: 0 });
});

router.patch("/admin/categories/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const { name, slug, vertical, icon, isActive, sortOrder } = req.body as {
    name?: string; slug?: string; vertical?: string; icon?: string;
    isActive?: boolean; sortOrder?: number;
  };

  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (slug !== undefined) updates.slug = slug;
  if (vertical !== undefined) updates.vertical = vertical;
  if (icon !== undefined) updates.icon = icon;
  if (isActive !== undefined) updates.isActive = isActive;
  if (sortOrder !== undefined) updates.sortOrder = sortOrder;

  if (Object.keys(updates).length === 0) return res.status(400).json({ error: "No fields to update" });

  const [row] = await db.update(categoriesTable).set(updates).where(eq(categoriesTable.id, id)).returning();
  if (!row) return res.status(404).json({ error: "Not found" });

  const [countRow] = await db
    .select({ listingCount: sql<number>`count(*)` })
    .from(listingsTable)
    .where(eq(listingsTable.categoryId, id));

  return res.json({ ...row, listingCount: countRow?.listingCount ?? 0 });
});

// ── Locations ────────────────────────────────────────────────

router.get("/admin/locations", async (req, res) => {
  const { province } = req.query as { province?: string };

  if (province) {
    const locs = await db.select().from(locationsTable)
      .where(eq(locationsTable.province, province))
      .orderBy(locationsTable.sortOrder, locationsTable.city);
    return res.json(locs);
  }

  const locs = await db.select().from(locationsTable).orderBy(locationsTable.province, locationsTable.sortOrder, locationsTable.city);
  return res.json(locs);
});

router.post("/admin/locations", async (req, res) => {
  const { province, city, suburb, isActive, sortOrder } = req.body as {
    province: string; city: string; suburb?: string; isActive?: boolean; sortOrder?: number;
  };
  if (!province || !city) return res.status(400).json({ error: "province, city required" });

  const [row] = await db.insert(locationsTable).values({
    province, city,
    suburb: suburb ?? null,
    isActive: isActive ?? true,
    sortOrder: sortOrder ?? 0,
  }).returning();
  return res.status(201).json(row);
});

router.patch("/admin/locations/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const { province, city, suburb, isActive, sortOrder } = req.body as {
    province?: string; city?: string; suburb?: string | null; isActive?: boolean; sortOrder?: number;
  };

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (province !== undefined) updates.province = province;
  if (city !== undefined) updates.city = city;
  if (suburb !== undefined) updates.suburb = suburb;
  if (isActive !== undefined) updates.isActive = isActive;
  if (sortOrder !== undefined) updates.sortOrder = sortOrder;

  const [row] = await db.update(locationsTable).set(updates).where(eq(locationsTable.id, id)).returning();
  if (!row) return res.status(404).json({ error: "Not found" });
  return res.json(row);
});

export default router;
