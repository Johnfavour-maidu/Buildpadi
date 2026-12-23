import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { isUuid } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { SetupNotice, StatusPill } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { closeGroupBuy, leaveGroupBuy } from "@/app/actions/groupbuys";
import { PledgeForm } from "./pledge-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Group deal" };

export default async function GroupBuyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const { groupBuys, groupBuyPledges, products, supplierProfiles } = schema;
  const [row] = await db()
    .select({ gb: groupBuys, product: products, supplier: supplierProfiles })
    .from(groupBuys)
    .innerJoin(products, eq(products.id, groupBuys.productId))
    .innerJoin(supplierProfiles, eq(supplierProfiles.userId, groupBuys.supplierId))
    .where(eq(groupBuys.id, id));
  if (!row) notFound();
  const { gb, product, supplier } = row;
  const user = await getSession();
  const pledges = await db().select().from(groupBuyPledges).where(eq(groupBuyPledges.groupBuyId, id));
  const got = pledges.reduce((t, p) => t + p.quantity, 0);
  const pct = Math.min(100, Math.round((got / gb.targetQuantity) * 100));
  const mine = user ? pledges.find((p) => p.userId === user.id) : undefined;
  const isSupplier = user?.id === gb.supplierId;
  const today = new Date().toISOString().slice(0, 10);
  const isOpen = gb.status === "open" && gb.closesOn >= today;

  return (
    <div className="container-bp max-w-4xl py-10">
      <Link href="/group-buys" className="text-sm text-slate-500 hover:text-navy-900">← All group deals</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{product.name}</h1>
          <p className="text-slate-500">{supplier.businessName} · {supplier.city}</p>
        </div>
        <StatusPill status={gb.status} label={gb.status === "open" ? "Open" : undefined} />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <div className="card p-6">
            <p className="text-3xl font-bold text-navy-900">
              {formatNaira(gb.dealPriceNaira)} <span className="text-base font-normal text-slate-500">per {product.unit}</span>
            </p>
            <p className="text-sm text-slate-500">
              Normally <span className="line-through">{formatNaira(product.priceNaira)}</span> · you save {formatNaira(product.priceNaira - gb.dealPriceNaira)} per {product.unit}
            </p>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-leaf-500" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 flex justify-between text-sm text-slate-600">
              <span><strong className="text-navy-900">{got.toLocaleString()}</strong> of {gb.targetQuantity.toLocaleString()} {product.unit}s pledged · {pledges.length} buyers</span>
              <span>Closes {formatDate(gb.closesOn)}</span>
            </p>
          </div>
          <div className="card p-5 text-sm leading-relaxed text-slate-600">
            <p className="font-semibold text-navy-900">How it works</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Say how many you want. Nothing is charged now.</li>
              <li>When the deal closes, if the group has reached {gb.targetQuantity.toLocaleString()} {product.unit}s, your order is created at the group price.</li>
              <li>You pay safely, and the money is released when your delivery arrives.</li>
              <li>If the target isn&apos;t reached, the deal ends and nobody pays.</li>
            </ol>
          </div>
        </div>

        <aside className="card space-y-3 p-5 md:self-start">
          {isSupplier ? (
            <>
              <p className="text-sm font-semibold text-navy-900">Your deal</p>
              {gb.status === "open" ? (
                <>
                  <p className="text-sm text-slate-600">
                    {got >= gb.targetQuantity ? "Target reached. Close the deal to create everyone's orders." : "When you close the deal before the target is reached, it ends and nobody is charged."}
                  </p>
                  <form action={closeGroupBuy}>
                    <input type="hidden" name="groupBuyId" value={gb.id} />
                    <SubmitButton className={got >= gb.targetQuantity ? "btn-primary w-full" : "btn-outline w-full"} pendingText="Closing…">
                      {got >= gb.targetQuantity ? "Close & create orders" : "End deal"}
                    </SubmitButton>
                  </form>
                </>
              ) : gb.status === "succeeded" ? (
                <Link href="/orders" className="btn-navy w-full">See the orders</Link>
              ) : (
                <p className="text-sm text-slate-600">This deal has ended.</p>
              )}
            </>
          ) : mine ? (
            <>
              <p className="text-sm font-semibold text-navy-900">You&apos;re in for {mine.quantity.toLocaleString()} {product.unit}s</p>
              {mine.orderId ? (
                <Link href={`/orders/${mine.orderId}`} className="btn-primary w-full">Pay for your order</Link>
              ) : gb.status === "open" ? (
                <form action={leaveGroupBuy}>
                  <input type="hidden" name="groupBuyId" value={gb.id} />
                  <button className="text-sm text-slate-500 hover:text-red-600">Leave this deal</button>
                </form>
              ) : (
                <p className="text-sm text-slate-600">The target wasn&apos;t reached, so you weren&apos;t charged.</p>
              )}
            </>
          ) : !user ? (
            <>
              <p className="text-sm text-slate-600">Log in to join this deal.</p>
              <Link href={`/login?next=/group-buys/${gb.id}`} className="btn-primary w-full">Log in to join</Link>
            </>
          ) : isOpen ? (
            <PledgeForm groupBuyId={gb.id} unit={product.unit} price={gb.dealPriceNaira} />
          ) : (
            <p className="text-sm text-slate-600">This deal is closed.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
