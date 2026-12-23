import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { loadProjectForPage } from "@/lib/project-access";
import { MAINTENANCE_SUGGESTIONS, RECORD_KINDS, TRADES, tradeName } from "@/lib/constants";
import { formatDate, whatsappLink } from "@/lib/format";
import { SetupNotice } from "@/components/ui";
import { ProjectHeader } from "@/components/project-tabs";
import { PhotoForm, PhotoInput } from "@/components/photo-form";
import { addMaintenance, addRecord, deleteMaintenance, deleteRecord, markMaintenanceDone } from "@/app/actions/pm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Handover & upkeep" };

export default async function HandoverPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  const { project, isOwner } = await loadProjectForPage(id, `/projects/${id}/handover`);
  const [records, upkeep] = await Promise.all([
    db().select().from(schema.buildingRecords).where(eq(schema.buildingRecords.projectId, id)).orderBy(desc(schema.buildingRecords.createdAt)),
    db().select().from(schema.maintenanceItems).where(eq(schema.maintenanceItems.projectId, id)).orderBy(asc(schema.maintenanceItems.nextDueOn)),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
  const expiring = records.filter((r) => r.expiresOn && r.expiresOn <= soon);
  const suggestions = MAINTENANCE_SUGGESTIONS.filter((s) => !upkeep.some((u) => u.title === s.title));

  return (
    <div className="container-bp py-10">
      <ProjectHeader project={project} active="/handover" />
      <p className="mt-6 max-w-2xl text-sm text-slate-600">
        Keep everything about this building in one place: drawings, approvals, warranties and who installed
        what. Years from now, when something needs fixing, you&apos;ll know exactly who to call.
      </p>

      {expiring.length > 0 && (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Warranties ending soon:</strong>{" "}
          {expiring.map((r) => `${r.title} (${r.expiresOn! < today ? "ended" : "ends"} ${formatDate(r.expiresOn!)})`).join(", ")}
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          {/* Upkeep */}
          <section>
            <h2 className="text-lg font-semibold text-navy-900">Upkeep schedule</h2>
            {upkeep.length === 0 ? (
              <p className="card mt-3 p-5 text-sm text-slate-500">No upkeep reminders yet. Add the common ones below with one tap.</p>
            ) : (
              <ul className="card mt-3 divide-y divide-slate-100">
                {upkeep.map((m) => {
                  const due = m.nextDueOn <= today;
                  return (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div>
                        <p className="font-medium text-navy-900">{m.title}</p>
                        <p className={`text-xs ${due ? "font-medium text-red-600" : "text-slate-500"}`}>
                          {due ? "Due now" : `Next due ${formatDate(m.nextDueOn)}`} · every {m.everyMonths} month{m.everyMonths > 1 ? "s" : ""}
                          {m.lastDoneOn ? ` · last done ${formatDate(m.lastDoneOn)}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {m.trade && <Link href={`/pros?trade=${m.trade}`} className="btn-outline py-1.5">Find a {tradeName(m.trade).toLowerCase()}</Link>}
                        {isOwner && (
                          <>
                            <form action={markMaintenanceDone}>
                              <input type="hidden" name="projectId" value={project.id} />
                              <input type="hidden" name="itemId" value={m.id} />
                              <button className="btn-primary py-1.5">Done</button>
                            </form>
                            <form action={deleteMaintenance}>
                              <input type="hidden" name="projectId" value={project.id} />
                              <input type="hidden" name="itemId" value={m.id} />
                              <button className="text-xs text-slate-400 hover:text-red-600" aria-label="Remove">✕</button>
                            </form>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {isOwner && suggestions.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Suggested</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <form key={s.title} action={addMaintenance}>
                      <input type="hidden" name="projectId" value={project.id} />
                      <input type="hidden" name="title" value={s.title} />
                      <input type="hidden" name="everyMonths" value={s.everyMonths} />
                      <input type="hidden" name="trade" value={s.trade} />
                      <button className="rounded-full bg-slate-100 px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-leaf-50 hover:text-leaf-700">
                        + {s.title} <span className="text-xs text-slate-500">(every {s.everyMonths} mo)</span>
                      </button>
                    </form>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Records */}
          <section>
            <h2 className="text-lg font-semibold text-navy-900">Building records</h2>
            {records.length === 0 ? (
              <p className="card mt-3 p-5 text-sm text-slate-500">Nothing saved yet. Add your approved drawings, certificates, warranties and the contacts of everyone who worked on the building.</p>
            ) : (
              <div className="mt-3 space-y-5">
                {RECORD_KINDS.map((k) => {
                  const list = records.filter((r) => r.kind === k.slug);
                  if (list.length === 0) return null;
                  return (
                    <div key={k.slug}>
                      <p className="text-sm font-semibold text-slate-600">{k.name}</p>
                      <ul className="mt-2 grid gap-3 sm:grid-cols-2">
                        {list.map((r) => (
                          <li key={r.id} className="card flex gap-3 p-4 text-sm">
                            {r.photoUrl && (
                              <a href={r.photoUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={r.photoUrl} alt="" className="h-16 w-16 rounded-lg object-cover" />
                              </a>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-navy-900">{r.title}</p>
                              {r.contactName && <p className="text-slate-600">{r.contactName}{r.contactPhone ? ` · ${r.contactPhone}` : ""}</p>}
                              {r.expiresOn && <p className="text-xs text-slate-500">Warranty until {formatDate(r.expiresOn)}</p>}
                              {r.note && <p className="mt-1 text-xs text-slate-500">{r.note}</p>}
                              <div className="mt-2 flex flex-wrap gap-3 text-xs">
                                {r.linkUrl && <a href={r.linkUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-leaf-600 hover:underline">Open</a>}
                                {r.contactPhone && <a href={whatsappLink(r.contactPhone, `Hello, about the work at ${project.location}`)} target="_blank" rel="noopener noreferrer" className="font-semibold text-leaf-600 hover:underline">WhatsApp</a>}
                                {isOwner && (
                                  <form action={deleteRecord}>
                                    <input type="hidden" name="projectId" value={project.id} />
                                    <input type="hidden" name="recordId" value={r.id} />
                                    <button className="text-slate-400 hover:text-red-600">Remove</button>
                                  </form>
                                )}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5 lg:self-start">
          <div className="card p-5">
            <h2 className="font-semibold text-navy-900">Add a record</h2>
            <PhotoForm action={addRecord} submitLabel="Save record" submitClassName="btn-navy w-full" className="mt-3 space-y-3">
              <input type="hidden" name="projectId" value={project.id} />
              <select name="kind" required className="input" defaultValue="drawing">
                {RECORD_KINDS.map((k) => (
                  <option key={k.slug} value={k.slug}>{k.name}</option>
                ))}
              </select>
              <input name="title" required className="input" placeholder="e.g. Approved architectural drawings, Inverter warranty" />
              <input name="linkUrl" type="url" className="input" placeholder="Link to the file (Google Drive, Dropbox…)" />
              <div className="grid grid-cols-2 gap-2">
                <input name="contactName" className="input" placeholder="Supplier / installer" />
                <input name="contactPhone" className="input" inputMode="tel" placeholder="Phone" />
              </div>
              <div>
                <label className="label" htmlFor="expiresOn">Warranty ends (if any)</label>
                <input id="expiresOn" name="expiresOn" type="date" className="input" />
              </div>
              <textarea name="note" rows={2} className="input" placeholder="Notes" />
              <PhotoInput label="Photo (optional)" />
            </PhotoForm>
          </div>
          {isOwner && (
            <div className="card p-5">
              <h2 className="font-semibold text-navy-900">Add your own reminder</h2>
              <form action={addMaintenance} className="mt-3 space-y-3">
                <input type="hidden" name="projectId" value={project.id} />
                <input name="title" required className="input" placeholder="e.g. Service the borehole pump" />
                <div className="grid grid-cols-2 gap-2">
                  <input name="everyMonths" type="number" min={1} max={120} required className="input" placeholder="Every (months)" />
                  <input name="firstDue" type="date" className="input" aria-label="First due" />
                </div>
                <select name="trade" className="input" defaultValue="">
                  <option value="">Who to call (optional)</option>
                  {TRADES.map((t) => (
                    <option key={t.slug} value={t.slug}>{t.name}</option>
                  ))}
                </select>
                <button className="btn-outline w-full">Add reminder</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
