import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { loadProjectForPage } from "@/lib/project-access";
import { formatDate } from "@/lib/format";
import { SetupNotice } from "@/components/ui";
import { ProjectHeader } from "@/components/project-tabs";
import { PhotoForm, PhotoInput } from "@/components/photo-form";
import { addDelivery } from "@/app/actions/pm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Materials on site" };

export default async function MaterialsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  const { project } = await loadProjectForPage(id, `/projects/${id}/materials`);
  const rows = await db().select().from(schema.materialDeliveries).where(eq(schema.materialDeliveries.projectId, id)).orderBy(desc(schema.materialDeliveries.receivedOn));

  // Totals per material, so shortfalls across several deliveries are visible.
  const totals = new Map<string, { unit: string; ordered: number; received: number }>();
  for (const r of rows) {
    const key = `${r.material.trim().toLowerCase()}|${r.unit}`;
    const cur = totals.get(key) ?? { unit: r.unit, ordered: 0, received: 0 };
    cur.ordered += r.quantityOrdered;
    cur.received += r.quantityReceived;
    totals.set(key, cur);
  }
  const summary = [...totals.entries()].map(([k, v]) => ({ name: rows.find((r) => `${r.material.trim().toLowerCase()}|${r.unit}` === k)!.material, ...v }));
  const shortages = summary.filter((s) => s.received < s.ordered);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="container-bp py-10">
      <ProjectHeader project={project} active="/materials" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {shortages.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <p className="font-semibold">Short deliveries</p>
              <ul className="mt-1 list-disc pl-5">
                {shortages.map((s) => (
                  <li key={s.name}>{s.name}: {s.ordered.toLocaleString()} ordered, {s.received.toLocaleString()} arrived — <strong>{(s.ordered - s.received).toLocaleString()} {s.unit} missing</strong></li>
                ))}
              </ul>
            </div>
          )}
          {summary.length > 0 && (
            <section className="card overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Material</th>
                    <th className="px-4 py-3 text-right font-semibold">Ordered</th>
                    <th className="px-4 py-3 text-right font-semibold">Arrived</th>
                    <th className="px-4 py-3 text-right font-semibold">Difference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.map((s) => (
                    <tr key={s.name + s.unit}>
                      <td className="px-4 py-3 text-navy-900">{s.name}</td>
                      <td className="px-4 py-3 text-right">{s.ordered.toLocaleString()} {s.unit}</td>
                      <td className="px-4 py-3 text-right">{s.received.toLocaleString()} {s.unit}</td>
                      <td className={`px-4 py-3 text-right font-medium ${s.received < s.ordered ? "text-red-600" : "text-leaf-700"}`}>
                        {s.received < s.ordered ? `−${(s.ordered - s.received).toLocaleString()}` : "✓ complete"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          <section>
            <h2 className="font-semibold text-navy-900">Delivery log</h2>
            {rows.length === 0 ? (
              <p className="card mt-3 p-6 text-sm text-slate-500">
                Record every delivery as it arrives: what was ordered and what actually came off the truck. Shortfalls show up straight away.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {rows.map((r) => (
                  <li key={r.id} className="card flex gap-4 p-4">
                    {r.photoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.photoUrl} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                    )}
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium text-navy-900">
                        {r.quantityReceived.toLocaleString()} of {r.quantityOrdered.toLocaleString()} {r.unit} {r.material}
                        {r.quantityReceived < r.quantityOrdered && <span className="ml-2 text-red-600">({r.quantityOrdered - r.quantityReceived} short)</span>}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDate(r.receivedOn)}{r.supplier ? ` · from ${r.supplier}` : ""}{r.receivedBy ? ` · received by ${r.receivedBy}` : ""}
                      </p>
                      {r.note && <p className="mt-1 text-slate-600">{r.note}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <div className="card p-5 lg:self-start">
          <h2 className="font-semibold text-navy-900">Record a delivery</h2>
          <PhotoForm action={addDelivery} submitLabel="Record delivery" submitClassName="btn-navy w-full" className="mt-3 space-y-3">
            <input type="hidden" name="projectId" value={project.id} />
            <input name="material" required className="input" placeholder="e.g. Cement (50kg)" />
            <div className="grid grid-cols-3 gap-2">
              <input name="quantityOrdered" type="number" min={0} required className="input" placeholder="Ordered" />
              <input name="quantityReceived" type="number" min={0} required className="input" placeholder="Arrived" />
              <input name="unit" required className="input" placeholder="Unit" />
            </div>
            <input name="supplier" className="input" placeholder="Supplier" />
            <div className="grid grid-cols-2 gap-2">
              <input name="receivedOn" type="date" required defaultValue={today} className="input" aria-label="Date received" />
              <input name="receivedBy" className="input" placeholder="Received by" />
            </div>
            <textarea name="note" rows={2} className="input" placeholder="Damaged bags, wrong size, late…" />
            <PhotoInput label="Photo of the delivery (optional)" />
          </PhotoForm>
        </div>
      </div>
    </div>
  );
}
