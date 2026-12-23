import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, inArray, sum } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { formatDate, formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Group buying" };

export default async function GroupBuysPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const { groupBuys, groupBuyPledges, products, supplierProfiles } = schema;
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db()
    .select({ gb: groupBuys, name: products.name, unit: products.unit, normal: products.priceNaira, supplier: supplierProfiles.businessName, city: supplierProfiles.city })
    .from(groupBuys)
    .innerJoin(products, eq(products.id, groupBuys.productId))
    .innerJoin(supplierProfiles, eq(supplierProfiles.userId, groupBuys.supplierId))
    .where(eq(groupBuys.status, "open"))
    .orderBy(desc(groupBuys.createdAt));
  const open = rows.filter((r) => r.gb.closesOn >= today);
  const totals = open.length
    ? await db()
        .select({ id: groupBuyPledges.groupBuyId, total: sum(groupBuyPledges.quantity) })
        .from(groupBuyPledges)
        .where(inArray(groupBuyPledges.groupBuyId, open.map((r) => r.gb.id)))
        .groupBy(groupBuyPledges.groupBuyId)
    : [];
  const pledged = new Map(totals.map((t) => [t.id, Number(t.total ?? 0)]));

  return (
    <>
      <PageHeader eyebrow="Group buying" title="Buy together, pay less">
        Join other builders ordering the same material. When the group reaches its target, everyone
        gets the bulk price. If it doesn&apos;t, nobody pays.
      </PageHeader>
      <div className="container-bp py-8">
        {open.length === 0 ? (
          <EmptyState title="No group deals running right now" body="Suppliers start new deals regularly. Check back soon." action={{ href: "/marketplace", label: "Browse materials" }} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {open.map(({ gb, name, unit, normal, supplier, city }) => {
              const got = pledged.get(gb.id) ?? 0;
              const pct = Math.min(100, Math.round((got / gb.targetQuantity) * 100));
              const saving = Math.round(((normal - gb.dealPriceNaira) / normal) * 100);
              return (
                <Link key={gb.id} href={`/group-buys/${gb.id}`} className="card flex flex-col p-5 transition hover:border-leaf-500">
                  <span className="w-fit rounded-full bg-leaf-50 px-2.5 py-1 text-xs font-semibold text-leaf-700">Save {saving}%</span>
                  <p className="mt-3 font-semibold text-navy-900">{name}</p>
                  <p className="text-sm text-slate-500">{supplier} · {city}</p>
                  <p className="mt-3 text-xl font-bold text-navy-900">
                    {formatNaira(gb.dealPriceNaira)} <span className="text-sm font-normal text-slate-500">/ {unit}</span>{" "}
                    <span className="text-sm font-normal text-slate-400 line-through">{formatNaira(normal)}</span>
                  </p>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-leaf-500" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 flex justify-between text-xs text-slate-500">
                    <span>{got.toLocaleString()} of {gb.targetQuantity.toLocaleString()} {unit}s</span>
                    <span>closes {formatDate(gb.closesOn)}</span>
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
