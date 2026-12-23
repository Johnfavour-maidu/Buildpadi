import type { Metadata } from "next";
import Link from "next/link";
import { hasDatabase } from "@/lib/db";
import { listProducts } from "@/lib/queries";
import { CITIES, MATERIAL_CATEGORIES, categoryName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { CheckIcon, EmptyState, PageHeader, SetupNotice } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buy building materials" };

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; city?: string; q?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const items = await listProducts({
    category: sp.category || undefined,
    city: sp.city || undefined,
    q: sp.q || undefined,
  });

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/marketplace?${s}` : "/marketplace";
  };

  return (
    <>
      <PageHeader eyebrow="Materials marketplace" title="Buy building materials">
        Compare prices from verified suppliers. Your payment is held safely until delivery is confirmed.
      </PageHeader>
      <div className="container-bp pt-6">
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/smart" className="rounded-full bg-leaf-50 px-4 py-2 font-medium text-leaf-700 hover:bg-leaf-100">⚡ Smart materials</Link>
          <Link href="/group-buys" className="rounded-full bg-navy-50 px-4 py-2 font-medium text-navy-700 hover:bg-navy-100">Group deals</Link>
          <Link href="/leftovers" className="rounded-full bg-navy-50 px-4 py-2 font-medium text-navy-700 hover:bg-navy-100">Leftover materials</Link>
        </div>
      </div>
      <div className="container-bp grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
        <aside>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Categories</p>
          <ul className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible">
            <li>
              <Link
                href={qs({ category: undefined })}
                className={`block rounded-lg px-3 py-2 text-sm whitespace-nowrap ${!sp.category ? "bg-navy-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
              >
                All materials
              </Link>
            </li>
            {MATERIAL_CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link
                  href={qs({ category: c.slug })}
                  className={`block rounded-lg px-3 py-2 text-sm whitespace-nowrap ${sp.category === c.slug ? "bg-navy-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        <div>
          <form className="flex flex-col gap-3 sm:flex-row">
            {sp.category && <input type="hidden" name="category" value={sp.category} />}
            <input name="q" defaultValue={sp.q} placeholder="Search e.g. Dangote cement, 12mm rod" className="input flex-1" />
            <select name="city" defaultValue={sp.city ?? ""} className="input sm:w-44" aria-label="City">
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button className="btn-navy">Search</button>
          </form>

          {items.length === 0 ? (
            <div className="mt-6">
              <EmptyState title="No materials match your search" action={{ href: "/marketplace", label: "Clear filters" }} />
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((p) => (
                <Link key={p.id} href={`/marketplace/${p.id}`} className="card flex flex-col overflow-hidden transition hover:border-leaf-500">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imageUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center bg-navy-50 px-6 text-center text-sm font-medium text-navy-600">
                      {categoryName(p.category)}
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-4">
                    <p className="font-medium text-navy-900">{p.name}</p>
                    {p.tested && <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-leaf-50 px-2 py-0.5 text-xs font-medium text-leaf-700"><CheckIcon /> Lab tested</span>}
                    <p className="mt-1 text-lg font-bold text-navy-900">
                      {formatNaira(p.priceNaira)} <span className="text-sm font-normal text-slate-500">/ {p.unit}</span>
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1 truncate">
                        {p.supplierVerified && <span className="text-leaf-600"><CheckIcon /></span>}
                        {p.supplierName}
                      </span>
                      <span>{p.city}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
