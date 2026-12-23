"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, max } from "drizzle-orm";
import { z } from "zod";
import { put } from "@vercel/blob";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { testReference } from "@/lib/payments";
import type { FormState } from "./auth";

const { projects, milestones, projectUpdates, escrowLedger, reviews, proProfiles } = schema;

/** A typical stage plan for a house, with the share of budget for each stage. */
const DEFAULT_STAGES: [string, number][] = [
  ["Foundation", 0.15],
  ["Blockwork to roof level", 0.3],
  ["Roofing", 0.2],
  ["Plastering, plumbing & electrical", 0.2],
  ["Finishing & handover", 0.15],
];

const projectSchema = z.object({
  title: z.string().trim().min(3, "Give your project a name"),
  location: z.string().trim().min(3, "Enter the site location"),
  description: z.string().trim().max(2000).optional(),
  budgetNaira: z.coerce.number().int().min(10000, "Enter your budget in naira"),
  proId: z.string().uuid().optional().or(z.literal("")),
  useTemplate: z.string().optional(),
});

export async function createProject(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/projects/new");
  const parsed = projectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  let proId: string | null = null;
  if (d.proId) {
    const pro = await db().query.proProfiles.findFirst({ where: eq(proProfiles.userId, d.proId) });
    if (pro && d.proId !== user.id) proId = d.proId;
  }

  const [project] = await db()
    .insert(projects)
    .values({
      ownerId: user.id,
      proId,
      title: d.title,
      location: d.location,
      description: d.description || null,
      budgetNaira: d.budgetNaira,
      status: proId ? "active" : "planning",
    })
    .returning();

  if (d.useTemplate === "on") {
    await db()
      .insert(milestones)
      .values(
        DEFAULT_STAGES.map(([title, share], i) => ({
          projectId: project.id,
          title,
          position: i + 1,
          amountNaira: Math.round((d.budgetNaira * share) / 1000) * 1000,
        })),
      );
  }
  redirect(`/projects/${project.id}`);
}

async function loadProject(projectId: string, userId: string) {
  const project = await db().query.projects.findFirst({ where: eq(projects.id, projectId) });
  if (!project) throw new Error("Project not found");
  const isOwner = project.ownerId === userId;
  const isPro = project.proId === userId;
  if (!isOwner && !isPro) throw new Error("Not allowed");
  return { project, isOwner, isPro };
}

async function loadMilestone(milestoneId: string, userId: string) {
  const m = await db().query.milestones.findFirst({ where: eq(milestones.id, milestoneId) });
  if (!m) throw new Error("Stage not found");
  const ctx = await loadProject(m.projectId, userId);
  return { milestone: m, ...ctx };
}

function refresh(projectId: string) {
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/projects");
}

const milestoneSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().trim().min(2, "Name the stage"),
  amountNaira: z.coerce.number().int().min(0),
  dueDate: z.string().optional(),
});

export async function addMilestone(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = milestoneSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { isOwner } = await loadProject(parsed.data.projectId, user.id);
  if (!isOwner) return { error: "Only the project owner can add stages" };
  const [{ top }] = await db()
    .select({ top: max(milestones.position) })
    .from(milestones)
    .where(eq(milestones.projectId, parsed.data.projectId));
  await db().insert(milestones).values({
    projectId: parsed.data.projectId,
    title: parsed.data.title,
    amountNaira: parsed.data.amountNaira,
    dueDate: parsed.data.dueDate || null,
    position: (top ?? 0) + 1,
  });
  refresh(parsed.data.projectId);
  return { ok: "Stage added" };
}

/** Owner pays a stage into escrow before work on it starts. */
export async function fundMilestone(formData: FormData) {
  const user = await requireUser();
  const { milestone, project, isOwner } = await loadMilestone(String(formData.get("milestoneId")), user.id);
  if (!isOwner || milestone.status !== "not_started") return;
  await db().insert(escrowLedger).values({
    milestoneId: milestone.id,
    type: "hold",
    amountNaira: milestone.amountNaira,
    reference: testReference("STG"),
  });
  await db().update(milestones).set({ status: "funded" }).where(eq(milestones.id, milestone.id));
  if (project.status === "planning") {
    await db().update(projects).set({ status: "active" }).where(eq(projects.id, project.id));
  }
  refresh(project.id);
}

/** Builder starts or finishes a stage. */
export async function setMilestoneProgress(formData: FormData) {
  const user = await requireUser();
  const next = String(formData.get("next"));
  const { milestone, project, isPro, isOwner } = await loadMilestone(String(formData.get("milestoneId")), user.id);
  // Without an assigned pro, the owner reports progress themselves.
  const canReport = isPro || (isOwner && !project.proId);
  if (!canReport) return;
  if (next === "in_progress" && milestone.status === "funded") {
    await db().update(milestones).set({ status: "in_progress" }).where(eq(milestones.id, milestone.id));
  } else if (next === "submitted" && ["funded", "in_progress"].includes(milestone.status)) {
    await db().update(milestones).set({ status: "submitted" }).where(eq(milestones.id, milestone.id));
  }
  refresh(project.id);
}

/** Owner approves a finished stage; the held money is released. */
export async function approveMilestone(formData: FormData) {
  const user = await requireUser();
  const { milestone, project, isOwner } = await loadMilestone(String(formData.get("milestoneId")), user.id);
  if (!isOwner || milestone.status !== "submitted") return;
  await db().insert(escrowLedger).values({
    milestoneId: milestone.id,
    type: "release",
    amountNaira: milestone.amountNaira,
    reference: testReference("REL"),
  });
  await db().update(milestones).set({ status: "approved" }).where(eq(milestones.id, milestone.id));

  const all = await db().select({ status: milestones.status }).from(milestones).where(eq(milestones.projectId, project.id));
  if (all.length > 0 && all.every((m) => m.status === "approved")) {
    await db().update(projects).set({ status: "completed" }).where(eq(projects.id, project.id));
  }
  refresh(project.id);
}

/** Owner asks for more work on a submitted stage. */
export async function rejectMilestone(formData: FormData) {
  const user = await requireUser();
  const { milestone, project, isOwner } = await loadMilestone(String(formData.get("milestoneId")), user.id);
  if (!isOwner || milestone.status !== "submitted") return;
  await db().update(milestones).set({ status: "in_progress" }).where(eq(milestones.id, milestone.id));
  refresh(project.id);
}

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

export async function addUpdate(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const projectId = String(formData.get("projectId"));
  const note = String(formData.get("note") ?? "").trim();
  if (note.length < 3) return { error: "Write a short note about the progress" };
  await loadProject(projectId, user.id);

  let photoUrl: string | null = null;
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (!photo.type.startsWith("image/")) return { error: "The photo must be an image" };
    if (photo.size > MAX_PHOTO_BYTES) return { error: "Photo is too large (max 8 MB)" };
    if (!process.env.BLOB_READ_WRITE_TOKEN) return { error: "Photo storage isn't set up yet. Post the note without a photo for now." };
    const ext = photo.type.split("/")[1] ?? "jpg";
    const blob = await put(`projects/${projectId}/${Date.now()}.${ext}`, photo, {
      access: "public",
      addRandomSuffix: true,
    });
    photoUrl = blob.url;
  }

  const lat = Number(formData.get("latitude"));
  const lng = Number(formData.get("longitude"));
  const milestoneId = String(formData.get("milestoneId") ?? "");

  await db().insert(projectUpdates).values({
    projectId,
    authorId: user.id,
    milestoneId: /^[0-9a-f-]{36}$/i.test(milestoneId) ? milestoneId : null,
    note,
    photoUrl,
    latitude: Number.isFinite(lat) && lat !== 0 ? lat : null,
    longitude: Number.isFinite(lng) && lng !== 0 ? lng : null,
  });
  refresh(projectId);
  return { ok: "Update posted" };
}

const projectReviewSchema = z.object({
  projectId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

/** The owner can review the pro once at least one stage has been approved. */
export async function reviewProject(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = projectReviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Choose a rating from 1 to 5 stars" };
  const { project, isOwner } = await loadProject(parsed.data.projectId, user.id);
  if (!isOwner || !project.proId) return { error: "Only the project owner can review" };
  const approved = await db().query.milestones.findFirst({
    where: and(eq(milestones.projectId, project.id), eq(milestones.status, "approved")),
  });
  if (!approved) return { error: "You can review once a stage has been approved" };
  const existing = await db().query.reviews.findFirst({
    where: and(eq(reviews.projectId, project.id), eq(reviews.reviewerId, user.id)),
  });
  if (existing) return { error: "You've already reviewed this project" };
  await db().insert(reviews).values({
    reviewerId: user.id,
    subjectId: project.proId,
    projectId: project.id,
    rating: parsed.data.rating,
    comment: parsed.data.comment || null,
  });
  refresh(project.id);
  return { ok: "Thanks! Your review has been posted." };
}
