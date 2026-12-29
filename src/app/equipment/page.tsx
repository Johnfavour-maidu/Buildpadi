import type { Metadata } from "next";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getBadges } from "@/lib/queries";
import { CITIES, EQUIPMENT_CATEGORIES, equipmentCategoryName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { resizePhoto } from "@/lib/photos";
import { searchList } from "@/lib/search";
import { CheckIcon, EmptyState, SetupNotice } from "@/components/ui";
import { SampleNotice, StoreHero, effectiveCity } from "@/components/store";
import { FilterSelect, SortSelect } from "@/components/sort-select";
import { EquipmentIcon } from "@/components/equipment-icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Rent construction equipment" };

const SORTS = [
  { value: "", label: "Best match" },
  { value: "price-asc", label: "Daily rate: low to high" },
  { value: "price-desc", label: "Daily rate: high to low" },
  { value: "operator", label: "With operator first" },
  { value: "deposit", label: "Lowest deposit" },
  { value: "newest", label: "Newest first" },
  { value: "name", label: "Name (A–Z)" },
];

export default async function EquipmentPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; city?: string; q?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const city = await effectiveCity(sp.city);
  const { equipment, users } = schema;
  const conds = [eq(equipment.active, true)];
  if (sp.category && !sp.q) conds.push(eq(equipment.category, sp.category));
  if (city) conds.push(eq(equipment.city, city));
  const rows = await db()
    .select({ e: equipment, ownerName: users.name })
    .from(equipment)
    .innerJoin(users, eq(users.id, equipment.ownerId))
    .where(and(...conds))
    .limit(500);
  const items = searchList(rows, sp.q, ({ e, ownerName }) => [
    { text: e.name, weight: 1 },
    { text: equipmentCategoryName(e.category), weight: 0.8 },
    { text: ownerName, weight: 0.4 },
    { text: e.description ?? "", weight: 0.3 },
  ]);
  if (!sp.q && !sp.sort) items.sort((a, b) => a.e.dailyRateNaira - b.e.dailyRateNaira);
  if (sp.sort === "price-asc") items.sort((a, b) => a.e.dailyRateNaira - b.e.dailyRateNaira);
  if (sp.sort === "price-desc") items.sort((a, b) => b.e.dailyRateNaira - a.e.dailyRateNaira);
  if (sp.sort === "operator") items.sort((a, b) => Number(b.e.operatorAvailable) - Number(a.e.operatorAvailable));
  if (sp.sort === "deposit") items.sort((a, b) => a.e.depositNaira - b.e.depositNaira);
  if (sp.sort === "newest") items.sort((a, b) => +b.e.createdAt - +a.e.createdAt);
  if (sp.sort === "name") items.sort((a, b) => a.e.name.localeCompare(b.e.name));
  const badges = await getBadges([...new Set(items.map((i) => i.e.ownerId))]);

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v !== undefined) p.set(k, v);
    const s = p.toString();
    return s ? `/equipment?${s}` : "/equipment";
  };
  const tile = (active: boolean) =>
    `group flex w-28 shrink-0 flex-col items-center gap-2 rounded-2xl border p-3 text-center text-xs font-medium transition duration-200 hover:-translate-y-1 hover:shadow-md ${active ? "border-navy-900 bg-navy-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-leaf-500"}`;

  return (
    <>
      <StoreHero
        eyebrow="Equipment rental"
        title="Rent the machines you need, near your site"
        action="/equipment"
        placeholder="Try “concrete mixer”, “generator 60kva” or “excavator”"
        q={sp.q}
        city={city}
        hidden={{ category: sp.category, sort: sp.sort }}
        points={["Rent and deposit held safely", "Photos at handover and return", "Operators available", "Delivery to site"]}
      />
      <SampleNotice />

      <section className="border-b border-slate-200 bg-slate-50">
        <div className="container-bp py-6">
          <div className="flex gap-3 overflow-x-auto pb-2">
            <Link href={href({ category: undefined, q: undefined })} className={tile(!sp.category)}>
              <EquipmentIcon slug="all" className="h-8 w-8" />
              All machines
            </Link>
            {EQUIPMENT_CATEGORIES.map((c) => (
              <Link key={c.slug} href={href({ category: c.slug, q: undefined })} className={tile(sp.category === c.slug)}>
                <span className={sp.category === c.slug ? "text-leaf-500" : "text-navy-600 transition group-hover:text-leaf-600"}>
                  <EquipmentIcon slug={c.slug} className="h-8 w-8 transition duration-300 group-hover:scale-110" />
                </span>
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="container-bp py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-navy-900">
                {sp.q ? `Results for “${sp.q}”` : sp.category ? equipmentCategoryName(sp.category) : "All machines"}
              </h2>
              <p className="text-sm text-slate-500">
                {items.length} {items.length === 1 ? "machine" : "machines"}
                {city ? ` in ${city}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect name="city" label="Location" options={[...CITIES]} allLabel="All locations" current={city ?? ""} />
              <SortSelect options={SORTS} />
            </div>
          </div>

          {items.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No machines match your search"
                body="Try a simpler word like “mixer” or “generator”, or choose all locations. Own equipment? List it and earn when it's idle."
                action={{ href: "/equipment?city=", label: "Clear filters" }}
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map(({ e, ownerName }) => (
                <Link key={e.id} href={`/equipment/${e.id}`} className="card group flex flex-col overflow-hidden">
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-50">
                    {e.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resizePhoto(e.imageUrl, 640, 480)}
                        alt={e.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-navy-600">
                        <EquipmentIcon slug={e.category} className="h-14 w-14" />
                      </div>
                    )}
                    {e.operatorAvailable && (
                      <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-navy-900 shadow-sm">
                        👷 Operator available
                      </span>
                    )}
                    <span className="absolute right-3 bottom-3 rounded-full bg-navy-900/85 px-2.5 py-1 text-xs font-medium text-white">
                      📍 {e.city}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">{equipmentCategoryName(e.category)}</p>
                    <p className="mt-1 line-clamp-2 font-semibold text-navy-900">{e.name}</p>
                    <p className="mt-2 text-xl font-bold text-navy-900">
                      {formatNaira(e.dailyRateNaira)} <span className="text-sm font-normal text-slate-500">/ day</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {e.weeklyRateNaira ? `${formatNaira(e.weeklyRateNaira)} / week · ` : ""}
                      Deposit {formatNaira(e.depositNaira)}
                    </p>
                    <div className="mt-2 flex items-center gap-1 truncate text-xs text-slate-500">
                      {(badges.get(e.ownerId) ?? []).length > 0 && (
                        <span className="text-leaf-600">
                          <CheckIcon />
                        </span>
                      )}
                      <span className="truncate">{ownerName}</span>
                    </div>
                    <span className="mt-4 inline-flex items-center justify-center gap-1 rounded-full border-2 border-navy-900/10 px-4 py-2 text-sm font-semibold text-navy-900 transition duration-200 group-hover:border-leaf-500 group-hover:bg-leaf-500 group-hover:text-white">
                      Check dates &amp; rent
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
