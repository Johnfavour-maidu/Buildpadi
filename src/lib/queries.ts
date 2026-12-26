import "server-only";
import { and, asc, avg, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db, schema } from "./db";

const { users, proProfiles, supplierProfiles, verifications, reviews, products, pricePoints } =
  schema;

/* ---------- Badges & ratings ---------- */

export type Badge = { type: string; label: string };

export async function getBadges(userIds: string[]) {
  const map = new Map<string, Badge[]>();
  if (userIds.length === 0) return map;
  const rows = await db()
    .select({ userId: verifications.userId, type: verifications.type, label: verifications.label })
    .from(verifications)
    .where(and(inArray(verifications.userId, userIds), eq(verifications.status, "verified")));
  for (const r of rows) {
    const list = map.get(r.userId) ?? [];
    list.push({ type: r.type, label: r.label });
    map.set(r.userId, list);
  }
  return map;
}

export type Rating = { average: number; count: number };

export async function getRatings(userIds: string[]) {
  const map = new Map<string, Rating>();
  if (userIds.length === 0) return map;
  const rows = await db()
    .select({ subjectId: reviews.subjectId, average: avg(reviews.rating), count: count() })
    .from(reviews)
    .where(inArray(reviews.subjectId, userIds))
    .groupBy(reviews.subjectId);
  for (const r of rows) map.set(r.subjectId, { average: Number(r.average ?? 0), count: r.count });
  return map;
}

/* ---------- Pros ---------- */

export async function listPros(filters: {
  trade?: string;
  city?: string;
  q?: string;
  verifiedOnly?: boolean;
}) {
  const conds = [];
  if (filters.trade) conds.push(eq(proProfiles.trade, filters.trade));
  if (filters.city) conds.push(eq(proProfiles.city, filters.city));
  if (filters.q) {
    const like = `%${filters.q}%`;
    conds.push(or(ilike(users.name, like), ilike(proProfiles.headline, like)));
  }
  if (filters.verifiedOnly) {
    conds.push(
      sql`exists (select 1 from ${verifications} v where v.user_id = ${users.id} and v.status = 'verified')`,
    );
  }
  const rows = await db()
    .select({
      id: users.id,
      name: users.name,
      trade: proProfiles.trade,
      headline: proProfiles.headline,
      city: proProfiles.city,
      yearsExperience: proProfiles.yearsExperience,
      dayRateNaira: proProfiles.dayRateNaira,
      avatarUrl: proProfiles.avatarUrl,
    })
    .from(proProfiles)
    .innerJoin(users, eq(users.id, proProfiles.userId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(proProfiles.yearsExperience))
    .limit(60);
  const ids = rows.map((r) => r.id);
  const [badges, ratings] = await Promise.all([getBadges(ids), getRatings(ids)]);
  return rows.map((r) => ({
    ...r,
    badges: badges.get(r.id) ?? [],
    rating: ratings.get(r.id) ?? { average: 0, count: 0 },
  }));
}

export async function getPro(id: string) {
  const [row] = await db()
    .select({
      id: users.id,
      name: users.name,
      phone: users.phone,
      trade: proProfiles.trade,
      headline: proProfiles.headline,
      bio: proProfiles.bio,
      city: proProfiles.city,
      yearsExperience: proProfiles.yearsExperience,
      dayRateNaira: proProfiles.dayRateNaira,
      whatsapp: proProfiles.whatsapp,
      avatarUrl: proProfiles.avatarUrl,
    })
    .from(proProfiles)
    .innerJoin(users, eq(users.id, proProfiles.userId))
    .where(eq(users.id, id));
  if (!row) return null;
  const [badges, ratings, portfolio, reviewRows] = await Promise.all([
    getBadges([id]),
    getRatings([id]),
    db()
      .select()
      .from(schema.portfolioItems)
      .where(eq(schema.portfolioItems.proId, id))
      .orderBy(desc(schema.portfolioItems.createdAt)),
    getReviewsFor(id),
  ]);
  return {
    ...row,
    badges: badges.get(id) ?? [],
    rating: ratings.get(id) ?? { average: 0, count: 0 },
    portfolio,
    reviews: reviewRows,
  };
}

export async function getReviewsFor(subjectId: string) {
  return db()
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      reviewerName: users.name,
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.reviewerId))
    .where(eq(reviews.subjectId, subjectId))
    .orderBy(desc(reviews.createdAt))
    .limit(30);
}

/* ---------- Products ---------- */

export async function listProducts(filters: { category?: string; city?: string; q?: string }) {
  const conds = [eq(products.active, true)];
  if (filters.category) conds.push(eq(products.category, filters.category));
  if (filters.city) conds.push(eq(supplierProfiles.city, filters.city));
  if (filters.q) conds.push(ilike(products.name, `%${filters.q}%`));
  const rows = await db()
    .select({
      id: products.id,
      name: products.name,
      category: products.category,
      unit: products.unit,
      priceNaira: products.priceNaira,
      stock: products.stock,
      imageUrl: products.imageUrl,
      tested: products.tested,
      isSmart: products.isSmart,
      supplierId: products.supplierId,
      supplierName: supplierProfiles.businessName,
      city: supplierProfiles.city,
    })
    .from(products)
    .innerJoin(supplierProfiles, eq(supplierProfiles.userId, products.supplierId))
    .where(and(...conds))
    .orderBy(asc(products.priceNaira))
    .limit(90);
  const ids = [...new Set(rows.map((r) => r.supplierId))];
  const badges = await getBadges(ids);
  return rows.map((r) => ({ ...r, supplierVerified: (badges.get(r.supplierId) ?? []).length > 0 }));
}

export async function getProduct(id: string) {
  const [row] = await db()
    .select({
      product: products,
      supplier: supplierProfiles,
    })
    .from(products)
    .innerJoin(supplierProfiles, eq(supplierProfiles.userId, products.supplierId))
    .where(eq(products.id, id));
  if (!row) return null;
  const [badges, ratings] = await Promise.all([
    getBadges([row.product.supplierId]),
    getRatings([row.product.supplierId]),
  ]);
  return {
    ...row,
    badges: badges.get(row.product.supplierId) ?? [],
    rating: ratings.get(row.product.supplierId) ?? { average: 0, count: 0 },
  };
}

/* ---------- Price tracker ---------- */

export type PriceRow = {
  material: string;
  city: string;
  latest: number;
  previous: number | null;
  recordedOn: string;
  demo: boolean;
  history: { recordedOn: string; priceNaira: number }[];
};

/** Latest price per material for a city, with the previous reading and recent history. */
export async function getPriceBoard(city: string): Promise<PriceRow[]> {
  const rows = await db()
    .select({
      material: pricePoints.material,
      priceNaira: pricePoints.priceNaira,
      recordedOn: pricePoints.recordedOn,
      source: pricePoints.source,
    })
    .from(pricePoints)
    .where(eq(pricePoints.city, city))
    .orderBy(asc(pricePoints.material), desc(pricePoints.recordedOn));
  const grouped = new Map<string, { recordedOn: string; priceNaira: number }[]>();
  const demo = new Set<string>();
  for (const r of rows) {
    if (r.source === "demo") demo.add(r.material);
    const list = grouped.get(r.material) ?? [];
    if (list.length < 12) list.push({ recordedOn: r.recordedOn, priceNaira: r.priceNaira });
    grouped.set(r.material, list);
  }
  return [...grouped.entries()].map(([material, list]) => ({
    material,
    city,
    latest: list[0].priceNaira,
    previous: list[1]?.priceNaira ?? null,
    recordedOn: list[0].recordedOn,
    demo: demo.has(material),
    history: [...list].reverse(),
  }));
}
