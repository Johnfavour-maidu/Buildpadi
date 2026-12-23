import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { loadProjectForPage } from "@/lib/project-access";
import { formatDate, formatNaira } from "@/lib/format";
import { SetupNotice, StatusPill } from "@/components/ui";
import { ProjectHeader } from "@/components/project-tabs";
import { setStageDates } from "@/app/actions/pm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Project schedule" };

const DAY = 864e5;
const t = (d: string) => Date.parse(`${d}T00:00:00Z`);

export default async function SchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  const { project, isOwner } = await loadProjectForPage(id, `/projects/${id}/schedule`);
  const stages = await db().select().from(schema.milestones).where(eq(schema.milestones.projectId, id)).orderBy(asc(schema.milestones.position));
  const today = new Date().toISOString().slice(0, 10);

  const dated = stages.filter((s) => s.startDate && s.dueDate);
  const lo = dated.length ? Math.min(...dated.map((s) => t(s.startDate!)), t(today)) : 0;
  const hi = dated.length ? Math.max(...dated.map((s) => t(s.dueDate!)), t(today)) : 0;
  const span = Math.max(hi - lo, DAY);
  const pos = (d: string) => ((t(d) - lo) / span) * 100;
  const months: string[] = [];
  if (dated.length) {
    const d = new Date(lo);
    d.setUTCDate(1);
    while (d.getTime() <= hi) {
      months.push(d.toISOString().slice(0, 10));
      d.setUTCMonth(d.getUTCMonth() + 1);
    }
  }
  const late = stages.filter((s) => s.dueDate && s.dueDate < today && s.status !== "approved");

  return (
    <div className="container-bp py-10">
      <ProjectHeader project={project} active="/schedule" />

      {late.length > 0 && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>{late.length} stage{late.length > 1 ? "s are" : " is"} behind schedule:</strong> {late.map((s) => s.title).join(", ")}.
        </div>
      )}

      <section className="card mt-6 p-5">
        <h2 className="font-semibold text-navy-900">Timeline</h2>
        {dated.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Add start and finish dates to the stages below to see them on a timeline.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="relative ml-44 h-6 border-b border-slate-200 text-xs text-slate-500">
                {months.map((m) => (
                  <span key={m} className="absolute -translate-x-1/2" style={{ left: `${Math.max(0, pos(m))}%` }}>
                    {new Date(m).toLocaleDateString("en-NG", { month: "short", year: "2-digit" })}
                  </span>
                ))}
              </div>
              <div className="relative">
                <div className="absolute top-0 bottom-0 ml-44 w-[calc(100%-11rem)]">
                  <div className="absolute top-0 bottom-0 border-l-2 border-dashed border-leaf-500" style={{ left: `${pos(today)}%` }} title="Today" />
                </div>
                {stages.map((s) => (
                  <div key={s.id} className="flex items-center py-2">
                    <span className="w-44 shrink-0 truncate pr-3 text-sm text-navy-900">{s.title}</span>
                    <div className="relative h-6 flex-1">
                      {s.startDate && s.dueDate && (
                        <div
                          className={`absolute top-0.5 h-5 rounded-full ${
                            s.status === "approved" ? "bg-leaf-500" : s.dueDate < today ? "bg-red-400" : "bg-navy-600"
                          }`}
                          style={{ left: `${pos(s.startDate)}%`, width: `${Math.max(1, pos(s.dueDate) - pos(s.startDate))}%` }}
                          title={`${formatDate(s.startDate)} – ${formatDate(s.dueDate)}`}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 ml-44 flex flex-wrap gap-4 text-xs text-slate-500">
                <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-navy-600" />Planned</span>
                <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-leaf-500" />Approved</span>
                <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-red-400" />Late</span>
                <span><span className="mr-1 inline-block h-3 border-l-2 border-dashed border-leaf-500" /> Today</span>
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="card mt-6 divide-y divide-slate-100">
        {stages.map((s) => (
          <div key={s.id} className="grid items-center gap-3 p-4 md:grid-cols-[1fr_auto]">
            <div>
              <p className="font-medium text-navy-900">{s.title}</p>
              <p className="text-xs text-slate-500">{formatNaira(s.amountNaira)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill status={s.status} />
              {isOwner ? (
                <form action={setStageDates} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="projectId" value={project.id} />
                  <input type="hidden" name="milestoneId" value={s.id} />
                  <input name="startDate" type="date" defaultValue={s.startDate ?? ""} className="input w-40 py-1.5" aria-label="Start" />
                  <span className="text-slate-400">→</span>
                  <input name="dueDate" type="date" defaultValue={s.dueDate ?? ""} className="input w-40 py-1.5" aria-label="Finish" />
                  <button className="btn-outline py-1.5">Save</button>
                </form>
              ) : (
                <span className="text-sm text-slate-600">
                  {s.startDate ? formatDate(s.startDate) : "No start date"} → {s.dueDate ? formatDate(s.dueDate) : "no finish date"}
                </span>
              )}
            </div>
          </div>
        ))}
        {stages.length === 0 && <p className="p-5 text-sm text-slate-500">This project has no stages yet.</p>}
      </section>
    </div>
  );
}
