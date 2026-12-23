import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getBadges } from "@/lib/queries";
import { CITIES, EQUIPMENT_CATEGORIES, equipmentCategoryName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { CheckIcon, EmptyState, PageHeader, SetupNotice } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Rent construction equipment" };

export default async function EquipmentPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; city?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const { equipment, users } = schema;
  const conds = [eq(equipment.active, true)];
  if (sp.category) conds.push(eq(equipment.category, sp.category));
  if (sp.city) conds.push(eq(equipment.city, sp.city));
  const items = await db()
    .select({ e: equipment, ownerName: users.name })
    .from(equipment)
    .innerJoin(users, eq(users.id, equipment.ownerId))
    .where(and(...conds))
    .orderBy(asc(equipment.dailyRateNaira))
    .limit(90);
  const badges = await getBadges([...new Set(items.map((i) => i.e.ownerId))]);

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/equipment?${s}` : "/equipment";
  };

  return (
    <>
      <PageHeader eyebrow="Equipment rental" title="Rent the machines you need">
        Mixers, vibrators, scaffolding, generators and heavy machines from owners near your site. Rent
        and deposit are held safely, and photos at handover and return settle any argument about damage.
      </PageHeader>
      <div className="container-bp py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Link href={href({ category: undefined })} className={`rounded-full px-3 py-1.5 text-sm ${!sp.category ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>All</Link>
            {EQUIPMENT_CATEGORIES.map((c) => (
              <Link key={c.slug} href={href({ category: c.slug })} className={`rounded-full px-3 py-1.5 text-sm ${sp.category === c.slug ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                {c.name}
              </Link>
            ))}
          </div>
          <form className="flex gap-2">
            {sp.category && <input type="hidden" name="category" value={sp.category} />}
            <select name="city" defaultValue={sp.city ?? ""} className="input py-2" aria-label="City">
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button className="btn-navy py-2">Go</button>
          </form>
        </div>

        {items.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No equipment listed here yet" body="Own equipment? List it and earn from it when it's idle." action={{ href: "/dashboard/equipment", label: "List your equipment" }} />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(({ e, ownerName }) => (
              <Link key={e.id} href={`/equipment/${e.id}`} className="card flex flex-col overflow-hidden transition hover:border-leaf-500">
                {e.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.imageUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center bg-navy-50 text-sm font-medium text-navy-600">
                    {equipmentCategoryName(e.category)}
                  </div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <p className="font-medium text-navy-900">{e.name}</p>
                  <p className="mt-1 text-lg font-bold text-navy-900">
                    {formatNaira(e.dailyRateNaira)} <span className="text-sm font-normal text-slate-500">/ day</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {e.weeklyRateNaira ? `${formatNaira(e.weeklyRateNaira)} / week · ` : ""}
                    {e.operatorAvailable ? "Operator available" : "Self-operated"}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1 truncate">
                      {(badges.get(e.ownerId) ?? []).length > 0 && <span className="text-leaf-600"><CheckIcon /></span>}
                      {ownerName}
                    </span>
                    <span>{e.city}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
