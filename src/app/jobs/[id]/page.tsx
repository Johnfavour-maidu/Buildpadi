import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getBadges, getRatings } from "@/lib/queries";
import { isUuid, tradeName } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { RatingLine, SetupNotice, StatusPill, VerifiedBadges } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { awardBid, closeJob, withdrawBid } from "@/app/actions/jobs";
import { BidForm } from "./bid-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Job" };

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const { jobs, bids, users, proProfiles } = schema;
  const [job, user] = await Promise.all([db().query.jobs.findFirst({ where: eq(jobs.id, id) }), getSession()]);
  if (!job) notFound();
  const isClient = user?.id === job.clientId;

  const bidRows = await db()
    .select({
      bid: bids,
      name: users.name,
      trade: proProfiles.trade,
      years: proProfiles.yearsExperience,
      city: proProfiles.city,
    })
    .from(bids)
    .innerJoin(users, eq(users.id, bids.proId))
    .leftJoin(proProfiles, eq(proProfiles.userId, bids.proId))
    .where(eq(bids.jobId, id))
    .orderBy(asc(bids.amountNaira));
  const liveBids = bidRows.filter((b) => b.bid.status !== "withdrawn");
  const myBid = user ? bidRows.find((b) => b.bid.proId === user.id && b.bid.status !== "withdrawn") : undefined;
  const proIds = liveBids.map((b) => b.bid.proId);
  const [badges, ratings] = isClient ? await Promise.all([getBadges(proIds), getRatings(proIds)]) : [new Map(), new Map()];
  const isOpen = job.status === "open" && job.closesOn >= new Date().toISOString().slice(0, 10);

  return (
    <div className="container-bp py-10">
      <Link href="/jobs" className="text-sm text-slate-500 hover:text-navy-900">← All jobs</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{job.title}</h1>
          <p className="text-slate-500">
            {tradeName(job.trade)} · {job.location}, {job.city}
          </p>
        </div>
        <StatusPill status={job.status} />
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <div className="card p-5">
            <p className="whitespace-pre-line text-slate-700">{job.description}</p>
            <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Budget</dt>
                <dd className="font-medium text-navy-900">
                  {job.budgetMinNaira || job.budgetMaxNaira
                    ? `${job.budgetMinNaira ? formatNaira(job.budgetMinNaira) : ""}${job.budgetMinNaira && job.budgetMaxNaira ? " – " : ""}${job.budgetMaxNaira ? formatNaira(job.budgetMaxNaira) : ""}`
                    : "Not stated"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Bids close</dt>
                <dd className="font-medium text-navy-900">{formatDate(job.closesOn)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Bids received</dt>
                <dd className="font-medium text-navy-900">{liveBids.length}</dd>
              </div>
            </dl>
            {job.drawingsUrl && (
              <a href={job.drawingsUrl} target="_blank" rel="noopener noreferrer" className="btn-outline mt-4">
                View drawings
              </a>
            )}
          </div>

          {isClient && (
            <section>
              <h2 className="text-lg font-semibold text-navy-900">Compare bids</h2>
              <p className="text-sm text-slate-500">Sorted from lowest price. Check ratings and badges, not just price.</p>
              {liveBids.length === 0 ? (
                <p className="card mt-3 p-5 text-sm text-slate-500">No bids yet. Professionals in {job.city} can see your job now.</p>
              ) : (
                <div className="card mt-3 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500 uppercase">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Professional</th>
                        <th className="px-4 py-3 text-right font-semibold">Price</th>
                        <th className="px-4 py-3 text-right font-semibold">Time</th>
                        <th className="px-4 py-3 font-semibold">Track record</th>
                        <th className="px-4 py-3"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 align-top">
                      {liveBids.map(({ bid, name, trade, years }) => (
                        <tr key={bid.id}>
                          <td className="px-4 py-3">
                            <Link href={`/pros/${bid.proId}`} className="font-medium text-navy-900 hover:underline">{name}</Link>
                            <p className="text-xs text-slate-500">{trade ? tradeName(trade) : ""}{years ? ` · ${years} yrs` : ""}</p>
                            <details className="mt-1">
                              <summary className="cursor-pointer text-xs text-leaf-600">Read their proposal</summary>
                              <p className="mt-1 max-w-sm text-xs whitespace-pre-line text-slate-600">{bid.message}</p>
                            </details>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-navy-900">{formatNaira(bid.amountNaira)}</td>
                          <td className="px-4 py-3 text-right">{bid.durationWeeks} wks</td>
                          <td className="space-y-1 px-4 py-3">
                            <RatingLine rating={ratings.get(bid.proId) ?? { average: 0, count: 0 }} />
                            <div><VerifiedBadges badges={badges.get(bid.proId) ?? []} compact /></div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {bid.status === "accepted" ? (
                              <StatusPill status="accepted" />
                            ) : job.status === "open" ? (
                              <form action={awardBid}>
                                <input type="hidden" name="bidId" value={bid.id} />
                                <SubmitButton className="btn-primary py-1.5" pendingText="Awarding…">Choose</SubmitButton>
                              </form>
                            ) : (
                              <StatusPill status={bid.status} />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {job.status === "awarded" && job.projectId && (
                <Link href={`/projects/${job.projectId}`} className="btn-navy mt-4">Go to the project</Link>
              )}
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {isClient ? (
            <div className="card p-5 text-sm text-slate-600">
              <p className="font-semibold text-navy-900">This is your job</p>
              <p className="mt-1">
                When you choose a bid, we set up a tracked project with that professional, split into
                stages you pay for one at a time.
              </p>
              {job.status === "open" && (
                <form action={closeJob} className="mt-4">
                  <input type="hidden" name="jobId" value={job.id} />
                  <button className="text-sm text-slate-500 hover:text-red-600">Close without choosing</button>
                </form>
              )}
            </div>
          ) : !user ? (
            <div className="card p-5">
              <p className="text-sm text-slate-600">Log in with a professional account to bid on this job.</p>
              <Link href={`/login?next=/jobs/${job.id}`} className="btn-primary mt-3 w-full">Log in to bid</Link>
            </div>
          ) : myBid ? (
            <div className="card p-5 text-sm">
              <p className="font-semibold text-navy-900">Your bid</p>
              <p className="mt-1 text-slate-600">
                {formatNaira(myBid.bid.amountNaira)} · {myBid.bid.durationWeeks} weeks
              </p>
              <div className="mt-2"><StatusPill status={myBid.bid.status} label={myBid.bid.status === "submitted" ? "Bid sent" : undefined} /></div>
              {myBid.bid.status === "submitted" && (
                <form action={withdrawBid} className="mt-4">
                  <input type="hidden" name="bidId" value={myBid.bid.id} />
                  <button className="text-sm text-slate-500 hover:text-red-600">Withdraw bid</button>
                </form>
              )}
            </div>
          ) : user.role !== "pro" ? (
            <div className="card p-5 text-sm text-slate-600">Only professional accounts can bid on jobs.</div>
          ) : isOpen ? (
            <div className="card p-5">
              <p className="font-semibold text-navy-900">Send your bid</p>
              <BidForm jobId={job.id} />
            </div>
          ) : (
            <div className="card p-5 text-sm text-slate-600">This job is no longer taking bids.</div>
          )}
        </aside>
      </div>
    </div>
  );
}
