import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isUuid, SERVICES } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { SetupNotice, StatusPill } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { TestModeBanner } from "@/components/test-mode-banner";
import { cancelService, payService } from "@/app/actions/services";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Service request" };

const EXTRA_LABELS: Record<string, string> = {
  truckType: "Truck",
  dropoff: "Drop-off",
  plotSize: "Plot size",
  titleType: "Title document",
  buildingSize: "Building size",
  samples: "Samples",
};

const STEPS = [
  ["submitted", "Received"],
  ["quoted", "Price sent"],
  ["paid", "Paid · held safely"],
  ["scheduled", "Scheduled"],
  ["completed", "Done · report ready"],
] as const;

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const user = await requireUser(`/requests/${id}`);
  const r = await db().query.serviceRequests.findFirst({ where: eq(schema.serviceRequests.id, id) });
  if (!r || (r.userId !== user.id && user.role !== "admin")) notFound();
  const service = SERVICES[r.type];
  const extra: Record<string, string> = r.extra ? JSON.parse(r.extra) : {};
  const stepIndex = STEPS.findIndex(([k]) => k === r.status);

  return (
    <div className="container-bp max-w-4xl py-10">
      <Link href="/requests" className="text-sm text-slate-500 hover:text-navy-900">← My requests</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy-900">{service.name}</h1>
        <StatusPill status={r.status} label={r.status === "submitted" ? "Received" : undefined} />
      </div>

      {stepIndex >= 0 && (
        <ol className="mt-6 grid grid-cols-5 gap-2">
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
          <div className="card p-5 text-sm">
            <dl className="grid gap-3 sm:grid-cols-2">
              <div><dt className="text-xs text-slate-500">{r.type === "truck" ? "Pick-up" : "Location"}</dt><dd className="text-slate-800">{r.location}, {r.city}</dd></div>
              {r.preferredDate && <div><dt className="text-xs text-slate-500">Preferred date</dt><dd className="text-slate-800">{formatDate(r.preferredDate)}</dd></div>}
              {Object.entries(extra).map(([k, v]) => (
                <div key={k}><dt className="text-xs text-slate-500">{EXTRA_LABELS[k] ?? k}</dt><dd className="text-slate-800">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-4 border-t border-slate-100 pt-4 whitespace-pre-line text-slate-700">{r.details}</p>
          </div>

          {r.quoteNaira && (
            <div className="card p-5">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Quote</p>
              <p className="mt-1 text-2xl font-bold text-navy-900">{formatNaira(r.quoteNaira)}</p>
              {r.quoteNote && <p className="mt-2 text-sm text-slate-600">{r.quoteNote}</p>}
            </div>
          )}
          {r.scheduledFor && r.status !== "completed" && (
            <div className="card p-5 text-sm">
              <p className="font-semibold text-navy-900">Scheduled for {formatDate(r.scheduledFor)}</p>
              <p className="text-slate-600">Our partner will contact you on your phone number before the visit.</p>
            </div>
          )}
          {r.status === "completed" && (
            <div className="rounded-xl border border-leaf-100 bg-leaf-50 p-5">
              <p className="font-semibold text-navy-900">Result</p>
              <p className="mt-2 text-sm whitespace-pre-line text-slate-700">{r.reportNote}</p>
              {r.reportUrl && (
                <a href={r.reportUrl} target="_blank" rel="noopener noreferrer" className="btn-navy mt-4">Open the full report</a>
              )}
            </div>
          )}
        </div>
        <aside className="space-y-4">
          <TestModeBanner />
          <div className="card space-y-3 p-5 text-sm">
            {r.status === "submitted" && <p className="text-slate-600">We&apos;ve received your request. You&apos;ll see a price here, usually within one working day.</p>}
            {r.status === "quoted" && r.userId === user.id && (
              <form action={payService}>
                <input type="hidden" name="requestId" value={r.id} />
                <SubmitButton className="btn-primary w-full">Accept &amp; pay {formatNaira(r.quoteNaira ?? 0)} safely</SubmitButton>
              </form>
            )}
            {r.status === "paid" && <p className="text-slate-600">Paid and held safely. We&apos;re booking a date with our partner.</p>}
            {["submitted", "quoted"].includes(r.status) && r.userId === user.id && (
              <form action={cancelService}>
                <input type="hidden" name="requestId" value={r.id} />
                <button className="w-full text-slate-500 hover:text-red-600">Cancel request</button>
              </form>
            )}
            {r.status === "cancelled" && <p className="text-slate-500">This request was cancelled.</p>}
            {r.status === "completed" && <p className="text-leaf-700">Completed. The partner has been paid.</p>}
            {r.projectId && <Link href={`/projects/${r.projectId}`} className="btn-outline w-full">Back to the project</Link>}
          </div>
        </aside>
      </div>
    </div>
  );
}
