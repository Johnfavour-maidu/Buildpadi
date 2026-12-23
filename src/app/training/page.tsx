import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, gte } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { TRADES, tradeName } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Training and skill badges" };

export default async function TrainingPage({ searchParams }: { searchParams: Promise<{ trade?: string }> }) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const { courses } = schema;
  const conds = [eq(courses.active, true), gte(courses.startsOn, new Date().toISOString().slice(0, 10))];
  if (sp.trade) conds.push(eq(courses.trade, sp.trade));
  const rows = await db().select().from(courses).where(and(...conds)).orderBy(asc(courses.startsOn));

  return (
    <>
      <PageHeader eyebrow="Training" title="Learn a skill, earn a badge">
        Short practical courses with vocational schools and master craftsmen. Pass, and a verified skill
        badge appears on your Buildpadi profile, so clients can see you can do the work.
      </PageHeader>
      <div className="container-bp py-8">
        <form className="flex flex-wrap gap-2">
          <select name="trade" defaultValue={sp.trade ?? ""} className="input w-60" aria-label="Trade">
            <option value="">All trades</option>
            {TRADES.map((t) => (
              <option key={t.slug} value={t.slug}>{t.name}</option>
            ))}
          </select>
          <button className="btn-navy">Filter</button>
        </form>
        {rows.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No upcoming courses yet" body="New courses are added regularly. Check back soon." />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((c) => (
              <Link key={c.id} href={`/training/${c.id}`} className="card flex flex-col p-5 transition hover:border-leaf-500">
                <span className="w-fit rounded-full bg-leaf-50 px-2.5 py-1 text-xs font-semibold text-leaf-700">🏅 {c.badgeLabel}</span>
                <p className="mt-3 font-semibold text-navy-900">{c.title}</p>
                <p className="text-sm text-slate-500">{tradeName(c.trade)} · {c.provider}</p>
                <p className="mt-3 line-clamp-2 flex-1 text-sm text-slate-600">{c.description}</p>
                <div className="mt-4 flex justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>{c.mode} · {c.city} · {c.durationWeeks} wk{c.durationWeeks > 1 ? "s" : ""}</span>
                  <span className="font-semibold text-navy-900">{c.feeNaira ? formatNaira(c.feeNaira) : "Free"}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Starts {formatDate(c.startsOn)}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
