"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { TRADES } from "@/lib/constants";
import { testReference } from "@/lib/payments";
import type { FormState } from "./auth";

const { courses, enrollments, verifications } = schema;

export async function enroll(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const course = await db().query.courses.findFirst({ where: eq(courses.id, String(formData.get("courseId"))) });
  if (!course || !course.active) return { error: "This course isn't open for enrolment" };
  if (course.startsOn < new Date().toISOString().slice(0, 10)) return { error: "This course has already started" };
  const existing = await db().query.enrollments.findFirst({
    where: and(eq(enrollments.courseId, course.id), eq(enrollments.userId, user.id), inArray(enrollments.status, ["enrolled", "paid"])),
  });
  if (existing) return { error: "You're already enrolled" };
  const [{ n }] = await db()
    .select({ n: count() })
    .from(enrollments)
    .where(and(eq(enrollments.courseId, course.id), inArray(enrollments.status, ["enrolled", "paid"])));
  if (n >= course.capacity) return { error: "Sorry, this course is full" };
  await db().insert(enrollments).values({ courseId: course.id, userId: user.id });
  revalidatePath(`/training/${course.id}`);
  return { ok: "You're enrolled. Pay the fee to secure your place." };
}

export async function payEnrollment(formData: FormData) {
  const user = await requireUser();
  const e = await db().query.enrollments.findFirst({ where: eq(enrollments.id, String(formData.get("enrollmentId"))) });
  if (!e || e.userId !== user.id || e.status !== "enrolled") return;
  // Test mode: record the payment reference in the result note until live payments exist.
  await db().update(enrollments).set({ status: "paid", resultNote: `Fee paid · ${testReference("CRS")}` }).where(eq(enrollments.id, e.id));
  revalidatePath(`/training/${e.courseId}`);
}

export async function cancelEnrollment(formData: FormData) {
  const user = await requireUser();
  const e = await db().query.enrollments.findFirst({ where: eq(enrollments.id, String(formData.get("enrollmentId"))) });
  if (!e || e.userId !== user.id || e.status !== "enrolled") return;
  await db().update(enrollments).set({ status: "cancelled" }).where(eq(enrollments.id, e.id));
  revalidatePath(`/training/${e.courseId}`);
}

/* ---------- Admin ---------- */

async function requireAdmin() {
  const user = await requireUser("/admin/training");
  if (user.role !== "admin") throw new Error("Admins only");
}

const courseSchema = z.object({
  title: z.string().trim().min(5),
  trade: z.enum(TRADES.map((t) => t.slug) as [string, ...string[]]),
  provider: z.string().trim().min(2),
  city: z.string().trim().min(2),
  mode: z.enum(["In person", "Online", "Blended"]),
  description: z.string().trim().min(20),
  durationWeeks: z.coerce.number().int().min(1).max(104),
  feeNaira: z.coerce.number().int().min(0),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  capacity: z.coerce.number().int().min(1).max(1000),
  badgeLabel: z.string().trim().min(3).max(80),
});

export async function createCourse(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = courseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: `${parsed.error.issues[0].path.join(".")}: ${parsed.error.issues[0].message}` };
  await db().insert(courses).values(parsed.data);
  revalidatePath("/admin/training");
  revalidatePath("/training");
  return { ok: "Course published" };
}

/** Passing a course gives the learner a verified skills badge on their profile. */
export async function recordResult(formData: FormData) {
  await requireAdmin();
  const e = await db().query.enrollments.findFirst({ where: eq(enrollments.id, String(formData.get("enrollmentId"))) });
  if (!e || e.status !== "paid") return;
  const course = await db().query.courses.findFirst({ where: eq(courses.id, e.courseId) });
  if (!course) return;
  const passed = formData.get("result") === "passed";
  await db()
    .update(enrollments)
    .set({ status: passed ? "passed" : "not_passed", resultNote: String(formData.get("note") ?? "").trim() || null })
    .where(eq(enrollments.id, e.id));
  if (passed) {
    await db().insert(verifications).values({
      userId: e.userId,
      type: "skills_test",
      label: course.badgeLabel,
      status: "verified",
      verifiedAt: new Date(),
    });
    revalidatePath(`/pros/${e.userId}`);
  }
  revalidatePath("/admin/training");
}
