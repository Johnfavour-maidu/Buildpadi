import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { formatDate, formatNaira } from "@/lib/format";
import { PageHeader, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pay later and financing" };

const STATUS: Record<string, [string, string]> = {
  submitted: ["requested", "Received"],
  reviewing: ["scheduled", "With the lender"],
  offered: ["quoted", "Offer ready"],
  accepted: ["approved", "Accepted"],
  declined: ["cancelled", "Not approved"],
  withdrawn: ["cancelled", "Withdrawn"],
};

export default async function FinancingPage() {
  const user = await getSession();
  const mine =
    user && hasDatabase()
      ? await db().select().from(schema.financeApplications).where(eq(schema.financeApplications.userId, user.id)).orderBy(desc(schema.financeApplications.createdAt))
      : [];

  return (
    <>
      <PageHeader eyebrow="Pay later & financing" title="Build now, spread the cost">
        Through partner banks and lenders, builders can buy materials now and pay over time, and
        homeowners can fund their project in stages instead of all at once.
      </PageHeader>
      <div className="container-bp space-y-10 py-10">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card flex flex-col p-6">
            <p className="eyebrow">For builders and contractors</p>
            <h2 className="mt-1 text-xl font-bold text-navy-900">Pay later for materials</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
              Get the cement, rods and blocks you need for a job today, and pay back over up to 12 months.
              Useful when a client&apos;s payment is due later than your materials are.
            </p>
            <Link href="/financing/apply?type=materials" className="btn-primary mt-5 w-fit">Apply for pay-later</Link>
          </div>
          <div className="card flex flex-col p-6">
            <p className="eyebrow">For homeowners</p>
            <h2 className="mt-1 text-xl font-bold text-navy-900">Project financing</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
              Spread the cost of building over a longer period. Money is paid into your Buildpadi project
              stage by stage, so it&apos;s only ever spent on work you&apos;ve approved.
            </p>
            <Link href="/financing/apply?type=project" className="btn-primary mt-5 w-fit">Apply for project financing</Link>
          </div>
        </div>

        <ol className="grid gap-6 md:grid-cols-4">
          {[
            ["Apply in minutes", "Tell us how much, for how long and what it's for."],
            ["We match a lender", "Your application goes to a licensed partner lender."],
            ["See the full offer", "The lender's amount, monthly repayment, rate and fees, before you agree to anything."],
            ["Accept or walk away", "If you accept, the lender completes its checks and pays out."],
          ].map(([t, b], i) => (
            <li key={t}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-leaf-500 text-sm font-bold text-white">{i + 1}</span>
              <p className="mt-3 font-semibold text-navy-900">{t}</p>
              <p className="mt-1 text-sm text-slate-600">{b}</p>
            </li>
          ))}
        </ol>

        <p className="rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-500">
          Buildpadi is not a lender. Loans are provided by licensed partner institutions, which set
          their own rates, fees and eligibility. Borrow only what you can repay. Missing repayments can
          affect your credit record.
        </p>

        {mine.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-navy-900">My applications</h2>
            <div className="card mt-3 divide-y divide-slate-100">
              {mine.map((a) => (
                <Link key={a.id} href={`/financing/${a.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50">
                  <span>
                    <span className="block font-medium text-navy-900">{a.type === "materials" ? "Pay later for materials" : "Project financing"} · {formatNaira(a.amountNaira)}</span>
                    <span className="text-xs text-slate-500">{a.tenorMonths} months · applied {formatDate(a.createdAt)}</span>
                  </span>
                  <StatusPill status={STATUS[a.status][0]} label={STATUS[a.status][1]} />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
