import { db, listingsTable } from "@workspace/db";
import { and, eq, lt, isNotNull, sql, or } from "drizzle-orm";
import { logger } from "../lib/logger";

/**
 * Expiry + freshness job — runs on startup and hourly.
 *
 * Rules:
 * - PERSONAL/JOBS/SHOPS_DEALS/PROPERTY: mark EXPIRED when expiresAt < NOW()
 * - SERVICES/RESTAURANTS: mark NEEDS_REFRESH when freshnessConfirmedAt < NOW() - 90 days
 */
export async function runExpiryJob() {
  const now = new Date();

  // 1. Mark hard-expiry verticals as EXPIRED
  const expireResult = await db
    .update(listingsTable)
    .set({ status: "EXPIRED", expiredAt: now, updatedAt: now })
    .where(
      and(
        eq(listingsTable.status, "ACTIVE"),
        isNotNull(listingsTable.expiresAt),
        lt(listingsTable.expiresAt, now),
      )
    )
    .returning({ id: listingsTable.id });

  if (expireResult.length > 0) {
    logger.info({ count: expireResult.length }, "listings marked EXPIRED");
  }

  // 2. Mark SERVICES/RESTAURANTS as NEEDS_REFRESH when freshnessConfirmedAt > 90 days ago
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

  const refreshResult = await db
    .update(listingsTable)
    .set({ status: "NEEDS_REFRESH", updatedAt: now })
    .where(
      and(
        eq(listingsTable.status, "ACTIVE"),
        or(
          sql`${listingsTable.vertical} = 'SERVICES'`,
          sql`${listingsTable.vertical} = 'RESTAURANTS'`
        ),
        or(
          sql`${listingsTable.freshnessConfirmedAt} IS NULL`,
          lt(listingsTable.freshnessConfirmedAt, ninetyDaysAgo)
        )
      )
    )
    .returning({ id: listingsTable.id });

  // 3. Mark SPORTS_ACTIVITIES as NEEDS_REFRESH when freshnessConfirmedAt > 60 days ago
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const sportsRefreshResult = await db
    .update(listingsTable)
    .set({ status: "NEEDS_REFRESH", updatedAt: now })
    .where(
      and(
        eq(listingsTable.status, "ACTIVE"),
        sql`${listingsTable.vertical} = 'SPORTS_ACTIVITIES'`,
        or(
          sql`${listingsTable.freshnessConfirmedAt} IS NULL`,
          lt(listingsTable.freshnessConfirmedAt, sixtyDaysAgo)
        )
      )
    )
    .returning({ id: listingsTable.id });

  if (sportsRefreshResult.length > 0) {
    logger.info({ count: sportsRefreshResult.length }, "sports_activities listings marked NEEDS_REFRESH");
  }

  if (refreshResult.length > 0) {
    logger.info({ count: refreshResult.length }, "listings marked NEEDS_REFRESH");
  }
}
