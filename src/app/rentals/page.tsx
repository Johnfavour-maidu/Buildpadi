import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, or } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My rentals" };

export default async function RentalsPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/rentals");
  const { rentals, equipment } = schema;
  const rows = await db()
    .select({ r: rentals, name: equipment.name })
    .from(rentals)
    .innerJoin(equipment, eq(equipment.id, rentals.equipmentId))
    .where(or(eq(rentals.renterId, user.id), eq(rentals.ownerId, user.id)))
    .orderBy(desc(rentals.createdAt))
    .limit(100);

  return (
    <>
      <PageHeader title="My rentals">Equipment you&apos;ve hired, and bookings for equipment you own.</PageHeader>
      <div className="container-bp py-8">
        {rows.length === 0 ? (
          <EmptyState title="No rentals yet" action={{ href: "/equipment", label: "Browse equipment" }} />
        ) : (
          <div className="card divide-y divide-slate-100">
            {rows.map(({ r, name }) => (
              <Link key={r.id} href={`/rentals/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50">
                <div>
                  <p className="font-medium text-navy-900">{name}</p>
                  <p className="text-xs text-slate-500">
                    {r.ownerId === user.id ? "Your equipment" : "Hired by you"} · {formatDate(r.startDate)} – {formatDate(r.endDate)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-semibold text-navy-900">{formatNaira(r.rentNaira)}</span>
                  <StatusPill status={r.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
