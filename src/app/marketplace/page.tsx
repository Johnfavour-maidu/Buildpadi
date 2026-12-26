import type { Metadata } from "next";
import Link from "next/link";
import { hasDatabase } from "@/lib/db";
import { listProducts } from "@/lib/queries";
import { CITIES, MATERIAL_CATEGORIES, categoryName } from "@/lib/constants";
import { CheckIcon, EmptyState, SetupNotice } from "@/components/ui";
import { CategoryIcon } from "@/components/product-image";
import { ProductCard } from "@/components/product-card";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buy building materials" };

const SORTS = [
  { value: "", label: "Lowest price" },
  { value: "price-desc", label: "Highest price" },
  { value: "name", label: "Name (A–Z)" },
];

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; city?: string; q?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const items = await listProducts({
    category: sp.category || undefined,
    city: sp.city || undefined,
    q: sp.q || undefined,
  });
  if (sp.sort === "price-desc") items.sort((a, b) => b.priceNaira - a.priceNaira);
  if (sp.sort === "name") items.sort((a, b) => a.name.localeCompare(b.name));

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/marketplace?${s}` : "/marketplace";
  };

  return (
    <>
      {/* Store banner */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div
          aria-hidden
          className="anim-drift pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "repeating-linear-gradient(135deg, #fff 0 2px, transparent 2px 28px)" }}
        />
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-leaf-500/25 blur-3xl" />
        <div className="container-bp relative py-10 md:py-14">
          <p className="anim-up eyebrow !text-leaf-500">Materials store</p>
          <h1 className="anim-up delay-1 mt-2 max-w-2xl text-3xl font-bold md:text-4xl">
            Everything for your build, from suppliers we&apos;ve checked
          </h1>
          <form action="/marketplace" className="anim-up delay-2 mt-6 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl shadow-black/20 sm:flex-row sm:rounded-full">
            {sp.category && <input type="hidden" name="category" value={sp.category} />}
            <input
              name="q"
              defaultValue={sp.q}
              placeholder="Search cement, 12mm rod, roofing sheet…"
              className="min-w-0 flex-1 rounded-full px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <select
              name="city"
              defaultValue={sp.city ?? ""}
              aria-label="City"
              className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 focus:outline-none sm:w-40"
            >
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button className="btn-primary">Search</button>
          </form>
          <ul className="anim-up delay-3 mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-navy-100">
            {["Verified suppliers", "Money held until delivery", "Delivery to your site", "Compare prices"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <span className="text-leaf-500"><CheckIcon /></span> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Category tiles */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="container-bp py-6">
          <div className="flex gap-3 overflow-x-auto pb-2">
            <Link
              href={qs({ category: undefined })}
              className={`group flex w-28 shrink-0 flex-col items-center gap-2 rounded-2xl border p-3 text-center text-xs font-medium transition duration-200 hover:-translate-y-1 hover:shadow-md ${!sp.category ? "border-navy-900 bg-navy-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-leaf-500"}`}
            >
              <svg viewBox="0 0 48 48" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                <rect x="6" y="6" width="15" height="15" rx="3" />
                <rect x="27" y="6" width="15" height="15" rx="3" />
                <rect x="6" y="27" width="15" height="15" rx="3" />
                <rect x="27" y="27" width="15" height="15" rx="3" />
              </svg>
              All materials
            </Link>
            {MATERIAL_CATEGORIES.map((c) => {
              const active = sp.category === c.slug;
              return (
                <Link
                  key={c.slug}
                  href={qs({ category: c.slug })}
                  className={`group flex w-28 shrink-0 flex-col items-center gap-2 rounded-2xl border p-3 text-center text-xs font-medium transition duration-200 hover:-translate-y-1 hover:shadow-md ${active ? "border-navy-900 bg-navy-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-leaf-500"}`}
                >
                  <span className={active ? "text-leaf-500" : "text-navy-600 transition group-hover:text-leaf-600"}>
                    <CategoryIcon slug={c.slug} className="h-8 w-8 transition duration-300 group-hover:scale-110" />
                  </span>
                  {c.name}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/smart" className="chip">⚡ Smart materials</Link>
            <Link href="/group-buys" className="chip">👥 Group deals</Link>
            <Link href="/leftovers" className="chip">♻️ Leftover materials</Link>
            <Link href="/estimator" className="chip">🧮 Cost estimator</Link>
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="bg-white">
        <div className="container-bp py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-navy-900">
                {sp.category ? categoryName(sp.category) : sp.q ? `Results for “${sp.q}”` : "All materials"}
              </h2>
              <p className="text-sm text-slate-500">
                {items.length} {items.length === 1 ? "item" : "items"}
                {sp.city ? ` in ${sp.city}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-slate-500">Sort:</span>
              {SORTS.map((s) => (
                <Link key={s.value} href={qs({ sort: s.value || undefined })} className={(sp.sort ?? "") === s.value ? "chip-active !py-1.5" : "chip !py-1.5"}>
                  {s.label}
                </Link>
              ))}
            </div>
          </div>

          {items.length === 0 ? (
            <div className="mt-6">
              <EmptyState title="No materials match your search" action={{ href: "/marketplace", label: "Clear filters" }} />
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
