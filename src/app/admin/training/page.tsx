import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { PageHeader, SetupNotice } from "@/components/ui";
import { recordResult } from "@/app/actions/training";
import { CourseForm } from "./course-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Training · Admin" };

export default async function AdminTrainingPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/admin/training");
  if (user.role !== "admin") notFound();
  const { courses, enrollments, users } = schema;
  const [courseRows, learners] = await Promise.all([
    db().select().from(courses).orderBy(desc(courses.startsOn)),
    db()
      .select({ e: enrollments, name: users.name, phone: users.phone })
      .from(enrollments)
      .innerJoin(users, eq(users.id, enrollments.userId))
      .orderBy(desc(enrollments.createdAt)),
  ]);

  return (
    <>
      <PageHeader eyebrow="Admin" title="Training">Publish courses, then record results. Passing awards a verified skill badge.</PageHeader>
      <div className="container-bp grid gap-8 py-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-5">
          <Link href="/admin" className="text-sm text-slate-500 hover:text-navy-900">← Admin home</Link>
          {courseRows.length === 0 && <p className="card p-6 text-sm text-slate-500">No courses yet.</p>}
          {courseRows.map((c) => {
            const list = learners.filter((l) => l.e.courseId === c.id && l.e.status !== "cancelled");
            return (
              <div key={c.id} className="card p-5">
                <Link href={`/training/${c.id}`} className="font-semibold text-navy-900 hover:underline">{c.title}</Link>
                <p className="text-xs text-slate-500">{c.provider} · starts {formatDate(c.startsOn)} · {list.length}/{c.capacity} learners · badge &ldquo;{c.badgeLabel}&rdquo;</p>
                {list.length > 0 && (
                  <ul className="mt-3 divide-y divide-slate-100 text-sm">
                    {list.map(({ e, name, phone }) => (
                      <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span>{name} <span className="text-xs text-slate-500">· {phone} · {e.status.replace("_", " ")}</span></span>
                        {e.status === "paid" && (
                          <form action={recordResult} className="flex gap-2">
                            <input type="hidden" name="enrollmentId" value={e.id} />
                            <input name="note" className="input w-40 py-1.5" placeholder="Note (optional)" />
                            <button name="result" value="passed" className="btn-primary py-1.5">Passed</button>
                            <button name="result" value="not_passed" className="btn-outline py-1.5">Not passed</button>
                          </form>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
        <div className="card p-5 lg:self-start">
          <h2 className="font-semibold text-navy-900">Publish a course</h2>
          <CourseForm />
        </div>
      </div>
    </>
  );
}
