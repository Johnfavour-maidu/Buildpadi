import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, inArray, or } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My projects" };

export default async function ProjectsPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/projects");
  const { projects, milestones } = schema;
  const rows = await db()
    .select()
    .from(projects)
    .where(or(eq(projects.ownerId, user.id), eq(projects.proId, user.id)))
    .orderBy(desc(projects.createdAt));
  const stages = rows.length
    ? await db().select().from(milestones).where(inArray(milestones.projectId, rows.map((r) => r.id)))
    : [];

  return (
    <>
      <PageHeader title="My projects">
        Follow each stage of your build, see site photos and pay one stage at a time.
      </PageHeader>
      <div className="container-bp py-8">
        <div className="mb-6 flex flex-wrap justify-end gap-2">
          {rows.length > 1 && <Link href="/projects/overview" className="btn-outline">All projects at a glance</Link>}
          <Link href="/projects/new" className="btn-primary">+ New project</Link>
        </div>
        {rows.length === 0 ? (
          <EmptyState
            title="No projects yet"
            body="Create a project to plan your stages, invite your builder and track progress."
            action={{ href: "/projects/new", label: "Start a project" }}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((p) => {
              const s = stages.filter((m) => m.projectId === p.id);
              const done = s.filter((m) => m.status === "approved").length;
              const paid = s.filter((m) => m.status === "approved").reduce((t, m) => t + m.amountNaira, 0);
              const pct = s.length ? Math.round((done / s.length) * 100) : 0;
              return (
                <Link key={p.id} href={`/projects/${p.id}`} className="card p-5 transition hover:border-leaf-500">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-navy-900">{p.title}</p>
                      <p className="text-sm text-slate-500">{p.location}</p>
                    </div>
                    <StatusPill status={p.status} />
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-leaf-500" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-slate-500">
                    <span>{done} of {s.length} stages done</span>
                    <span>{formatNaira(paid)} of {formatNaira(p.budgetNaira)} paid</span>
                  </div>
                  {p.proId === user.id && <p className="mt-3 text-xs font-medium text-navy-600">You&apos;re the professional on this project</p>}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
