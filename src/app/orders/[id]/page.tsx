import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime, formatNaira, whatsappLink } from "@/lib/format";
import { SetupNotice, StatusPill } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ReviewForm } from "@/components/review-form";
import { TestModeBanner } from "@/components/test-mode-banner";
import { cancelOrder, disputeOrder, markDelivered, payOrder, releaseOrder, reviewOrder } from "@/app/actions/orders";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order" };

const STEPS = [
  { key: "awaiting_payment", label: "Order placed" },
  { key: "in_escrow", label: "Paid · held safely" },
  { key: "delivered", label: "Delivered" },
  { key: "released", label: "Confirmed · seller paid" },
];

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(`/orders/${id}`);
  const { orders, orderItems, users, supplierProfiles, escrowLedger, reviews } = schema;

  const order = await db().query.orders.findFirst({ where: eq(orders.id, id) });
  if (!order || (order.buyerId !== user.id && order.supplierId !== user.id)) notFound();
  const isBuyer = order.buyerId === user.id;

  const [items, supplier, buyer, ledger, myReview, seller] = await Promise.all([
    db().select().from(orderItems).where(eq(orderItems.orderId, id)),
    db().query.supplierProfiles.findFirst({ where: eq(supplierProfiles.userId, order.supplierId) }),
    db().query.users.findFirst({ where: eq(users.id, order.buyerId) }),
    db().select().from(escrowLedger).where(eq(escrowLedger.orderId, id)).orderBy(asc(escrowLedger.createdAt)),
    db().query.reviews.findFirst({ where: and(eq(reviews.orderId, id), eq(reviews.reviewerId, user.id)) }),
    db().query.users.findFirst({ where: eq(users.id, order.supplierId) }),
  ]);
  const sellerName = supplier?.businessName ?? seller?.name ?? "Seller";

  const stepIndex = STEPS.findIndex((s) => s.key === order.status);
  const other = isBuyer
    ? { name: sellerName, phone: supplier?.whatsapp ?? seller?.phone }
    : { name: buyer?.name ?? "Buyer", phone: buyer?.phone };

  return (
    <div className="container-bp max-w-4xl py-10">
      <Link href="/orders" className="text-sm text-slate-500 hover:text-navy-900">← My orders</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy-900">Order #{order.id.slice(0, 8)}</h1>
        <StatusPill status={order.status} />
      </div>

      {/* Progress */}
      {stepIndex >= 0 && (
        <ol className="mt-6 grid grid-cols-4 gap-2">
          {STEPS.map((s, i) => (
            <li key={s.key}>
              <div className={`h-1.5 rounded-full ${i <= stepIndex ? "bg-leaf-500" : "bg-slate-200"}`} />
              <p className={`mt-2 text-xs ${i <= stepIndex ? "font-medium text-navy-900" : "text-slate-400"}`}>{s.label}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <div className="card">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {items.map((it) => (
                  <tr key={it.id}>
                    <td className="p-4">
                      <p className="font-medium text-navy-900">{it.name}</p>
                      <p className="text-xs text-slate-500">{it.quantity} {it.unit}s × {formatNaira(it.unitPriceNaira)}</p>
                    </td>
                    <td className="p-4 text-right font-semibold">{formatNaira(it.quantity * it.unitPriceNaira)}</td>
                  </tr>
                ))}
                <tr>
                  <td className="p-4 font-semibold text-navy-900">Total</td>
                  <td className="p-4 text-right text-lg font-bold text-navy-900">{formatNaira(order.totalNaira)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="card p-4 text-sm">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Deliver to</p>
            <p className="mt-1 text-slate-700">{order.deliveryAddress}</p>
          </div>

          {order.status === "disputed" && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <strong>Dispute raised:</strong> {order.disputeReason}. The money stays held while the Buildpadi team reviews it.
            </div>
          )}

          {ledger.length > 0 && (
            <div className="card p-4">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Payment record</p>
              <ul className="mt-2 space-y-1 text-sm">
                {ledger.map((l) => (
                  <li key={l.id} className="flex justify-between">
                    <span className="text-slate-600">
                      {l.type === "hold" ? "Paid into safe hold" : l.type === "release" ? "Released to seller" : "Refunded"} ·{" "}
                      {formatDateTime(l.createdAt)}
                    </span>
                    <span className="font-medium">{formatNaira(l.amountNaira)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isBuyer && order.status === "released" && !myReview && (
            <div className="card p-5">
              <ReviewForm action={reviewOrder} hidden={{ orderId: order.id }} subjectName={sellerName} />
            </div>
          )}
        </div>

        {/* Actions */}
        <aside className="space-y-4">
          <TestModeBanner />
          <div className="card space-y-3 p-5">
            {isBuyer && order.status === "awaiting_payment" && (
              <>
                <form action={payOrder}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <SubmitButton className="btn-primary w-full" pendingText="Processing…">
                    Pay {formatNaira(order.totalNaira)} safely
                  </SubmitButton>
                </form>
                <p className="text-xs text-slate-500">Your money is held by Buildpadi until you confirm delivery.</p>
                {order.totalNaira >= 50000 && (
                  <Link href={`/financing/apply?order=${order.id}`} className="btn-outline w-full">Pay later instead</Link>
                )}
                <form action={cancelOrder}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <button className="w-full text-sm text-slate-500 hover:text-red-600">Cancel order</button>
                </form>
              </>
            )}
            {!isBuyer && order.status === "in_escrow" && (
              <form action={markDelivered}>
                <input type="hidden" name="orderId" value={order.id} />
                <SubmitButton className="btn-navy w-full">Mark as delivered</SubmitButton>
              </form>
            )}
            {!isBuyer && order.status === "awaiting_payment" && (
              <p className="text-sm text-slate-600">Waiting for the buyer to pay. Don&apos;t deliver before payment shows as held.</p>
            )}
            {isBuyer && ["in_escrow", "delivered"].includes(order.status) && (
              <>
                <form action={releaseOrder}>
                  <input type="hidden" name="orderId" value={order.id} />
                  <SubmitButton className="btn-primary w-full">I received everything — pay the seller</SubmitButton>
                </form>
                <details className="text-sm">
                  <summary className="cursor-pointer text-slate-500 hover:text-red-600">Something wrong? Raise a dispute</summary>
                  <form action={disputeOrder} className="mt-2 space-y-2">
                    <input type="hidden" name="orderId" value={order.id} />
                    <textarea name="reason" required minLength={5} rows={3} className="input" placeholder="e.g. 20 bags short, 5 broken tiles" />
                    <button className="btn-outline w-full">Submit dispute</button>
                  </form>
                </details>
              </>
            )}
            {order.status === "released" && <p className="text-sm text-leaf-700">This order is complete.</p>}
            {order.status === "cancelled" && <p className="text-sm text-slate-500">This order was cancelled.</p>}

            {other.phone && (
              <a href={whatsappLink(other.phone, `Hello, about Buildpadi order #${order.id.slice(0, 8)}`)} target="_blank" rel="noopener noreferrer" className="btn-outline w-full">
                WhatsApp {other.name}
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
