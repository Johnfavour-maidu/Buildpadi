import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SERVICES } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My service requests" };

export default async function RequestsPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/requests");
  const rows = await db()
    .select()
    .from(schema.serviceRequests)
    .where(eq(schema.serviceRequests.userId, user.id))
    .orderBy(desc(schema.serviceRequests.createdAt));

  return (
    <>
      <PageHeader title="My service requests">Land checks, quality tests, cleanup, trucks and inspections you&apos;ve requested.</PageHeader>
      <div className="container-bp py-8">
        {rows.length === 0 ? (
          <EmptyState title="No requests yet" action={{ href: "/services", label: "See services" }} />
        ) : (
          <div className="card divide-y divide-slate-100">
            {rows.map((r) => (
              <Link key={r.id} href={`/requests/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50">
                <div>
                  <p className="font-medium text-navy-900">{SERVICES[r.type].name}</p>
                  <p className="text-xs text-slate-500">{r.location}, {r.city} · requested {formatDate(r.createdAt)}</p>
                </div>
                <div className="flex items-center gap-4">
                  {r.quoteNaira && <span className="font-semibold text-navy-900">{formatNaira(r.quoteNaira)}</span>}
                  <StatusPill status={r.status} label={r.status === "submitted" ? "Received" : undefined} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
