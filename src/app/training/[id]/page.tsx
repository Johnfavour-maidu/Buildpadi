import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { isUuid, tradeName } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { SetupNotice, StatusPill } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { TestModeBanner } from "@/components/test-mode-banner";
import { cancelEnrollment, payEnrollment } from "@/app/actions/training";
import { EnrollForm } from "./enroll-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Course" };

const LABELS: Record<string, [string, string]> = {
  enrolled: ["requested", "Enrolled · fee not paid"],
  paid: ["paid", "Place secured"],
  passed: ["approved", "Passed · badge awarded"],
  not_passed: ["cancelled", "Not passed this time"],
  cancelled: ["cancelled", "Cancelled"],
};

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const { courses, enrollments } = schema;
  const course = await db().query.courses.findFirst({ where: eq(courses.id, id) });
  if (!course) notFound();
  const user = await getSession();
  const [[{ n }], mine] = await Promise.all([
    db().select({ n: count() }).from(enrollments).where(and(eq(enrollments.courseId, id), inArray(enrollments.status, ["enrolled", "paid"]))),
    user
      ? db().select().from(enrollments).where(and(eq(enrollments.courseId, id), eq(enrollments.userId, user.id))).orderBy(desc(enrollments.createdAt)).limit(1).then((r) => r[0])
      : Promise.resolve(undefined),
  ]);
  const spaces = Math.max(0, course.capacity - n);
  const active = mine && mine.status !== "cancelled" ? mine : undefined;

  return (
    <div className="container-bp grid gap-10 py-10 lg:grid-cols-[1fr_360px]">
      <div>
        <Link href="/training" className="text-sm text-slate-500 hover:text-navy-900">← All courses</Link>
        <span className="mt-4 block w-fit rounded-full bg-leaf-50 px-3 py-1 text-sm font-semibold text-leaf-700">🏅 Badge: {course.badgeLabel}</span>
        <h1 className="mt-3 text-3xl font-bold text-navy-900">{course.title}</h1>
        <p className="mt-1 text-slate-500">{tradeName(course.trade)} · run by {course.provider}</p>
        <dl className="mt-6 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[
            ["Starts", formatDate(course.startsOn)],
            ["Length", `${course.durationWeeks} week${course.durationWeeks > 1 ? "s" : ""}`],
            ["Where", `${course.mode}${course.mode !== "Online" ? ` · ${course.city}` : ""}`],
            ["Spaces left", spaces],
          ].map(([k, v]) => (
            <div key={String(k)} className="card p-3"><dt className="text-xs text-slate-500">{k}</dt><dd className="font-semibold text-navy-900">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-6 leading-relaxed whitespace-pre-line text-slate-700">{course.description}</p>
        <div className="card mt-6 p-5 text-sm text-slate-600">
          <p className="font-semibold text-navy-900">How the badge works</p>
          <p className="mt-1">At the end of the course you take a practical test set by {course.provider}. If you pass, the
            &ldquo;{course.badgeLabel}&rdquo; badge is added to your Buildpadi profile as a verified skill, and you show up when
            clients filter for verified professionals.</p>
        </div>
      </div>
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <TestModeBanner />
        <div className="card space-y-3 p-5">
          <p className="text-3xl font-bold text-navy-900">{course.feeNaira ? formatNaira(course.feeNaira) : "Free"}</p>
          {active ? (
            <>
              <StatusPill status={LABELS[active.status][0]} label={LABELS[active.status][1]} />
              {active.status === "enrolled" && (
                <>
                  <form action={payEnrollment}>
                    <input type="hidden" name="enrollmentId" value={active.id} />
                    <SubmitButton className="btn-primary w-full">{course.feeNaira ? `Pay ${formatNaira(course.feeNaira)}` : "Confirm my place"}</SubmitButton>
                  </form>
                  <form action={cancelEnrollment}>
                    <input type="hidden" name="enrollmentId" value={active.id} />
                    <button className="w-full text-sm text-slate-500 hover:text-red-600">Cancel</button>
                  </form>
                </>
              )}
              {active.status === "paid" && <p className="text-sm text-slate-600">You&apos;re booked. {course.provider} will contact you before {formatDate(course.startsOn)}.</p>}
              {active.status === "passed" && <Link href={`/pros/${user!.id}`} className="btn-outline w-full">See the badge on my profile</Link>}
            </>
          ) : !user ? (
            <Link href={`/login?next=/training/${course.id}`} className="btn-primary w-full">Log in to enrol</Link>
          ) : spaces === 0 ? (
            <p className="text-sm text-slate-600">This course is full.</p>
          ) : (
            <EnrollForm courseId={course.id} />
          )}
        </div>
      </aside>
    </div>
  );
}
