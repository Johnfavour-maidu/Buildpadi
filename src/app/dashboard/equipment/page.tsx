import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CITIES, EQUIPMENT_CATEGORIES, equipmentCategoryName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { PageHeader, SetupNotice } from "@/components/ui";
import { PhotoForm, PhotoInput } from "@/components/photo-form";
import { addEquipment, toggleEquipment } from "@/app/actions/rentals";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My equipment" };

export default async function MyEquipmentPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/dashboard/equipment");
  const items = await db().select().from(schema.equipment).where(eq(schema.equipment.ownerId, user.id)).orderBy(desc(schema.equipment.createdAt));

  return (
    <>
      <PageHeader title="My equipment">List machines and tools you own and earn when they&apos;d otherwise sit idle.</PageHeader>
      <div className="container-bp grid gap-8 py-8 lg:grid-cols-[1fr_380px]">
        <div>
          {items.length === 0 ? (
            <p className="card p-6 text-sm text-slate-500">You haven&apos;t listed any equipment yet.</p>
          ) : (
            <div className="card divide-y divide-slate-100">
              {items.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <Link href={`/equipment/${e.id}`} className="font-medium text-navy-900 hover:underline">{e.name}</Link>
                    <p className="text-xs text-slate-500">{equipmentCategoryName(e.category)} · {e.city} · {formatNaira(e.dailyRateNaira)}/day</p>
                  </div>
                  <form action={toggleEquipment}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="active" value={String(!e.active)} />
                    <button className="btn-outline py-1.5">{e.active ? "Hide" : "Show"}</button>
                  </form>
                </div>
              ))}
            </div>
          )}
          <Link href="/rentals" className="btn-navy mt-4">See bookings</Link>
        </div>
        <div className="card p-5">
          <h2 className="font-semibold text-navy-900">List equipment</h2>
          <PhotoForm action={addEquipment} submitLabel="List equipment" className="mt-4 space-y-3">
            <input name="name" required className="input" placeholder="e.g. 1-bag diesel concrete mixer" />
            <div className="grid grid-cols-2 gap-2">
              <select name="category" required className="input" defaultValue="">
                <option value="" disabled>Type…</option>
                {EQUIPMENT_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <select name="city" required className="input" defaultValue="">
                <option value="" disabled>City…</option>
                {CITIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input name="dailyRateNaira" type="number" min={500} required className="input" placeholder="₦/day" />
              <input name="weeklyRateNaira" type="number" min={0} className="input" placeholder="₦/week" />
              <input name="depositNaira" type="number" min={0} required className="input" placeholder="Deposit ₦" />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="operatorAvailable" className="accent-leaf-500" /> I can provide an operator
            </label>
            <input name="operatorDailyNaira" type="number" min={0} className="input" placeholder="Operator ₦/day (if offered)" />
            <textarea name="description" rows={3} className="input" placeholder="Model, capacity, condition, delivery options" />
            <PhotoInput label="Photo (optional)" />
          </PhotoForm>
        </div>
      </div>
    </>
  );
}
