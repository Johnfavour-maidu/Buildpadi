import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { formatNaira } from "@/lib/format";
import { resizePhoto } from "@/lib/photos";
import { searchList } from "@/lib/search";
import { EmptyState, SetupNotice } from "@/components/ui";
import { SampleNotice } from "@/components/store";
import { SortSelect } from "@/components/sort-select";
import { CheckIcon } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "House plan library" };

const SORTS = [
  { value: "", label: "Best match" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "beds-asc", label: "Fewest bedrooms" },
  { value: "beds-desc", label: "Most bedrooms" },
  { value: "area-desc", label: "Largest floor area" },
  { value: "newest", label: "Newest first" },
];

const STYLES = ["Modern", "Contemporary", "Classic", "Tropical", "Luxury", "Apartment"];

export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; beds?: string; floors?: string; style?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const { housePlans, users } = schema;
  const rows = await db()
    .select({ p: housePlans, architect: users.name })
    .from(housePlans)
    .innerJoin(users, eq(users.id, housePlans.architectId))
    .where(eq(housePlans.active, true))
    .limit(500);

  const beds = Number(sp.beds);
  let plans = rows.filter(({ p }) => {
    if (beds && (beds >= 5 ? p.bedrooms < 5 : p.bedrooms !== beds)) return false;
    if (sp.floors === "1" && p.floors !== 1) return false;
    if (sp.floors === "2" && p.floors < 2) return false;
    if (sp.style && p.style !== sp.style) return false;
    return true;
  });
  plans = searchList(plans, sp.q, ({ p, architect }) => [
    { text: p.title, weight: 1 },
    { text: `${p.bedrooms} bedroom ${p.floors === 1 ? "bungalow" : "duplex storey"} ${p.style ?? ""}`, weight: 0.9 },
    { text: p.plotSize ?? "", weight: 0.5 },
    { text: architect, weight: 0.4 },
    { text: p.description, weight: 0.3 },
  ]);
  if (!sp.q && !sp.sort) plans.sort((a, b) => a.p.priceNaira - b.p.priceNaira);
  if (sp.sort === "price-asc") plans.sort((a, b) => a.p.priceNaira - b.p.priceNaira);
  if (sp.sort === "price-desc") plans.sort((a, b) => b.p.priceNaira - a.p.priceNaira);
  if (sp.sort === "beds-asc") plans.sort((a, b) => a.p.bedrooms - b.p.bedrooms);
  if (sp.sort === "beds-desc") plans.sort((a, b) => b.p.bedrooms - a.p.bedrooms);
  if (sp.sort === "area-desc") plans.sort((a, b) => b.p.floorAreaM2 - a.p.floorAreaM2);
  if (sp.sort === "newest") plans.sort((a, b) => +b.p.createdAt - +a.p.createdAt);

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) p.set(k, v);
    return `/plans${p.toString() ? `?${p}` : ""}`;
  };
  const chip = (label: string, patch: Record<string, string | undefined>, active: boolean) => (
    <Link key={label} href={href(patch)} className={active ? "chip-active shrink-0 !py-1.5" : "chip shrink-0 !py-1.5"}>
      {label}
    </Link>
  );

  return (
    <>
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div
          aria-hidden
          className="anim-drift pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "repeating-linear-gradient(135deg, #fff 0 2px, transparent 2px 28px)" }}
        />
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-leaf-500/25 blur-3xl" />
        <div className="container-bp relative py-10 md:py-14">
          <p className="anim-up eyebrow !text-leaf-500">House plan library</p>
          <h1 className="anim-up delay-1 mt-2 max-w-2xl text-3xl font-bold md:text-4xl">
            Ready-made house plans, with a cost to build
          </h1>
          <form
            action="/plans"
            className="anim-up delay-2 mt-6 flex max-w-3xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl shadow-black/20 md:flex-row md:items-center md:rounded-full"
          >
            {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
            <label className="flex min-w-0 flex-1 items-center gap-2 px-3">
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                name="q"
                defaultValue={sp.q}
                placeholder="Try “3 bedroom bungalow”, “duplex with BQ”, “flats”"
                aria-label="Search plans"
                className="min-w-0 flex-1 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </label>
            <select name="beds" defaultValue={sp.beds ?? ""} aria-label="Bedrooms" className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 focus:outline-none md:w-40">
              <option value="">Any bedrooms</option>
              {[1, 2, 3, 4].map((b) => (
                <option key={b} value={b}>
                  {b} bedroom{b > 1 ? "s" : ""}
                </option>
              ))}
              <option value="5">5+ bedrooms</option>
            </select>
            <select name="floors" defaultValue={sp.floors ?? ""} aria-label="Type" className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 focus:outline-none md:w-36">
              <option value="">Any type</option>
              <option value="1">Bungalow</option>
              <option value="2">Duplex / storey</option>
            </select>
            <button className="btn-primary">Search</button>
          </form>
          <ul className="anim-up delay-3 mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-navy-100">
            {["Designed by checked architects", "Rough cost to build on every plan", "Full drawings after purchase", "Cheaper than a custom design"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <span className="text-leaf-500">
                  <CheckIcon />
                </span>{" "}
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <SampleNotice>the plans below are samples while we onboard architects. House photos are illustrations from Unsplash.</SampleNotice>

      <section className="border-b border-slate-200 bg-slate-50">
        <div className="container-bp flex gap-2 overflow-x-auto py-4">
          {chip("All styles", { style: undefined }, !sp.style)}
          {STYLES.map((st) => chip(st, { style: st }, sp.style === st))}
        </div>
      </section>

      <section className="bg-white">
        <div className="container-bp py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-navy-900">{sp.q ? `Results for “${sp.q}”` : "All house plans"}</h2>
              <p className="text-sm text-slate-500">
                {plans.length} {plans.length === 1 ? "plan" : "plans"}
              </p>
            </div>
            <SortSelect options={SORTS} />
          </div>

          {plans.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No plans match yet"
                body="Try fewer filters. Are you an architect? Sell your designs to people ready to build."
                action={{ href: "/plans", label: "Clear filters" }}
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map(({ p, architect }) => (
                <Link key={p.id} href={`/plans/${p.id}`} className="card group flex flex-col overflow-hidden">
                  <div className="relative aspect-[4/3] overflow-hidden bg-navy-50">
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resizePhoto(p.imageUrl, 720, 540)}
                        alt={p.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-1 text-navy-600">
                        <span className="text-3xl font-bold">{p.bedrooms}</span>
                        <span className="text-xs font-medium tracking-wider uppercase">bedroom {p.floors > 1 ? "duplex" : "bungalow"}</span>
                      </div>
                    )}
                    <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-navy-900 shadow-sm">
                      {p.floors === 1 ? "Bungalow" : p.floors === 2 ? "Duplex" : `${p.floors} floors`}
                    </span>
                    {p.style && (
                      <span className="absolute top-3 right-3 rounded-full bg-leaf-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
                        {p.style}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="font-semibold text-navy-900">{p.title}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-slate-600">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5">🛏 {p.bedrooms} bed</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5">🛁 {p.bathrooms} bath</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5">📐 {p.floorAreaM2} m²</span>
                    </div>
                    {p.plotSize && <p className="mt-2 text-xs text-slate-500">{p.plotSize}</p>}
                    <div className="mt-auto flex items-end justify-between pt-4">
                      <span className="text-xs text-slate-500">by {architect}</span>
                      <span className="text-lg font-bold text-navy-900">{formatNaira(p.priceNaira)}</span>
                    </div>
                    <span className="mt-4 inline-flex items-center justify-center gap-1 rounded-full border-2 border-navy-900/10 px-4 py-2 text-sm font-semibold text-navy-900 transition duration-200 group-hover:border-leaf-500 group-hover:bg-leaf-500 group-hover:text-white">
                      See plan &amp; cost to build
                      <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                    </span>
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
