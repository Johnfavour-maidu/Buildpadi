import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq, inArray } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import { PageHeader, SetupNotice } from "@/components/ui";
import { PhotoForm, PhotoInput } from "@/components/photo-form";
import { addPlan, togglePlan } from "@/app/actions/plans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My house plans" };

export default async function MyPlansPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/dashboard/plans");
  const profile = await db().query.proProfiles.findFirst({ where: eq(schema.proProfiles.userId, user.id) });
  const canSell = user.role === "admin" || profile?.trade === "architect";
  const plans = await db().select().from(schema.housePlans).where(eq(schema.housePlans.architectId, user.id)).orderBy(desc(schema.housePlans.createdAt));
  const sales = plans.length
    ? await db()
        .select({ planId: schema.planPurchases.planId, n: count() })
        .from(schema.planPurchases)
        .where(inArray(schema.planPurchases.planId, plans.map((p) => p.id)))
        .groupBy(schema.planPurchases.planId)
    : [];
  const sold = new Map(sales.map((s) => [s.planId, s.n]));

  return (
    <>
      <PageHeader title="My house plans">Sell your designs to people who are ready to build.</PageHeader>
      <div className="container-bp grid gap-8 py-8 lg:grid-cols-[1fr_400px]">
        <div>
          {plans.length === 0 ? (
            <p className="card p-6 text-sm text-slate-500">You haven&apos;t listed any plans yet.</p>
          ) : (
            <div className="card divide-y divide-slate-100">
              {plans.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <Link href={`/plans/${p.id}`} className="font-medium text-navy-900 hover:underline">{p.title}</Link>
                    <p className="text-xs text-slate-500">{formatNaira(p.priceNaira)} · {sold.get(p.id) ?? 0} sold{p.active ? "" : " · hidden"}</p>
                  </div>
                  <form action={togglePlan}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="active" value={String(!p.active)} />
                    <button className="btn-outline py-1.5">{p.active ? "Hide" : "Show"}</button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card p-5">
          <h2 className="font-semibold text-navy-900">List a plan</h2>
          {!canSell ? (
            <p className="mt-2 text-sm text-slate-600">
              Only architects can sell plans. If you are one, set your trade to Architect in{" "}
              <Link href="/dashboard/profile" className="font-semibold text-leaf-600">your profile</Link>.
            </p>
          ) : (
            <PhotoForm action={addPlan} submitLabel="List plan" className="mt-4 space-y-3">
              <input name="title" required className="input" placeholder="e.g. Modern 4-bedroom duplex with BQ" />
              <div className="grid grid-cols-3 gap-2">
                <input name="bedrooms" type="number" min={1} required className="input" placeholder="Beds" />
                <input name="bathrooms" type="number" min={1} required className="input" placeholder="Baths" />
                <input name="floors" type="number" min={1} max={4} required className="input" placeholder="Floors" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input name="floorAreaM2" type="number" min={20} required className="input" placeholder="Total m²" />
                <input name="priceNaira" type="number" min={1000} required className="input" placeholder="Price ₦" />
              </div>
              <input name="plotSize" className="input" placeholder="Plot it fits, e.g. 50×100 ft" />
              <input name="style" className="input" placeholder="Style, e.g. Contemporary" />
              <textarea name="description" required rows={4} className="input" placeholder="Rooms on each floor, special features, what's included in the drawings" />
              <input name="planFileUrl" type="url" required className="input" placeholder="Link to the full drawings (shown only to buyers)" />
              <PhotoInput label="Cover image (render or floor plan)" />
            </PhotoForm>
          )}
        </div>
      </div>
    </>
  );
}
