import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { loadProjectForPage } from "@/lib/project-access";
import { formatDate } from "@/lib/format";
import { SetupNotice } from "@/components/ui";
import { ProjectHeader } from "@/components/project-tabs";
import { ResetForm } from "@/components/reset-form";
import { addTask, deleteTask, toggleTask } from "@/app/actions/pm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Project tasks" };

export default async function TasksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  const { project } = await loadProjectForPage(id, `/projects/${id}/tasks`);
  const [stages, tasks] = await Promise.all([
    db().select().from(schema.milestones).where(eq(schema.milestones.projectId, id)).orderBy(asc(schema.milestones.position)),
    db().select().from(schema.projectTasks).where(eq(schema.projectTasks.projectId, id)).orderBy(asc(schema.projectTasks.done), asc(schema.projectTasks.dueDate)),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const groups = [...stages.map((s) => ({ id: s.id as string | null, title: s.title })), { id: null, title: "General" }];
  const open = tasks.filter((t) => !t.done).length;
  const overdue = tasks.filter((t) => !t.done && t.dueDate && t.dueDate < today).length;

  return (
    <div className="container-bp py-10">
      <ProjectHeader project={project} active="/tasks" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <p className="text-sm text-slate-600">
            {open} open task{open === 1 ? "" : "s"}
            {overdue > 0 && <span className="font-medium text-red-600"> · {overdue} overdue</span>}
          </p>
          {groups.map((g) => {
            const list = tasks.filter((t) => t.milestoneId === g.id);
            if (list.length === 0) return null;
            return (
              <section key={g.id ?? "general"} className="card">
                <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-navy-900">{g.title}</h2>
                <ul className="divide-y divide-slate-100">
                  {list.map((t) => {
                    const late = !t.done && t.dueDate && t.dueDate < today;
                    return (
                      <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                        <form action={toggleTask}>
                          <input type="hidden" name="projectId" value={project.id} />
                          <input type="hidden" name="taskId" value={t.id} />
                          <input type="hidden" name="done" value={String(!t.done)} />
                          <button
                            aria-label={t.done ? "Mark as not done" : "Mark as done"}
                            className={`flex h-5 w-5 items-center justify-center rounded border ${t.done ? "border-leaf-500 bg-leaf-500 text-white" : "border-slate-300 hover:border-leaf-500"}`}
                          >
                            {t.done && "✓"}
                          </button>
                        </form>
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm ${t.done ? "text-slate-400 line-through" : "text-navy-900"}`}>{t.title}</p>
                          <p className={`text-xs ${late ? "font-medium text-red-600" : "text-slate-500"}`}>
                            {[t.assignee, t.dueDate ? `${late ? "Overdue · " : "Due "}${formatDate(t.dueDate)}` : null].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <form action={deleteTask}>
                          <input type="hidden" name="projectId" value={project.id} />
                          <input type="hidden" name="taskId" value={t.id} />
                          <button className="text-xs text-slate-400 hover:text-red-600" aria-label="Delete task">✕</button>
                        </form>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          {tasks.length === 0 && <p className="card p-6 text-sm text-slate-500">No tasks yet. Break each stage into jobs and give each one an owner and a date.</p>}
        </div>
        <div className="card p-5 lg:self-start">
          <h2 className="font-semibold text-navy-900">Add a task</h2>
          <ResetForm action={addTask} submitLabel="Add task" submitClassName="btn-navy w-full" className="mt-3 space-y-3">
            <input type="hidden" name="projectId" value={project.id} />
            <input name="title" required className="input" placeholder="e.g. Cast columns for the ground floor" />
            <select name="milestoneId" className="input" defaultValue="">
              <option value="">General</option>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
            <input name="assignee" className="input" placeholder="Who's doing it?" />
            <input name="dueDate" type="date" className="input" aria-label="Due date" />
          </ResetForm>
        </div>
      </div>
    </div>
  );
}
