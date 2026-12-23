"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { TRADES } from "@/lib/constants";
import { stagePlan } from "@/lib/stages";
import type { FormState } from "./auth";

const { jobs, bids, projects, milestones, proProfiles } = schema;

const jobSchema = z
  .object({
    title: z.string().trim().min(5, "Give the job a clear title"),
    description: z.string().trim().min(20, "Describe the work in a bit more detail (20+ characters)"),
    trade: z.enum(TRADES.map((t) => t.slug) as [string, ...string[]]),
    city: z.string().trim().min(2, "Choose a city"),
    location: z.string().trim().min(3, "Enter the site location"),
    budgetMinNaira: z.coerce.number().int().min(0).optional(),
    budgetMaxNaira: z.coerce.number().int().min(0).optional(),
    drawingsUrl: z.string().trim().url("Drawings link must start with https://").optional().or(z.literal("")),
    closesOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a closing date"),
  })
  .refine((d) => !d.budgetMinNaira || !d.budgetMaxNaira || d.budgetMaxNaira >= d.budgetMinNaira, {
    message: "Maximum budget must be more than the minimum",
  })
  .refine((d) => d.closesOn >= new Date().toISOString().slice(0, 10), { message: "Closing date can't be in the past" });

export async function postJob(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/jobs/new");
  const raw = Object.fromEntries(formData);
  for (const k of ["budgetMinNaira", "budgetMaxNaira"]) if (raw[k] === "") delete raw[k];
  const parsed = jobSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const [job] = await db()
    .insert(jobs)
    .values({ clientId: user.id, ...parsed.data, drawingsUrl: parsed.data.drawingsUrl || null })
    .returning();
  redirect(`/jobs/${job.id}`);
}

const bidSchema = z.object({
  jobId: z.string().uuid(),
  amountNaira: z.coerce.number().int().min(1000, "Enter your price"),
  durationWeeks: z.coerce.number().int().min(1, "How many weeks will it take?").max(260),
  message: z.string().trim().min(20, "Tell the client how you'll do the work (20+ characters)").max(3000),
});

export async function submitBid(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "pro") return { error: "Only professional accounts can bid" };
  const profile = await db().query.proProfiles.findFirst({ where: eq(proProfiles.userId, user.id) });
  if (!profile) return { error: "Set up your professional profile before bidding" };
  const parsed = bidSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const job = await db().query.jobs.findFirst({ where: eq(jobs.id, parsed.data.jobId) });
  if (!job || job.status !== "open") return { error: "This job is no longer taking bids" };
  if (job.clientId === user.id) return { error: "You can't bid on your own job" };
  const existing = await db().query.bids.findFirst({
    where: and(eq(bids.jobId, job.id), eq(bids.proId, user.id), ne(bids.status, "withdrawn")),
  });
  if (existing) return { error: "You've already bid on this job" };
  await db().insert(bids).values({ ...parsed.data, proId: user.id });
  revalidatePath(`/jobs/${job.id}`);
  return { ok: "Bid sent. The client will compare bids and contact the one they choose." };
}

export async function withdrawBid(formData: FormData) {
  const user = await requireUser();
  const bid = await db().query.bids.findFirst({ where: eq(bids.id, String(formData.get("bidId"))) });
  if (!bid || bid.proId !== user.id || bid.status !== "submitted") return;
  await db().update(bids).set({ status: "withdrawn" }).where(eq(bids.id, bid.id));
  revalidatePath(`/jobs/${bid.jobId}`);
}

/** Client picks a bid: the job is awarded and a tracked project is created with that pro. */
export async function awardBid(formData: FormData) {
  const user = await requireUser();
  const bid = await db().query.bids.findFirst({ where: eq(bids.id, String(formData.get("bidId"))) });
  if (!bid || bid.status !== "submitted") return;
  const job = await db().query.jobs.findFirst({ where: eq(jobs.id, bid.jobId) });
  if (!job || job.clientId !== user.id || job.status !== "open") return;

  const [project] = await db()
    .insert(projects)
    .values({
      ownerId: user.id,
      proId: bid.proId,
      title: job.title,
      location: job.location,
      description: job.description,
      budgetNaira: bid.amountNaira,
      status: "active",
    })
    .returning();
  await db()
    .insert(milestones)
    .values(stagePlan(bid.amountNaira).map((s) => ({ ...s, projectId: project.id })));

  await db().update(bids).set({ status: "accepted" }).where(eq(bids.id, bid.id));
  await db()
    .update(bids)
    .set({ status: "declined" })
    .where(and(eq(bids.jobId, job.id), eq(bids.status, "submitted")));
  await db()
    .update(jobs)
    .set({ status: "awarded", awardedBidId: bid.id, projectId: project.id })
    .where(eq(jobs.id, job.id));
  redirect(`/projects/${project.id}`);
}

export async function closeJob(formData: FormData) {
  const user = await requireUser();
  const job = await db().query.jobs.findFirst({ where: eq(jobs.id, String(formData.get("jobId"))) });
  if (!job || job.clientId !== user.id || job.status !== "open") return;
  await db().update(jobs).set({ status: "closed" }).where(eq(jobs.id, job.id));
  revalidatePath(`/jobs/${job.id}`);
  revalidatePath("/jobs");
}
