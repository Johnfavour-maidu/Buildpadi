import type { Metadata } from "next";
import Link from "next/link";
import { hasDatabase } from "@/lib/db";
import { listPros } from "@/lib/queries";
import { CITIES, TRADES, tradeName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { Avatar, EmptyState, RatingLine, SetupNotice, VerifiedBadges } from "@/components/ui";
import { SampleNotice, SampleTag, StoreHero, effectiveCity } from "@/components/store";
import { FilterSelect, SortSelect } from "@/components/sort-select";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Find professionals and artisans" };

const SORTS = [
  { value: "", label: "Best match" },
  { value: "rating", label: "Highest rated" },
  { value: "reviews", label: "Most reviews" },
  { value: "experience", label: "Most experienced" },
  { value: "rate-asc", label: "Day rate: low to high" },
  { value: "rate-desc", label: "Day rate: high to low" },
  { value: "name", label: "Name (A–Z)" },
];

export default async function ProsPage({
  searchParams,
}: {
  searchParams: Promise<{ trade?: string; city?: string; q?: string; verified?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const city = await effectiveCity(sp.city);
  const pros = await listPros({
    trade: sp.trade || undefined,
    city,
    q: sp.q || undefined,
    verifiedOnly: sp.verified === "1",
  });
  if (!sp.q && !sp.sort) pros.sort((a, b) => b.rating.average * Math.log2(2 + b.rating.count) - a.rating.average * Math.log2(2 + a.rating.count));
  if (sp.sort === "rating") pros.sort((a, b) => b.rating.average - a.rating.average || b.rating.count - a.rating.count);
  if (sp.sort === "reviews") pros.sort((a, b) => b.rating.count - a.rating.count);
  if (sp.sort === "experience") pros.sort((a, b) => b.yearsExperience - a.yearsExperience);
  if (sp.sort === "rate-asc") pros.sort((a, b) => (a.dayRateNaira ?? 1e12) - (b.dayRateNaira ?? 1e12));
  if (sp.sort === "rate-desc") pros.sort((a, b) => (b.dayRateNaira ?? 0) - (a.dayRateNaira ?? 0));
  if (sp.sort === "name") pros.sort((a, b) => a.name.localeCompare(b.name));

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v !== undefined) p.set(k, v);
    const s = p.toString();
    return s ? `/pros?${s}` : "/pros";
  };

  return (
    <>
      <StoreHero
        eyebrow="Professionals & artisans"
        title="Find pros you can trust, near you"
        action="/pros"
        placeholder="Try “plumber”, “POP ceiling”, “architect for duplex”"
        q={sp.q}
        city={city}
        hidden={{ sort: sp.sort, verified: sp.verified }}
        points={["ID and credentials checked", "Real past work", "Reviews from real hires", "Pay safely by stage"]}
        extra={
          <select
            name="trade"
            defaultValue={sp.trade ?? ""}
            aria-label="Trade"
            className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 focus:outline-none md:w-48"
          >
            <option value="">All trades</option>
            {TRADES.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
        }
      />
      <SampleNotice>the profiles below are samples while we onboard and verify real professionals. Work photos are illustrations from Unsplash.</SampleNotice>

      <section className="border-b border-slate-200 bg-slate-50">
        <div className="container-bp flex gap-2 overflow-x-auto py-4">
          <Link href={href({ trade: undefined, q: undefined })} className={!sp.trade ? "chip-active shrink-0" : "chip shrink-0"}>
            All trades
          </Link>
          {TRADES.map((t) => (
            <Link key={t.slug} href={href({ trade: t.slug, q: undefined })} className={sp.trade === t.slug ? "chip-active shrink-0" : "chip shrink-0"}>
              {t.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="container-bp py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-navy-900">
                {sp.q ? `Results for “${sp.q}”` : sp.trade ? `${tradeName(sp.trade)}s` : "All professionals"}
              </h2>
              <p className="text-sm text-slate-500">
                {pros.length} {pros.length === 1 ? "professional" : "professionals"}
                {city ? ` in ${city}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={href({ verified: sp.verified === "1" ? undefined : "1" })} className={sp.verified === "1" ? "chip-active !py-1.5" : "chip !py-1.5"}>
                ✓ Verified only
              </Link>
              <FilterSelect name="city" label="Location" options={[...CITIES]} allLabel="All locations" current={city ?? ""} />
              <SortSelect options={SORTS} />
            </div>
          </div>

          {pros.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No professionals match your search"
                body="Try a trade like “electrician” or “builder”, or choose all locations."
                action={{ href: "/pros?city=", label: "Clear filters" }}
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {pros.map((p) => (
                <Link key={p.id} href={`/pros/${p.id}`} className="card group flex flex-col p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} url={p.avatarUrl} size={56} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate font-semibold text-navy-900">
                        <span className="truncate">{p.name}</span>
                        {p.isSample && <SampleTag />}
                      </p>
                      <p className="text-sm text-leaf-700">{tradeName(p.trade)}</p>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">{p.headline}</p>
                  {p.services.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {p.services.slice(0, 3).map((s) => (
                        <span key={s} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-auto pt-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>📍 {p.city}</span>
                      <span>{p.yearsExperience} yrs experience</span>
                      {p.dayRateNaira && <span>from {formatNaira(p.dayRateNaira)}/day</span>}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                      <RatingLine rating={p.rating} />
                      <VerifiedBadges badges={p.badges} compact />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
