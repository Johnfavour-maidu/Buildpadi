import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatNaira } from "@/lib/format";
import { PageHeader, SetupNotice } from "@/components/ui";
import { declineApplication, markReviewing, recordOffer } from "@/app/actions/finance";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Financing · Admin" };

export default async function AdminFinancingPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/admin/financing");
  if (user.role !== "admin") notFound();
  const { financeApplications, users } = schema;
  const rows = await db()
    .select({ a: financeApplications, name: users.name, phone: users.phone, email: users.email })
    .from(financeApplications)
    .innerJoin(users, eq(users.id, financeApplications.userId))
    .where(inArray(financeApplications.status, ["submitted", "reviewing"]))
    .orderBy(desc(financeApplications.createdAt));

  return (
    <>
      <PageHeader eyebrow="Admin" title="Financing applications">
        Pass each application to a partner lender, then record the lender&apos;s exact offer. Never enter terms the lender hasn&apos;t given in writing.
      </PageHeader>
      <div className="container-bp space-y-4 py-8">
        <Link href="/admin" className="text-sm text-slate-500 hover:text-navy-900">← Admin home</Link>
        {rows.length === 0 && <p className="card p-6 text-sm text-slate-500">No open applications.</p>}
        {rows.map(({ a, name, phone, email }) => (
          <div key={a.id} className="card p-5">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-semibold text-navy-900">{a.type === "materials" ? "Pay later (materials)" : "Project financing"} · {formatNaira(a.amountNaira)} over {a.tenorMonths} months</p>
              <span className="text-xs text-slate-500">{a.status} · {formatDate(a.createdAt)}</span>
            </div>
            <p className="text-xs text-slate-500">{name} · {phone} · {email} · {a.employment} · {a.monthlyIncomeBand}</p>
            <p className="mt-2 text-sm whitespace-pre-line text-slate-700">{a.purpose}</p>
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              {a.status === "submitted" && (
                <form action={markReviewing} className="flex flex-wrap gap-2">
                  <input type="hidden" name="applicationId" value={a.id} />
                  <input name="partnerName" className="input w-60" placeholder="Partner lender name" />
                  <button className="btn-outline">Sent to lender</button>
                </form>
              )}
              <form action={recordOffer} className="grid gap-2 sm:grid-cols-4">
                <input type="hidden" name="applicationId" value={a.id} />
                <input name="partnerName" required defaultValue={a.partnerName ?? ""} className="input" placeholder="Lender" />
                <input name="offerAmountNaira" type="number" min={1} required className="input" placeholder="Amount ₦" />
                <input name="offerMonthlyNaira" type="number" min={1} required className="input" placeholder="Monthly ₦" />
                <input name="offerTenorMonths" type="number" min={1} required className="input" placeholder="Months" />
                <textarea name="offerTerms" required minLength={10} rows={2} className="input sm:col-span-3" placeholder="Rate, fees and conditions exactly as the lender stated them" />
                <button className="btn-primary">Send offer</button>
              </form>
              <form action={declineApplication} className="flex flex-wrap gap-2">
                <input type="hidden" name="applicationId" value={a.id} />
                <input name="adminNote" className="input flex-1" placeholder="Reason to share with the applicant (optional)" />
                <button className="btn-outline">Not approved</button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
