import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { loadProjectForPage } from "@/lib/project-access";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { SetupNotice } from "@/components/ui";
import { ProjectHeader } from "@/components/project-tabs";
import { PhotoForm, PhotoInput } from "@/components/photo-form";
import { addExpense, deleteExpense } from "@/app/actions/pm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Project expenses" };

export default async function ExpensesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  const { project } = await loadProjectForPage(id, `/projects/${id}/expenses`);
  const [stages, rows] = await Promise.all([
    db().select().from(schema.milestones).where(eq(schema.milestones.projectId, id)).orderBy(asc(schema.milestones.position)),
    db().select().from(schema.projectExpenses).where(eq(schema.projectExpenses.projectId, id)).orderBy(desc(schema.projectExpenses.spentOn)),
  ]);
  const total = rows.reduce((t, r) => t + r.amountNaira, 0);
  const byCategory = EXPENSE_CATEGORIES.map((c) => ({ c, amount: rows.filter((r) => r.category === c).reduce((t, r) => t + r.amountNaira, 0) })).filter((x) => x.amount > 0);
  const byStage = stages.map((s) => ({ ...s, spent: rows.filter((r) => r.milestoneId === s.id).reduce((t, r) => t + r.amountNaira, 0) }));
  const today = new Date().toISOString().slice(0, 10);
  const remaining = project.budgetNaira - total;

  return (
    <div className="container-bp py-10">
      <ProjectHeader project={project} active="/expenses" />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><p className="text-xs text-slate-500 uppercase">Budget</p><p className="text-xl font-bold text-navy-900">{formatNaira(project.budgetNaira)}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500 uppercase">Spent so far</p><p className="text-xl font-bold text-navy-900">{formatNaira(total)}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500 uppercase">{remaining >= 0 ? "Left in budget" : "Over budget"}</p><p className={`text-xl font-bold ${remaining >= 0 ? "text-leaf-700" : "text-red-600"}`}>{formatNaira(Math.abs(remaining))}</p></div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {byStage.length > 0 && (
            <section className="card p-5">
              <h2 className="font-semibold text-navy-900">Planned vs spent, by stage</h2>
              <ul className="mt-4 space-y-4">
                {byStage.map((s) => {
                  const pct = s.amountNaira ? Math.min(100, Math.round((s.spent / s.amountNaira) * 100)) : 0;
                  const over = s.spent > s.amountNaira;
                  return (
                    <li key={s.id}>
                      <div className="flex justify-between text-sm">
                        <span className="text-navy-900">{s.title}</span>
                        <span className={over ? "font-medium text-red-600" : "text-slate-600"}>
                          {formatNaira(s.spent)} of {formatNaira(s.amountNaira)}{over ? " · over" : ""}
                        </span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${over ? "bg-red-500" : "bg-leaf-500"}`} style={{ width: `${over ? 100 : pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {byCategory.length > 0 && (
            <section className="card p-5">
              <h2 className="font-semibold text-navy-900">Where the money went</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {byCategory.map((x) => (
                  <li key={x.c} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <span className="text-slate-700">{x.c}</span>
                    <span className="font-medium text-navy-900">{formatNaira(x.amount)} · {Math.round((x.amount / total) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2 className="font-semibold text-navy-900">All expenses</h2>
            {rows.length === 0 ? (
              <p className="card mt-3 p-6 text-sm text-slate-500">Record what you spend, including cash payments to labourers and transport, and keep a photo of each receipt.</p>
            ) : (
              <div className="card mt-3 divide-y divide-slate-100">
                {rows.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-navy-900">{r.description}</p>
                      <p className="text-xs text-slate-500">
                        {r.category} · {formatDate(r.spentOn)}
                        {r.milestoneId ? ` · ${stages.find((s) => s.id === r.milestoneId)?.title ?? ""}` : ""}
                        {r.receiptUrl && (
                          <>
                            {" · "}
                            <a href={r.receiptUrl} target="_blank" rel="noopener noreferrer" className="text-leaf-600 hover:underline">receipt</a>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-navy-900">{formatNaira(r.amountNaira)}</span>
                      <form action={deleteExpense}>
                        <input type="hidden" name="projectId" value={project.id} />
                        <input type="hidden" name="expenseId" value={r.id} />
                        <button className="text-xs text-slate-400 hover:text-red-600" aria-label="Delete expense">✕</button>
                      </form>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
        <div className="card p-5 lg:self-start">
          <h2 className="font-semibold text-navy-900">Record an expense</h2>
          <PhotoForm action={addExpense} submitLabel="Save expense" submitClassName="btn-navy w-full" className="mt-3 space-y-3">
            <input type="hidden" name="projectId" value={project.id} />
            <input name="description" required className="input" placeholder="e.g. Labour for blockwork, week 3" />
            <div className="grid grid-cols-2 gap-2">
              <input name="amountNaira" type="number" min={1} required className="input" placeholder="Amount ₦" />
              <input name="spentOn" type="date" required defaultValue={today} className="input" aria-label="Date" />
            </div>
            <select name="category" required className="input" defaultValue="Materials">
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select name="milestoneId" className="input" defaultValue="">
              <option value="">No particular stage</option>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
            <PhotoInput label="Receipt photo (optional)" />
          </PhotoForm>
        </div>
      </div>
    </div>
  );
}
