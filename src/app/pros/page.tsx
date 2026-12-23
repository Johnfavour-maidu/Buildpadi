import type { Metadata } from "next";
import Link from "next/link";
import { hasDatabase } from "@/lib/db";
import { listPros } from "@/lib/queries";
import { CITIES, TRADES, tradeName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { Avatar, EmptyState, PageHeader, RatingLine, SetupNotice, VerifiedBadges } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Find professionals and artisans" };

export default async function ProsPage({
  searchParams,
}: {
  searchParams: Promise<{ trade?: string; city?: string; q?: string; verified?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const pros = await listPros({
    trade: sp.trade || undefined,
    city: sp.city || undefined,
    q: sp.q || undefined,
    verifiedOnly: sp.verified === "1",
  });

  return (
    <>
      <PageHeader eyebrow="Professionals & artisans" title="Find pros you can trust">
        See real work, verified credentials and reviews from clients who actually hired them.
      </PageHeader>
      <div className="container-bp py-8">
        <form className="card grid gap-3 p-4 md:grid-cols-[1fr_200px_160px_auto_auto]">
          <input name="q" defaultValue={sp.q} placeholder="Search by name or skill" className="input" />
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
          <label className="flex items-center gap-2 px-1 text-sm text-slate-700">
            <input type="checkbox" name="verified" value="1" defaultChecked={sp.verified === "1"} className="accent-leaf-500" />
            Verified only
          </label>
          <button className="btn-navy">Search</button>
        </form>

        <p className="mt-6 text-sm text-slate-500">{pros.length} professionals found</p>

        {pros.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No professionals match your search"
              body="Try another trade or city, or clear your filters."
              action={{ href: "/pros", label: "Clear filters" }}
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pros.map((p) => (
              <Link key={p.id} href={`/pros/${p.id}`} className="card flex flex-col p-5 transition hover:border-leaf-500">
                <div className="flex items-center gap-3">
                  <Avatar name={p.name} url={p.avatarUrl} size={52} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy-900">{p.name}</p>
                    <p className="text-sm text-slate-500">{tradeName(p.trade)}</p>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 flex-1 text-sm text-slate-600">{p.headline}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span>{p.city}</span>
                  <span>·</span>
                  <span>{p.yearsExperience} yrs experience</span>
                  {p.dayRateNaira && (
                    <>
                      <span>·</span>
                      <span>from {formatNaira(p.dayRateNaira)}/day</span>
                    </>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <RatingLine rating={p.rating} />
                  <VerifiedBadges badges={p.badges} compact />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
