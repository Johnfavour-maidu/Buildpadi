import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isUuid } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { SetupNotice, StatusPill } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { respondToOffer, withdrawApplication } from "@/app/actions/finance";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Financing application" };

const STATUS: Record<string, [string, string]> = {
  submitted: ["requested", "Received"],
  reviewing: ["scheduled", "With the lender"],
  offered: ["quoted", "Offer ready"],
  accepted: ["approved", "Accepted"],
  declined: ["cancelled", "Not approved"],
  withdrawn: ["cancelled", "Withdrawn"],
};

export default async function FinanceAppPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const user = await requireUser(`/financing/${id}`);
  const a = await db().query.financeApplications.findFirst({ where: eq(schema.financeApplications.id, id) });
  if (!a || (a.userId !== user.id && user.role !== "admin")) notFound();

  return (
    <div className="container-bp max-w-3xl py-10">
      <Link href="/financing" className="text-sm text-slate-500 hover:text-navy-900">← Financing</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy-900">{a.type === "materials" ? "Pay later for materials" : "Project financing"}</h1>
        <StatusPill status={STATUS[a.status][0]} label={STATUS[a.status][1]} />
      </div>
      <p className="text-slate-500">Applied {formatDate(a.createdAt)}</p>

      <dl className="card mt-6 grid gap-4 p-5 text-sm sm:grid-cols-3">
        <div><dt className="text-xs text-slate-500">You asked for</dt><dd className="text-lg font-bold text-navy-900">{formatNaira(a.amountNaira)}</dd></div>
        <div><dt className="text-xs text-slate-500">Over</dt><dd className="text-lg font-bold text-navy-900">{a.tenorMonths} months</dd></div>
        <div><dt className="text-xs text-slate-500">Income</dt><dd className="text-slate-800">{a.employment} · {a.monthlyIncomeBand}</dd></div>
        <div className="sm:col-span-3"><dt className="text-xs text-slate-500">Purpose</dt><dd className="whitespace-pre-line text-slate-800">{a.purpose}</dd></div>
      </dl>

      {["submitted", "reviewing"].includes(a.status) && (
        <div className="card mt-5 p-5 text-sm text-slate-600">
          <p>
            {a.status === "submitted"
              ? "We've received your application and are matching it with a partner lender."
              : `${a.partnerName ?? "A partner lender"} is reviewing your application. They may call you for more details.`}
          </p>
          <form action={withdrawApplication} className="mt-3">
            <input type="hidden" name="applicationId" value={a.id} />
            <button className="text-slate-500 hover:text-red-600">Withdraw application</button>
          </form>
        </div>
      )}

      {a.offerAmountNaira && (
        <div className="mt-5 rounded-xl border border-leaf-100 bg-leaf-50 p-5">
          <p className="text-xs font-semibold tracking-wider text-leaf-700 uppercase">Offer from {a.partnerName}</p>
          <dl className="mt-3 grid gap-4 sm:grid-cols-3">
            <div><dt className="text-xs text-slate-500">Amount</dt><dd className="text-xl font-bold text-navy-900">{formatNaira(a.offerAmountNaira)}</dd></div>
            <div><dt className="text-xs text-slate-500">Monthly repayment</dt><dd className="text-xl font-bold text-navy-900">{formatNaira(a.offerMonthlyNaira ?? 0)}</dd></div>
            <div><dt className="text-xs text-slate-500">For</dt><dd className="text-xl font-bold text-navy-900">{a.offerTenorMonths} months</dd></div>
          </dl>
          <p className="mt-2 text-sm text-slate-600">
            Total you would repay: <strong className="text-navy-900">{formatNaira((a.offerMonthlyNaira ?? 0) * (a.offerTenorMonths ?? 0))}</strong>
          </p>
          <div className="mt-3 rounded-lg bg-white p-3 text-sm whitespace-pre-line text-slate-700">{a.offerTerms}</div>
          {a.status === "offered" && a.userId === user.id && (
            <div className="mt-4 flex flex-wrap gap-2">
              <form action={respondToOffer}>
                <input type="hidden" name="applicationId" value={a.id} />
                <input type="hidden" name="decision" value="accept" />
                <SubmitButton className="btn-primary">Accept this offer</SubmitButton>
              </form>
              <form action={respondToOffer}>
                <input type="hidden" name="applicationId" value={a.id} />
                <input type="hidden" name="decision" value="decline" />
                <SubmitButton className="btn-outline">No thanks</SubmitButton>
              </form>
            </div>
          )}
          {a.status === "accepted" && (
            <p className="mt-4 text-sm font-medium text-leaf-700">
              Accepted. {a.partnerName} will contact you to complete its checks and sign the loan agreement before paying out.
            </p>
          )}
        </div>
      )}

      {a.status === "declined" && (
        <div className="card mt-5 p-5 text-sm text-slate-600">
          <p className="font-semibold text-navy-900">The lender couldn&apos;t approve this application</p>
          {a.adminNote && <p className="mt-1">{a.adminNote}</p>}
          <p className="mt-2">You can apply again later, or for a smaller amount.</p>
        </div>
      )}
    </div>
  );
}
