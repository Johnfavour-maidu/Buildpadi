import type { Metadata } from "next";
import Link from "next/link";
import { hasDatabase } from "@/lib/db";
import { listProducts } from "@/lib/queries";
import { CITIES, MATERIAL_CATEGORIES, categoryName } from "@/lib/constants";
import { EmptyState, SetupNotice } from "@/components/ui";
import { SampleNotice, StoreHero, effectiveCity } from "@/components/store";
import { FilterSelect, SortSelect } from "@/components/sort-select";
import { CategoryIcon } from "@/components/product-image";
import { ProductCard } from "@/components/product-card";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buy building materials" };

const SORTS = [
  { value: "", label: "Best match" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "newest", label: "Newest first" },
  { value: "rating", label: "Top-rated suppliers" },
  { value: "tested", label: "Lab-tested first" },
  { value: "stock", label: "Most in stock" },
  { value: "name", label: "Name (A–Z)" },
];

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; city?: string; q?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const city = await effectiveCity(sp.city);
  const items = await listProducts({
    category: sp.category || undefined,
    city,
    q: sp.q || undefined,
  });
  if (!sp.q && !sp.sort) items.sort((a, b) => a.priceNaira - b.priceNaira);
  if (sp.sort === "price-asc") items.sort((a, b) => a.priceNaira - b.priceNaira);
  if (sp.sort === "price-desc") items.sort((a, b) => b.priceNaira - a.priceNaira);
  if (sp.sort === "newest") items.sort((a, b) => +b.createdAt - +a.createdAt);
  if (sp.sort === "rating") items.sort((a, b) => b.supplierRating.average - a.supplierRating.average);
  if (sp.sort === "tested") items.sort((a, b) => Number(b.tested) - Number(a.tested));
  if (sp.sort === "stock") items.sort((a, b) => b.stock - a.stock);
  if (sp.sort === "name") items.sort((a, b) => a.name.localeCompare(b.name));

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined) p.set(k, v);
    const s = p.toString();
    return s ? `/marketplace?${s}` : "/marketplace";
  };

  return (
    <>
      <StoreHero
        eyebrow="Materials store"
        title="Everything for your build, from suppliers we've checked"
        action="/marketplace"
        placeholder="Try “bag of cement”, “12mm iron rod” or “roofing sheet”"
        q={sp.q}
        city={city}
        hidden={{ category: sp.category, sort: sp.sort }}
        points={["Verified suppliers", "Money held until delivery", "Delivery to your site", "Compare prices"]}
      />
      <SampleNotice />

      {/* Category tiles */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="container-bp py-6">
          <div className="flex gap-3 overflow-x-auto pb-2">
            <Link
              href={qs({ category: undefined, q: undefined })}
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
                  href={qs({ category: c.slug, q: undefined })}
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
                {sp.q ? `Results for “${sp.q}”` : sp.category ? categoryName(sp.category) : "All materials"}
              </h2>
              <p className="text-sm text-slate-500">
                {items.length} {items.length === 1 ? "item" : "items"}
                {city ? ` in ${city}` : ""}
                {sp.q && sp.category ? " · searching all categories" : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect name="city" label="Location" options={[...CITIES]} allLabel="All locations" current={city ?? ""} />
              <SortSelect options={SORTS} />
            </div>
          </div>

          {items.length === 0 ? (
            <div className="mt-6">
              <EmptyState title="No materials match your search" body="Try a simpler word like “cement”, “rod” or “tiles”, or choose all locations." action={{ href: "/marketplace?city=", label: "Clear filters" }} />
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
