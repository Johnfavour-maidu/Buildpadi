import type { Metadata } from "next";
import { resizePhoto } from "@/lib/photos";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getBadges, getRatings } from "@/lib/queries";
import { equipmentCategoryName, isUuid } from "@/lib/constants";
import { formatDate, formatNaira, whatsappLink } from "@/lib/format";
import { RatingLine, SetupNotice, VerifiedBadges } from "@/components/ui";
import { BookingForm } from "./booking-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Equipment" };

export default async function EquipmentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const { equipment, users, rentals } = schema;
  const [row] = await db()
    .select({ e: equipment, owner: { name: users.name, phone: users.phone } })
    .from(equipment)
    .innerJoin(users, eq(users.id, equipment.ownerId))
    .where(eq(equipment.id, id));
  if (!row) notFound();
  const { e, owner } = row;
  const today = new Date().toISOString().slice(0, 10);
  const [user, badges, ratings, booked] = await Promise.all([
    getSession(),
    getBadges([e.ownerId]),
    getRatings([e.ownerId]),
    db()
      .select({ startDate: rentals.startDate, endDate: rentals.endDate })
      .from(rentals)
      .where(and(eq(rentals.equipmentId, id), inArray(rentals.status, ["confirmed", "paid", "on_hire"]), gte(rentals.endDate, today)))
      .orderBy(asc(rentals.startDate)),
  ]);

  return (
    <div className="container-bp py-10">
      <Link href="/equipment" className="text-sm text-slate-500 hover:text-navy-900">← All equipment</Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-2">
        <div>
          {e.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resizePhoto(e.imageUrl, 1100, 825)} alt={e.name} className="card aspect-[4/3] w-full object-cover" />
          ) : (
            <div className="card flex aspect-[4/3] items-center justify-center bg-navy-50 text-navy-600">{equipmentCategoryName(e.category)}</div>
          )}
          {e.description && <p className="mt-5 leading-relaxed whitespace-pre-line text-slate-600">{e.description}</p>}
          {booked.length > 0 && (
            <div className="card mt-5 p-4 text-sm">
              <p className="font-medium text-navy-900">Already booked</p>
              <ul className="mt-1 text-slate-600">
                {booked.map((b) => (
                  <li key={b.startDate + b.endDate}>{formatDate(b.startDate)} – {formatDate(b.endDate)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div>
          <p className="eyebrow">{equipmentCategoryName(e.category)}</p>
          <h1 className="mt-1 text-2xl font-bold text-navy-900">{e.name}</h1>
          <p className="mt-1 text-slate-500">{e.city}</p>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="card p-3"><dt className="text-xs text-slate-500">Per day</dt><dd className="font-bold text-navy-900">{formatNaira(e.dailyRateNaira)}</dd></div>
            <div className="card p-3"><dt className="text-xs text-slate-500">Per week</dt><dd className="font-bold text-navy-900">{e.weeklyRateNaira ? formatNaira(e.weeklyRateNaira) : "—"}</dd></div>
            <div className="card p-3"><dt className="text-xs text-slate-500">Refundable deposit</dt><dd className="font-bold text-navy-900">{formatNaira(e.depositNaira)}</dd></div>
            <div className="card p-3"><dt className="text-xs text-slate-500">Operator / day</dt><dd className="font-bold text-navy-900">{e.operatorAvailable && e.operatorDailyNaira ? formatNaira(e.operatorDailyNaira) : "Not offered"}</dd></div>
          </dl>

          <div className="card mt-6 p-5">
            {!user ? (
              <>
                <p className="text-sm text-slate-600">Log in to book this equipment.</p>
                <Link href={`/login?next=/equipment/${e.id}`} className="btn-primary mt-3 w-full">Log in to book</Link>
              </>
            ) : user.id === e.ownerId ? (
              <p className="text-sm text-slate-600">This is your listing. <Link href="/dashboard/equipment" className="font-semibold text-leaf-600">Manage it</Link></p>
            ) : (
              <BookingForm
                equipmentId={e.id}
                daily={e.dailyRateNaira}
                weekly={e.weeklyRateNaira}
                deposit={e.depositNaira}
                operatorDaily={e.operatorAvailable ? e.operatorDailyNaira : null}
              />
            )}
          </div>

          <div className="card mt-4 p-5">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Owner</p>
            <p className="mt-1 font-semibold text-navy-900">{owner.name}</p>
            <div className="mt-2"><RatingLine rating={ratings.get(e.ownerId) ?? { average: 0, count: 0 }} /></div>
            <div className="mt-3"><VerifiedBadges badges={badges.get(e.ownerId) ?? []} /></div>
            {owner.phone && (
              <a href={whatsappLink(owner.phone, `Hello, I saw your "${e.name}" on Buildpadi.`)} target="_blank" rel="noopener noreferrer" className="btn-outline mt-4 w-full">
                Ask on WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
