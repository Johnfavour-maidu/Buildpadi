import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { desc, eq, inArray } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import Link from "next/link";
import { CURRENCIES } from "@/lib/constants";
import { getFxRates } from "@/lib/fx";
import { PageHeader, SetupNotice, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin" };

async function decideVerification(formData: FormData) {
  "use server";
  const user = await requireUser();
  if (user.role !== "admin") return;
  const id = String(formData.get("id"));
  const decision = formData.get("decision") === "verify" ? "verified" : "rejected";
  await db()
    .update(schema.verifications)
    .set({ status: decision, verifiedAt: decision === "verified" ? new Date() : null })
    .where(eq(schema.verifications.id, id));
  revalidatePath("/admin");
}

async function saveFxRate(formData: FormData) {
  "use server";
  const user = await requireUser();
  if (user.role !== "admin") return;
  const currency = String(formData.get("currency"));
  const rate = Math.round(Number(formData.get("rate")));
  if (!CURRENCIES.some((c) => c.code === currency) || !Number.isFinite(rate) || rate < 1) return;
  await db()
    .insert(schema.fxRates)
    .values({ currency, nairaPerUnit: rate, updatedAt: new Date() })
    .onConflictDoUpdate({ target: schema.fxRates.currency, set: { nairaPerUnit: rate, updatedAt: new Date() } });
  revalidatePath("/admin");
}

export default async function AdminPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/admin");
  if (user.role !== "admin") notFound();
  const { verifications, users, orders } = schema;

  const [pending, disputes, rentalDisputes, openServices, fx] = await Promise.all([
    db()
      .select({ v: verifications, name: users.name, email: users.email, phone: users.phone, role: users.role })
      .from(verifications)
      .innerJoin(users, eq(users.id, verifications.userId))
      .where(eq(verifications.status, "pending"))
      .orderBy(desc(verifications.id)),
    db().select().from(orders).where(inArray(orders.status, ["disputed"])).orderBy(desc(orders.updatedAt)),
    db().select().from(schema.rentals).where(eq(schema.rentals.status, "disputed")).orderBy(desc(schema.rentals.updatedAt)),
    db().select({ id: schema.serviceRequests.id }).from(schema.serviceRequests).where(inArray(schema.serviceRequests.status, ["submitted", "paid", "scheduled"])),
    getFxRates(),
  ]);

  return (
    <>
      <PageHeader eyebrow="Admin" title="Buildpadi admin" />
      <div className="container-bp space-y-10 py-8">
        <Link href="/admin/services" className="card flex items-center justify-between p-5 transition hover:border-leaf-500">
          <span>
            <span className="block font-semibold text-navy-900">Service requests</span>
            <span className="text-sm text-slate-500">Land checks, quality tests, cleanup, trucks and inspections</span>
          </span>
          <span className="text-2xl font-bold text-navy-900">{openServices.length} need action →</span>
        </Link>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/admin/financing" className="card p-5 transition hover:border-leaf-500">
            <span className="block font-semibold text-navy-900">Financing applications</span>
            <span className="text-sm text-slate-500">Pass to partner lenders and record their offers</span>
          </Link>
          <Link href="/admin/training" className="card p-5 transition hover:border-leaf-500">
            <span className="block font-semibold text-navy-900">Training</span>
            <span className="text-sm text-slate-500">Publish courses and award skill badges</span>
          </Link>
        </div>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Verification requests ({pending.length})</h2>
          {pending.length === 0 ? (
            <p className="card mt-3 p-5 text-sm text-slate-500">No pending requests.</p>
          ) : (
            <div className="card mt-3 divide-y divide-slate-100">
              {pending.map(({ v, name, email, phone, role }) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium text-navy-900">{v.label}</p>
                    <p className="text-xs text-slate-500">{name} · {role} · {email} · {phone}</p>
                  </div>
                  <div className="flex gap-2">
                    <form action={decideVerification}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="decision" value="verify" />
                      <button className="btn-primary py-1.5">Mark verified</button>
                    </form>
                    <form action={decideVerification}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="decision" value="reject" />
                      <button className="btn-outline py-1.5">Reject</button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Open disputes ({disputes.length})</h2>
          {disputes.length === 0 ? (
            <p className="card mt-3 p-5 text-sm text-slate-500">No disputes.</p>
          ) : (
            <div className="card mt-3 divide-y divide-slate-100">
              {disputes.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                  <div>
                    <p className="font-medium text-navy-900">Order #{o.id.slice(0, 8)} · {formatNaira(o.totalNaira)}</p>
                    <p className="text-slate-600">{o.disputeReason}</p>
                  </div>
                  <StatusPill status={o.status} />
                </div>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Equipment rental disputes ({rentalDisputes.length})</h2>
          {rentalDisputes.length === 0 ? (
            <p className="card mt-3 p-5 text-sm text-slate-500">No disputes.</p>
          ) : (
            <div className="card mt-3 divide-y divide-slate-100">
              {rentalDisputes.map((r) => (
                <Link key={r.id} href={`/rentals/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm hover:bg-slate-50">
                  <span>
                    <span className="block font-medium text-navy-900">Rental #{r.id.slice(0, 8)} · {formatNaira(r.rentNaira + r.depositNaira)} held</span>
                    <span className="text-slate-600">{r.disputeReason}</span>
                  </span>
                  <StatusPill status={r.status} />
                </Link>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Exchange rates for build-from-abroad</h2>
          <p className="text-sm text-slate-500">Indicative naira rates used to show amounts in foreign currency. Payments are still made in naira.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CURRENCIES.map((c) => (
              <form key={c.code} action={saveFxRate} className="card p-4">
                <input type="hidden" name="currency" value={c.code} />
                <label className="label" htmlFor={`rate-${c.code}`}>₦ per 1 {c.code}</label>
                <input id={`rate-${c.code}`} name="rate" type="number" min={1} defaultValue={fx[c.code].rate} className="input" />
                <p className="mt-1 text-xs text-slate-500">{fx[c.code].updatedAt ? `Updated ${fx[c.code].updatedAt!.toLocaleDateString("en-NG")}` : "Default value — not set yet"}</p>
                <button className="btn-outline mt-2 w-full py-1.5">Save</button>
              </form>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
