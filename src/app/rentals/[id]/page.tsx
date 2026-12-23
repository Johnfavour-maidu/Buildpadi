import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isUuid } from "@/lib/constants";
import { formatDate, formatDateTime, formatNaira, whatsappLink } from "@/lib/format";
import { SetupNotice, StatusPill } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { TestModeBanner } from "@/components/test-mode-banner";
import { PhotoForm, PhotoInput } from "@/components/photo-form";
import {
  cancelRental,
  completeRental,
  disputeRental,
  handOver,
  markReturned,
  payRental,
  respondToRental,
} from "@/app/actions/rentals";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Rental" };

const STEPS = [
  ["requested", "Requested"],
  ["confirmed", "Owner confirmed"],
  ["paid", "Paid · held safely"],
  ["on_hire", "On hire"],
  ["returned", "Returned"],
  ["completed", "Completed"],
] as const;

export default async function RentalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const user = await requireUser(`/rentals/${id}`);
  const { rentals, equipment, users, escrowLedger } = schema;
  const r = await db().query.rentals.findFirst({ where: eq(rentals.id, id) });
  if (!r || (r.renterId !== user.id && r.ownerId !== user.id)) notFound();
  const isOwner = r.ownerId === user.id;
  const [item, other, ledger] = await Promise.all([
    db().query.equipment.findFirst({ where: eq(equipment.id, r.equipmentId) }),
    db().query.users.findFirst({ where: eq(users.id, isOwner ? r.renterId : r.ownerId) }),
    db().select().from(escrowLedger).where(eq(escrowLedger.rentalId, id)).orderBy(asc(escrowLedger.createdAt)),
  ]);
  const stepIndex = STEPS.findIndex(([k]) => k === r.status);

  return (
    <div className="container-bp max-w-4xl py-10">
      <Link href="/rentals" className="text-sm text-slate-500 hover:text-navy-900">← My rentals</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy-900">{item?.name ?? "Equipment"}</h1>
        <StatusPill status={r.status} />
      </div>
      <p className="text-slate-500">{formatDate(r.startDate)} – {formatDate(r.endDate)} · {r.days} day{r.days > 1 ? "s" : ""}{r.withOperator ? " · with operator" : ""}</p>

      {stepIndex >= 0 && (
        <ol className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STEPS.map(([k, label], i) => (
            <li key={k}>
              <div className={`h-1.5 rounded-full ${i <= stepIndex ? "bg-leaf-500" : "bg-slate-200"}`} />
              <p className={`mt-2 text-xs ${i <= stepIndex ? "font-medium text-navy-900" : "text-slate-400"}`}>{label}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          <dl className="card grid gap-3 p-5 text-sm sm:grid-cols-3">
            <div><dt className="text-xs text-slate-500">Hire charge</dt><dd className="text-lg font-bold text-navy-900">{formatNaira(r.rentNaira)}</dd></div>
            <div><dt className="text-xs text-slate-500">Refundable deposit</dt><dd className="text-lg font-bold text-navy-900">{formatNaira(r.depositNaira)}</dd></div>
            <div><dt className="text-xs text-slate-500">Site</dt><dd className="text-slate-700">{r.siteAddress}</dd></div>
          </dl>

          {(r.handoverPhotoUrl || r.returnPhotoUrl) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {r.handoverPhotoUrl && (
                <figure className="card overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.handoverPhotoUrl} alt="Condition at handover" className="aspect-[4/3] w-full object-cover" />
                  <figcaption className="p-3 text-xs text-slate-600"><strong>At handover.</strong> {r.handoverNote}</figcaption>
                </figure>
              )}
              {r.returnPhotoUrl && (
                <figure className="card overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.returnPhotoUrl} alt="Condition at return" className="aspect-[4/3] w-full object-cover" />
                  <figcaption className="p-3 text-xs text-slate-600"><strong>At return.</strong> {r.returnNote}</figcaption>
                </figure>
              )}
            </div>
          )}

          {r.status === "disputed" && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <strong>Problem reported:</strong> {r.disputeReason}. The money stays held while the Buildpadi team reviews the photos.
            </div>
          )}

          {ledger.length > 0 && (
            <div className="card p-4">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Payment record</p>
              <ul className="mt-2 space-y-1 text-sm">
                {ledger.map((l) => (
                  <li key={l.id} className="flex justify-between">
                    <span className="text-slate-600">
                      {l.type === "hold" ? "Paid into safe hold" : l.type === "release" ? "Hire charge released to owner" : "Deposit refunded to renter"} · {formatDateTime(l.createdAt)}
                    </span>
                    <span className="font-medium">{formatNaira(l.amountNaira)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <TestModeBanner />
          <div className="card space-y-3 p-5">
            {isOwner && r.status === "requested" && (
              <>
                <p className="text-sm text-slate-600">Can you supply this equipment for these dates?</p>
                <form action={respondToRental}>
                  <input type="hidden" name="rentalId" value={r.id} />
                  <input type="hidden" name="decision" value="accept" />
                  <SubmitButton className="btn-primary w-full">Accept booking</SubmitButton>
                </form>
                <form action={respondToRental}>
                  <input type="hidden" name="rentalId" value={r.id} />
                  <input type="hidden" name="decision" value="decline" />
                  <SubmitButton className="btn-outline w-full">Decline</SubmitButton>
                </form>
              </>
            )}
            {!isOwner && r.status === "requested" && <p className="text-sm text-slate-600">Waiting for the owner to confirm the dates.</p>}
            {!isOwner && r.status === "confirmed" && (
              <form action={payRental}>
                <input type="hidden" name="rentalId" value={r.id} />
                <SubmitButton className="btn-primary w-full">Pay {formatNaira(r.rentNaira + r.depositNaira)} safely</SubmitButton>
              </form>
            )}
            {!isOwner && ["requested", "confirmed"].includes(r.status) && (
              <form action={cancelRental}>
                <input type="hidden" name="rentalId" value={r.id} />
                <button className="w-full text-sm text-slate-500 hover:text-red-600">Cancel booking</button>
              </form>
            )}
            {isOwner && r.status === "confirmed" && <p className="text-sm text-slate-600">Waiting for the renter to pay. Don&apos;t hand over before payment shows as held.</p>}
            {isOwner && r.status === "paid" && (
              <PhotoForm action={handOver} submitLabel="Record handover">
                <input type="hidden" name="rentalId" value={r.id} />
                <p className="text-sm text-slate-600">Payment is held. Photograph the equipment as you hand it over.</p>
                <PhotoInput label="Condition photo" required />
                <textarea name="note" rows={2} className="input" placeholder="Hours meter, fuel level, any existing scratches" />
              </PhotoForm>
            )}
            {!isOwner && r.status === "paid" && <p className="text-sm text-slate-600">Paid. The owner will photograph the equipment when they hand it over.</p>}
            {r.status === "on_hire" && (
              <PhotoForm action={markReturned} submitLabel="Record return">
                <input type="hidden" name="rentalId" value={r.id} />
                <p className="text-sm text-slate-600">When the equipment goes back, photograph its condition.</p>
                <PhotoInput label="Condition photo" required />
                <textarea name="note" rows={2} className="input" placeholder="Anything to note about its condition" />
              </PhotoForm>
            )}
            {isOwner && r.status === "returned" && (
              <form action={completeRental}>
                <input type="hidden" name="rentalId" value={r.id} />
                <SubmitButton className="btn-primary w-full">It&apos;s fine — release payment</SubmitButton>
              </form>
            )}
            {!isOwner && r.status === "returned" && <p className="text-sm text-slate-600">Waiting for the owner to check the equipment. Your deposit is refunded when they confirm.</p>}
            {["paid", "on_hire", "returned"].includes(r.status) && (
              <details className="text-sm">
                <summary className="cursor-pointer text-slate-500 hover:text-red-600">{isOwner ? "Report damage or a problem" : "Report a problem"}</summary>
                <form action={disputeRental} className="mt-2 space-y-2">
                  <input type="hidden" name="rentalId" value={r.id} />
                  <textarea name="reason" required minLength={5} rows={3} className="input" placeholder="What went wrong?" />
                  <button className="btn-outline w-full">Submit</button>
                </form>
              </details>
            )}
            {r.status === "completed" && <p className="text-sm text-leaf-700">This rental is complete.</p>}
            {["declined", "cancelled"].includes(r.status) && <p className="text-sm text-slate-500">This booking was {r.status}.</p>}
            {other?.phone && (
              <a href={whatsappLink(other.phone, `Hello, about the ${item?.name ?? "equipment"} rental on Buildpadi`)} target="_blank" rel="noopener noreferrer" className="btn-outline w-full">
                WhatsApp {isOwner ? "renter" : "owner"}
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
