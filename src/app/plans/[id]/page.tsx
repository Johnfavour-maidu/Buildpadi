import type { Metadata } from "next";
import { resizePhoto } from "@/lib/photos";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getBadges, getPriceBoard, getRatings } from "@/lib/queries";
import { isUuid } from "@/lib/constants";
import { estimate } from "@/lib/estimator";
import { formatNaira } from "@/lib/format";
import { RatingLine, SetupNotice, VerifiedBadges } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { TestModeBanner } from "@/components/test-mode-banner";
import { buyPlan } from "@/app/actions/plans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "House plan" };

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const { housePlans, planPurchases, users } = schema;
  const [row] = await db()
    .select({ p: housePlans, architect: users.name })
    .from(housePlans)
    .innerJoin(users, eq(users.id, housePlans.architectId))
    .where(eq(housePlans.id, id));
  if (!row) notFound();
  const { p, architect } = row;
  const user = await getSession();
  const isArchitect = user?.id === p.architectId;
  const [owned, badges, ratings, board] = await Promise.all([
    user ? db().query.planPurchases.findFirst({ where: and(eq(planPurchases.planId, id), eq(planPurchases.buyerId, user.id)) }) : null,
    getBadges([p.architectId]),
    getRatings([p.architectId]),
    getPriceBoard("Lagos"),
  ]);
  if (!p.active && !isArchitect && !owned) notFound();
  const prices = Object.fromEntries(board.map((r) => [r.material, r.latest]));
  const est = estimate(p.floors > 1 ? "duplex" : "bungalow", p.floorAreaM2, prices, 30, 10);
  const demoPrices = board.some((r) => r.demo);

  return (
    <div className="container-bp py-10">
      <Link href="/plans" className="text-sm text-slate-500 hover:text-navy-900">← All plans</Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          {p.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resizePhoto(p.imageUrl, 1400, 875)} alt={p.title} className="card aspect-[16/10] w-full object-cover" />
          ) : (
            <div className="card flex aspect-[16/10] items-center justify-center bg-navy-50 text-navy-600">
              {p.bedrooms}-bedroom {p.floors > 1 ? "duplex" : "bungalow"}
            </div>
          )}
          <h1 className="mt-6 text-2xl font-bold text-navy-900">{p.title}</h1>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {[
              ["Bedrooms", p.bedrooms],
              ["Bathrooms", p.bathrooms],
              ["Floor area", `${p.floorAreaM2} m²`],
              ["Floors", p.floors],
            ].map(([k, v]) => (
              <div key={String(k)} className="card p-3">
                <dt className="text-xs text-slate-500">{k}</dt>
                <dd className="font-bold text-navy-900">{v}</dd>
              </div>
            ))}
          </dl>
          {(p.plotSize || p.style) && (
            <p className="mt-3 text-sm text-slate-600">{[p.style, p.plotSize].filter(Boolean).join(" · ")}</p>
          )}
          <p className="mt-5 leading-relaxed whitespace-pre-line text-slate-700">{p.description}</p>

          <section className="card mt-8 p-5">
            <h2 className="font-semibold text-navy-900">Roughly what it costs to build</h2>
            <p className="mt-1 text-3xl font-bold text-navy-900">{formatNaira(est.total)}</p>
            <p className="text-sm text-slate-500">
              Structure only (blocks, concrete, rods, roofing), with labour and a 10% contingency, at this week&apos;s Lagos prices.
              Finishing is extra.
              {demoPrices && " The price tracker currently holds sample data, so treat this as a demo."}
            </p>
            <Link href="/estimator" className="mt-3 inline-block text-sm font-semibold text-leaf-600">Adjust the estimate →</Link>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <TestModeBanner />
          <div className="card p-5">
            <p className="text-3xl font-bold text-navy-900">{formatNaira(p.priceNaira)}</p>
            <p className="text-sm text-slate-500">Full drawings for one building</p>
            <div className="mt-4">
              {owned || isArchitect ? (
                <div className="space-y-2">
                  {owned && <p className="rounded-lg bg-leaf-50 px-3 py-2 text-sm text-leaf-700">You own this plan.</p>}
                  <a href={p.planFileUrl} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">Open the drawings</a>
                  <Link href="/projects/new" className="btn-outline w-full">Start a project with it</Link>
                  <Link href="/jobs/new" className="btn-outline w-full">Get builder bids</Link>
                </div>
              ) : user ? (
                <form action={buyPlan}>
                  <input type="hidden" name="planId" value={p.id} />
                  <SubmitButton className="btn-primary w-full" pendingText="Processing…">Buy this plan</SubmitButton>
                </form>
              ) : (
                <Link href={`/login?next=/plans/${p.id}`} className="btn-primary w-full">Log in to buy</Link>
              )}
            </div>
            <p className="mt-3 text-xs text-slate-500">You&apos;ll still need a local approval and, for structural details, a structural engineer.</p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Architect</p>
            <Link href={`/pros/${p.architectId}`} className="mt-1 block font-semibold text-navy-900 hover:underline">{architect}</Link>
            <div className="mt-2"><RatingLine rating={ratings.get(p.architectId) ?? { average: 0, count: 0 }} /></div>
            <div className="mt-3"><VerifiedBadges badges={badges.get(p.architectId) ?? []} /></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
