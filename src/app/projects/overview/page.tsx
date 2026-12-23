import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, inArray, or } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "All projects at a glance" };

export default async function OverviewPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/projects/overview");
  const { projects, milestones, projectTasks, projectExpenses, materialDeliveries, maintenanceItems } = schema;
  const rows = await db()
    .select()
    .from(projects)
    .where(or(eq(projects.ownerId, user.id), eq(projects.proId, user.id)))
    .orderBy(desc(projects.createdAt));
  const ids = rows.map((r) => r.id);
  const [stages, tasks, expenses, deliveries, upkeep] = ids.length
    ? await Promise.all([
        db().select().from(milestones).where(inArray(milestones.projectId, ids)),
        db().select().from(projectTasks).where(inArray(projectTasks.projectId, ids)),
        db().select().from(projectExpenses).where(inArray(projectExpenses.projectId, ids)),
        db().select().from(materialDeliveries).where(inArray(materialDeliveries.projectId, ids)),
        db().select().from(maintenanceItems).where(inArray(maintenanceItems.projectId, ids)),
      ])
    : [[], [], [], [], []];
  const today = new Date().toISOString().slice(0, 10);

  const data = rows.map((p) => {
    const s = stages.filter((m) => m.projectId === p.id);
    const done = s.filter((m) => m.status === "approved").length;
    const late = s.filter((m) => m.dueDate && m.dueDate < today && m.status !== "approved").length;
    const t = tasks.filter((x) => x.projectId === p.id);
    const spent = expenses.filter((x) => x.projectId === p.id).reduce((a, x) => a + x.amountNaira, 0);
    const short = deliveries.filter((x) => x.projectId === p.id && x.quantityReceived < x.quantityOrdered).length;
    const dueUpkeep = upkeep.filter((x) => x.projectId === p.id && x.nextDueOn <= today).length;
    return {
      p,
      pct: s.length ? Math.round((done / s.length) * 100) : 0,
      late,
      openTasks: t.filter((x) => !x.done).length,
      overdueTasks: t.filter((x) => !x.done && x.dueDate && x.dueDate < today).length,
      spent,
      short,
      dueUpkeep,
    };
  });
  const totals = {
    budget: rows.reduce((a, p) => a + p.budgetNaira, 0),
    spent: data.reduce((a, d) => a + d.spent, 0),
    late: data.reduce((a, d) => a + d.late, 0),
    overdue: data.reduce((a, d) => a + d.overdueTasks, 0),
  };

  return (
    <>
      <PageHeader title="All projects at a glance">Every site in one view: progress, spending and anything that needs your attention.</PageHeader>
      <div className="container-bp py-8">
        {rows.length === 0 ? (
          <EmptyState title="No projects yet" action={{ href: "/projects/new", label: "Start a project" }} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="card p-4"><p className="text-xs text-slate-500 uppercase">Projects</p><p className="text-2xl font-bold text-navy-900">{rows.length}</p></div>
              <div className="card p-4"><p className="text-xs text-slate-500 uppercase">Spent / budget</p><p className="text-lg font-bold text-navy-900">{formatNaira(totals.spent)}</p><p className="text-xs text-slate-500">of {formatNaira(totals.budget)}</p></div>
              <div className="card p-4"><p className="text-xs text-slate-500 uppercase">Stages behind</p><p className={`text-2xl font-bold ${totals.late ? "text-red-600" : "text-navy-900"}`}>{totals.late}</p></div>
              <div className="card p-4"><p className="text-xs text-slate-500 uppercase">Overdue tasks</p><p className={`text-2xl font-bold ${totals.overdue ? "text-red-600" : "text-navy-900"}`}>{totals.overdue}</p></div>
            </div>
            <div className="card mt-6 overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Project</th>
                    <th className="px-4 py-3 font-semibold">Progress</th>
                    <th className="px-4 py-3 text-right font-semibold">Spent</th>
                    <th className="px-4 py-3 text-right font-semibold">Tasks</th>
                    <th className="px-4 py-3 font-semibold">Needs attention</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((d) => {
                    const flags = [
                      d.late ? `${d.late} stage${d.late > 1 ? "s" : ""} late` : null,
                      d.overdueTasks ? `${d.overdueTasks} overdue task${d.overdueTasks > 1 ? "s" : ""}` : null,
                      d.short ? `${d.short} short deliver${d.short > 1 ? "ies" : "y"}` : null,
                      d.spent > d.p.budgetNaira ? "Over budget" : null,
                      d.dueUpkeep ? `${d.dueUpkeep} upkeep due` : null,
                    ].filter(Boolean);
                    return (
                      <tr key={d.p.id}>
                        <td className="px-4 py-3">
                          <Link href={`/projects/${d.p.id}`} className="font-medium text-navy-900 hover:underline">{d.p.title}</Link>
                          <p className="text-xs text-slate-500">{d.p.location}</p>
                          <div className="mt-1"><StatusPill status={d.p.status} /></div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-leaf-500" style={{ width: `${d.pct}%` }} />
                          </div>
                          <p className="mt-1 text-xs text-slate-500">{d.pct}%</p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <p className={`font-medium ${d.spent > d.p.budgetNaira ? "text-red-600" : "text-navy-900"}`}>{formatNaira(d.spent)}</p>
                          <p className="text-xs text-slate-500">of {formatNaira(d.p.budgetNaira)}</p>
                        </td>
                        <td className="px-4 py-3 text-right">{d.openTasks} open</td>
                        <td className="px-4 py-3">
                          {flags.length ? (
                            <ul className="space-y-0.5 text-xs font-medium text-red-600">{flags.map((f) => <li key={f}>{f}</li>)}</ul>
                          ) : (
                            <span className="text-xs text-leaf-700">All on track</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}
