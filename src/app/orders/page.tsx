import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, inArray, or } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My orders" };

export default async function OrdersPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/orders");
  const { orders, orderItems } = schema;
  const rows = await db()
    .select()
    .from(orders)
    .where(or(eq(orders.buyerId, user.id), eq(orders.supplierId, user.id)))
    .orderBy(desc(orders.createdAt))
    .limit(100);
  const items = rows.length
    ? await db()
        .select()
        .from(orderItems)
        .where(inArray(orderItems.orderId, rows.map((r) => r.id)))
    : [];
  const firstItem = new Map<string, (typeof items)[number]>();
  for (const it of items) if (!firstItem.has(it.orderId)) firstItem.set(it.orderId, it);

  return (
    <>
      <PageHeader title="My orders">
        {user.role === "supplier" ? "Orders you've placed and orders from your customers." : "Track your material orders and payments."}
      </PageHeader>
      <div className="container-bp py-8">
        {rows.length === 0 ? (
          <EmptyState title="No orders yet" body="Materials you order will show up here." action={{ href: "/marketplace", label: "Browse materials" }} />
        ) : (
          <div className="card divide-y divide-slate-100">
            {rows.map((o) => {
              const it = firstItem.get(o.id);
              const selling = o.supplierId === user.id;
              return (
                <Link key={o.id} href={`/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50">
                  <div>
                    <p className="font-medium text-navy-900">
                      {it ? `${it.quantity} × ${it.name}` : "Order"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {selling ? "Sale" : "Purchase"} · {formatDate(o.createdAt)} · #{o.id.slice(0, 8)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-navy-900">{formatNaira(o.totalNaira)}</span>
                    <StatusPill status={o.status} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
