import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { categoryName, isUuid } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { SetupNotice, StatusPill } from "@/components/ui";
import { withdrawLeftover } from "@/app/actions/leftovers";
import { BuyLeftoverForm } from "./buy-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Leftover materials" };

export default async function LeftoverPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const [item, user] = await Promise.all([db().query.leftovers.findFirst({ where: eq(schema.leftovers.id, id) }), getSession()]);
  if (!item || (item.status === "withdrawn" && item.sellerId !== user?.id)) notFound();
  const isSeller = user?.id === item.sellerId;

  return (
    <div className="container-bp py-10">
      <Link href="/leftovers" className="text-sm text-slate-500 hover:text-navy-900">← All leftovers</Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-2">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt={item.title} className="card aspect-[4/3] w-full object-cover" />
        ) : (
          <div className="card flex aspect-[4/3] items-center justify-center bg-navy-50 text-navy-600">{categoryName(item.category)}</div>
        )}
        <div>
          <div className="flex items-center gap-3">
            <p className="eyebrow">{categoryName(item.category)}</p>
            {item.status !== "available" && <StatusPill status={item.status} />}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-navy-900">{item.title}</h1>
          <p className="text-slate-600">{item.quantity.toLocaleString()} {item.unit}</p>
          <p className="mt-3 text-3xl font-bold text-navy-900">{formatNaira(item.priceNaira)} <span className="text-base font-normal text-slate-500">for the whole lot</span></p>
          <dl className="mt-5 space-y-2 text-sm">
            <div><dt className="inline text-slate-500">Pick-up: </dt><dd className="inline text-slate-800">{item.pickupArea}, {item.city}</dd></div>
            {item.batchInfo && <div><dt className="inline text-slate-500">Manufacture date / batch: </dt><dd className="inline text-slate-800">{item.batchInfo}</dd></div>}
            {item.condition && <div><dt className="inline text-slate-500">Condition: </dt><dd className="inline text-slate-800">{item.condition}</dd></div>}
            <div><dt className="inline text-slate-500">Listed: </dt><dd className="inline text-slate-800">{formatDate(item.createdAt)}</dd></div>
          </dl>

          <div className="card mt-6 p-5">
            {isSeller ? (
              item.status === "available" ? (
                <form action={withdrawLeftover} className="space-y-2">
                  <p className="text-sm text-slate-600">This is your listing.</p>
                  <input type="hidden" name="id" value={item.id} />
                  <button className="btn-outline">Take it down</button>
                </form>
              ) : (
                <p className="text-sm text-slate-600">This listing is {item.status}. <Link href="/orders" className="font-semibold text-leaf-600">See your orders</Link></p>
              )
            ) : item.status !== "available" ? (
              <p className="text-sm text-slate-600">Sorry, this lot has already been {item.status === "sold" ? "sold" : "reserved"}.</p>
            ) : !user ? (
              <>
                <p className="text-sm text-slate-600">Log in to buy this lot.</p>
                <Link href={`/login?next=/leftovers/${item.id}`} className="btn-primary mt-3 w-full">Log in to buy</Link>
              </>
            ) : (
              <BuyLeftoverForm leftoverId={item.id} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
