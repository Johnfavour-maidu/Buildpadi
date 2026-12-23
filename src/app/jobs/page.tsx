import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, inArray } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { CITIES, TRADES, tradeName } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Jobs open for bids" };

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ trade?: string; city?: string; mine?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const user = await getSession();
  const { jobs, bids } = schema;
  const mine = sp.mine === "1" && user;

  const conds = mine
    ? [eq(jobs.clientId, user.id)]
    : [eq(jobs.status, "open"), gte(jobs.closesOn, new Date().toISOString().slice(0, 10))];
  if (!mine && sp.trade) conds.push(eq(jobs.trade, sp.trade));
  if (!mine && sp.city) conds.push(eq(jobs.city, sp.city));

  const rows = await db().select().from(jobs).where(and(...conds)).orderBy(desc(jobs.createdAt)).limit(60);
  const counts = rows.length
    ? await db()
        .select({ jobId: bids.jobId, n: count() })
        .from(bids)
        .where(and(inArray(bids.jobId, rows.map((r) => r.id)), inArray(bids.status, ["submitted", "accepted"])))
        .groupBy(bids.jobId)
    : [];
  const bidCount = new Map(counts.map((c) => [c.jobId, c.n]));

  return (
    <>
      <PageHeader eyebrow="Contractor bidding" title={mine ? "Jobs I've posted" : "Jobs open for bids"}>
        Clients post their project once, verified professionals send a price and timeline, and the
        client compares every offer side by side.
      </PageHeader>
      <div className="container-bp py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2 text-sm">
            <Link href="/jobs" className={`rounded-full px-4 py-1.5 font-medium ${!mine ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-700"}`}>
              Open jobs
            </Link>
            {user && (
              <Link href="/jobs?mine=1" className={`rounded-full px-4 py-1.5 font-medium ${mine ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-700"}`}>
                My posted jobs
              </Link>
            )}
          </div>
          <Link href="/jobs/new" className="btn-primary">+ Post a job</Link>
        </div>

        {!mine && (
          <form className="card mt-5 grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]">
            <select name="trade" defaultValue={sp.trade ?? ""} className="input" aria-label="Trade">
              <option value="">All trades</option>
              {TRADES.map((t) => (
                <option key={t.slug} value={t.slug}>{t.name}</option>
              ))}
            </select>
            <select name="city" defaultValue={sp.city ?? ""} className="input" aria-label="City">
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button className="btn-navy">Filter</button>
          </form>
        )}

        {rows.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title={mine ? "You haven't posted a job yet" : "No open jobs match"}
              body={mine ? "Post your project and let verified professionals send you their best offer." : "Check back soon, or post a job yourself."}
              action={{ href: "/jobs/new", label: "Post a job" }}
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {rows.map((j) => (
              <Link key={j.id} href={`/jobs/${j.id}`} className="card flex flex-col p-5 transition hover:border-leaf-500">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-navy-900">{j.title}</p>
                  <StatusPill status={j.status} />
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {tradeName(j.trade)} · {j.location}, {j.city}
                </p>
                <p className="mt-3 line-clamp-2 flex-1 text-sm text-slate-600">{j.description}</p>
                <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>
                    {j.budgetMinNaira || j.budgetMaxNaira
                      ? `Budget ${j.budgetMinNaira ? formatNaira(j.budgetMinNaira) : ""}${j.budgetMinNaira && j.budgetMaxNaira ? " – " : ""}${j.budgetMaxNaira ? formatNaira(j.budgetMaxNaira) : ""}`
                      : "Budget not stated"}
                  </span>
                  <span>
                    {bidCount.get(j.id) ?? 0} bids · closes {formatDate(j.closesOn)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
