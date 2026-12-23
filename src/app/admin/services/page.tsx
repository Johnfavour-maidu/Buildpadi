import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SERVICES } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { PageHeader, SetupNotice, StatusPill } from "@/components/ui";
import { adminCancelService, completeService, quoteService, scheduleService } from "@/app/actions/services";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Service requests · Admin" };

export default async function AdminServicesPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/admin/services");
  if (user.role !== "admin") notFound();
  const { serviceRequests, users } = schema;
  const rows = await db()
    .select({ r: serviceRequests, name: users.name, phone: users.phone, email: users.email })
    .from(serviceRequests)
    .innerJoin(users, eq(users.id, serviceRequests.userId))
    .where(inArray(serviceRequests.status, ["submitted", "quoted", "paid", "scheduled"]))
    .orderBy(desc(serviceRequests.createdAt));

  return (
    <>
      <PageHeader eyebrow="Admin" title="Service requests">Price each request, schedule it once paid, then post the result to release payment.</PageHeader>
      <div className="container-bp space-y-4 py-8">
        <Link href="/admin" className="text-sm text-slate-500 hover:text-navy-900">← Admin home</Link>
        {rows.length === 0 && <p className="card p-6 text-sm text-slate-500">No open requests.</p>}
        {rows.map(({ r, name, phone, email }) => (
          <div key={r.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-navy-900">{SERVICES[r.type].name} · {r.city}</p>
                <p className="text-xs text-slate-500">{name} · {phone} · {email} · {formatDate(r.createdAt)}</p>
              </div>
              <StatusPill status={r.status} label={r.status === "submitted" ? "New" : undefined} />
            </div>
            <p className="mt-3 text-sm text-slate-700"><strong>{r.location}</strong>{r.preferredDate ? ` · prefers ${formatDate(r.preferredDate)}` : ""}</p>
            {r.extra && <p className="text-xs text-slate-500">{Object.entries(JSON.parse(r.extra) as Record<string, string>).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>}
            <p className="mt-2 text-sm whitespace-pre-line text-slate-600">{r.details}</p>

            <div className="mt-4 border-t border-slate-100 pt-4">
              {["submitted", "quoted"].includes(r.status) && (
                <form action={quoteService} className="grid gap-2 sm:grid-cols-[160px_1fr_auto]">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input name="quoteNaira" type="number" min={1} required defaultValue={r.quoteNaira ?? ""} className="input" placeholder="Price ₦" />
                  <input name="quoteNote" defaultValue={r.quoteNote ?? ""} className="input" placeholder="What's included" />
                  <button className="btn-navy">{r.status === "quoted" ? "Update quote" : "Send quote"}</button>
                </form>
              )}
              {r.status === "paid" && (
                <form action={scheduleService} className="flex flex-wrap gap-2">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input name="scheduledFor" type="date" required className="input w-48" />
                  <button className="btn-navy">Schedule</button>
                  <span className="self-center text-sm text-slate-500">Paid {formatNaira(r.quoteNaira ?? 0)}</span>
                </form>
              )}
              {["paid", "scheduled"].includes(r.status) && (
                <form action={completeService} className="mt-3 space-y-2">
                  <input type="hidden" name="requestId" value={r.id} />
                  <textarea name="reportNote" required minLength={5} rows={3} className="input" placeholder="Summary of findings for the customer" />
                  <input name="reportUrl" type="url" className="input" placeholder="Link to the full report (optional)" />
                  {r.type === "quality_test" && r.productId && (
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="checkbox" name="passed" className="accent-leaf-500" /> Passed — give the product a &ldquo;tested&rdquo; badge
                    </label>
                  )}
                  <button className="btn-primary">Post result &amp; release payment</button>
                </form>
              )}
              <form action={adminCancelService} className="mt-3">
                <input type="hidden" name="requestId" value={r.id} />
                <button className="text-xs text-slate-500 hover:text-red-600">Cancel{["paid", "scheduled"].includes(r.status) ? " and refund" : ""}</button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
