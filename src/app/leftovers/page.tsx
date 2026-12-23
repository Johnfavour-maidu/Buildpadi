import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { CITIES, MATERIAL_CATEGORIES, categoryName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Leftover building materials" };

export default async function LeftoversPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; city?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const { leftovers } = schema;
  const conds = [eq(leftovers.status, "available")];
  if (sp.category) conds.push(eq(leftovers.category, sp.category));
  if (sp.city) conds.push(eq(leftovers.city, sp.city));
  const items = await db().select().from(leftovers).where(and(...conds)).orderBy(desc(leftovers.createdAt)).limit(90);

  return (
    <>
      <PageHeader eyebrow="Leftover materials" title="Good materials, lower prices">
        Unused blocks, tiles, rods and more from finished projects. Buyers save money, sellers get some of
        theirs back, and less goes to waste.
      </PageHeader>
      <div className="container-bp py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <form className="flex flex-wrap gap-2">
            <select name="category" defaultValue={sp.category ?? ""} className="input w-48 py-2" aria-label="Category">
              <option value="">All materials</option>
              {MATERIAL_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
            <select name="city" defaultValue={sp.city ?? ""} className="input w-40 py-2" aria-label="City">
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button className="btn-navy py-2">Filter</button>
          </form>
          <Link href="/leftovers/new" className="btn-primary">+ Sell my leftovers</Link>
        </div>

        {items.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No leftovers listed here yet" body="Finished a build with materials left over? List them in two minutes." action={{ href: "/leftovers/new", label: "Sell leftovers" }} />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((l) => (
              <Link key={l.id} href={`/leftovers/${l.id}`} className="card flex flex-col overflow-hidden transition hover:border-leaf-500">
                {l.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.imageUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center bg-navy-50 text-sm font-medium text-navy-600">{categoryName(l.category)}</div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <p className="font-medium text-navy-900">{l.title}</p>
                  <p className="text-sm text-slate-500">{l.quantity.toLocaleString()} {l.unit}</p>
                  <p className="mt-2 text-lg font-bold text-navy-900">{formatNaira(l.priceNaira)} <span className="text-sm font-normal text-slate-500">for the lot</span></p>
                  <p className="mt-auto pt-3 text-xs text-slate-500">{l.pickupArea}, {l.city}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
