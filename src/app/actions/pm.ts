"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { loadProjectForAction } from "@/lib/project-access";
import { uploadPhoto } from "@/lib/upload";
import { isUuid, TRADES } from "@/lib/constants";
import type { FormState } from "./auth";

const { projectTasks, materialDeliveries, projectExpenses, milestones, buildingRecords, maintenanceItems } = schema;

const dateOrEmpty = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal(""));
const optionalStage = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return isUuid(s) ? s : null;
};

/* ---------- Schedule ---------- */

export async function setStageDates(formData: FormData) {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx || !ctx.isOwner) return;
  const id = String(formData.get("milestoneId"));
  const start = String(formData.get("startDate") ?? "");
  const due = String(formData.get("dueDate") ?? "");
  const ok = (d: string) => d === "" || /^\d{4}-\d{2}-\d{2}$/.test(d);
  if (!ok(start) || !ok(due) || (start && due && due < start)) return;
  await db()
    .update(milestones)
    .set({ startDate: start || null, dueDate: due || null })
    .where(and(eq(milestones.id, id), eq(milestones.projectId, ctx.project.id)));
  revalidatePath(`/projects/${ctx.project.id}/schedule`);
  revalidatePath(`/projects/${ctx.project.id}`);
}

/* ---------- Tasks ---------- */

const taskSchema = z.object({
  title: z.string().trim().min(2, "Describe the task"),
  assignee: z.string().trim().max(80).optional(),
  dueDate: dateOrEmpty,
});

export async function addTask(_: FormState, formData: FormData): Promise<FormState> {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx) return { error: "Project not found" };
  const parsed = taskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db().insert(projectTasks).values({
    projectId: ctx.project.id,
    milestoneId: optionalStage(formData.get("milestoneId")),
    title: parsed.data.title,
    assignee: parsed.data.assignee || null,
    dueDate: parsed.data.dueDate || null,
  });
  revalidatePath(`/projects/${ctx.project.id}/tasks`);
  return { ok: "Task added" };
}

export async function toggleTask(formData: FormData) {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx) return;
  await db()
    .update(projectTasks)
    .set({ done: formData.get("done") === "true" })
    .where(and(eq(projectTasks.id, String(formData.get("taskId"))), eq(projectTasks.projectId, ctx.project.id)));
  revalidatePath(`/projects/${ctx.project.id}/tasks`);
}

export async function deleteTask(formData: FormData) {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx) return;
  await db().delete(projectTasks).where(and(eq(projectTasks.id, String(formData.get("taskId"))), eq(projectTasks.projectId, ctx.project.id)));
  revalidatePath(`/projects/${ctx.project.id}/tasks`);
}

/* ---------- Material deliveries ---------- */

const deliverySchema = z.object({
  material: z.string().trim().min(2, "Which material?"),
  unit: z.string().trim().min(1, "Unit, e.g. bags"),
  quantityOrdered: z.coerce.number().int().min(0),
  quantityReceived: z.coerce.number().int().min(0),
  supplier: z.string().trim().max(120).optional(),
  receivedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "When did it arrive?"),
  receivedBy: z.string().trim().max(80).optional(),
  note: z.string().trim().max(500).optional(),
});

export async function addDelivery(_: FormState, formData: FormData): Promise<FormState> {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx) return { error: "Project not found" };
  const parsed = deliverySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const photo = await uploadPhoto(formData.get("photo"), `projects/${ctx.project.id}/deliveries`);
  if (photo.error) return { error: photo.error };
  const d = parsed.data;
  await db().insert(materialDeliveries).values({
    projectId: ctx.project.id,
    ...d,
    supplier: d.supplier || null,
    receivedBy: d.receivedBy || null,
    note: d.note || null,
    photoUrl: photo.url,
  });
  revalidatePath(`/projects/${ctx.project.id}/materials`);
  const short = d.quantityOrdered - d.quantityReceived;
  return short > 0
    ? { ok: `Recorded. ${short} ${d.unit} short — raise it with ${d.supplier || "the supplier"} now.` }
    : { ok: "Delivery recorded" };
}

/* ---------- Expenses ---------- */

const expenseSchema = z.object({
  category: z.string().trim().min(2),
  description: z.string().trim().min(2, "What was it for?"),
  amountNaira: z.coerce.number().int().min(1, "Enter the amount"),
  spentOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "When was it spent?"),
});

export async function addExpense(_: FormState, formData: FormData): Promise<FormState> {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx) return { error: "Project not found" };
  const parsed = expenseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const receipt = await uploadPhoto(formData.get("photo"), `projects/${ctx.project.id}/receipts`);
  if (receipt.error) return { error: receipt.error };
  await db().insert(projectExpenses).values({
    projectId: ctx.project.id,
    milestoneId: optionalStage(formData.get("milestoneId")),
    ...parsed.data,
    receiptUrl: receipt.url,
  });
  revalidatePath(`/projects/${ctx.project.id}/expenses`);
  return { ok: "Expense recorded" };
}

export async function deleteExpense(formData: FormData) {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx) return;
  await db().delete(projectExpenses).where(and(eq(projectExpenses.id, String(formData.get("expenseId"))), eq(projectExpenses.projectId, ctx.project.id)));
  revalidatePath(`/projects/${ctx.project.id}/expenses`);
}

/* ---------- Handover records ---------- */

const recordSchema = z.object({
  kind: z.enum(["drawing", "warranty", "certificate", "receipt", "manual", "contact", "other"]),
  title: z.string().trim().min(2, "Give it a title"),
  linkUrl: z.string().trim().url("Links must start with https://").optional().or(z.literal("")),
  contactName: z.string().trim().max(120).optional(),
  contactPhone: z.string().trim().max(20).optional(),
  expiresOn: dateOrEmpty,
  note: z.string().trim().max(1000).optional(),
});

export async function addRecord(_: FormState, formData: FormData): Promise<FormState> {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx) return { error: "Project not found" };
  const parsed = recordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const photo = await uploadPhoto(formData.get("photo"), `projects/${ctx.project.id}/records`);
  if (photo.error) return { error: photo.error };
  const d = parsed.data;
  await db().insert(buildingRecords).values({
    projectId: ctx.project.id,
    kind: d.kind,
    title: d.title,
    linkUrl: d.linkUrl || null,
    contactName: d.contactName || null,
    contactPhone: d.contactPhone || null,
    expiresOn: d.expiresOn || null,
    note: d.note || null,
    photoUrl: photo.url,
  });
  revalidatePath(`/projects/${ctx.project.id}/handover`);
  return { ok: "Saved to your building records" };
}

export async function deleteRecord(formData: FormData) {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx || !ctx.isOwner) return;
  await db().delete(buildingRecords).where(and(eq(buildingRecords.id, String(formData.get("recordId"))), eq(buildingRecords.projectId, ctx.project.id)));
  revalidatePath(`/projects/${ctx.project.id}/handover`);
}

/* ---------- Maintenance ---------- */

function addMonths(isoDate: string, months: number) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

export async function addMaintenance(formData: FormData) {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx || !ctx.isOwner) return;
  const title = String(formData.get("title") ?? "").trim();
  const every = Math.round(Number(formData.get("everyMonths")));
  const trade = String(formData.get("trade") ?? "");
  const firstDue = String(formData.get("firstDue") ?? "");
  if (title.length < 2 || !(every >= 1 && every <= 120)) return;
  const today = new Date().toISOString().slice(0, 10);
  await db().insert(maintenanceItems).values({
    projectId: ctx.project.id,
    title,
    everyMonths: every,
    trade: TRADES.some((t) => t.slug === trade) ? trade : null,
    nextDueOn: /^\d{4}-\d{2}-\d{2}$/.test(firstDue) ? firstDue : addMonths(today, every),
  });
  revalidatePath(`/projects/${ctx.project.id}/handover`);
}

export async function markMaintenanceDone(formData: FormData) {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx || !ctx.isOwner) return;
  const item = await db().query.maintenanceItems.findFirst({
    where: and(eq(maintenanceItems.id, String(formData.get("itemId"))), eq(maintenanceItems.projectId, ctx.project.id)),
  });
  if (!item) return;
  const today = new Date().toISOString().slice(0, 10);
  await db()
    .update(maintenanceItems)
    .set({ lastDoneOn: today, nextDueOn: addMonths(today, item.everyMonths) })
    .where(eq(maintenanceItems.id, item.id));
  revalidatePath(`/projects/${ctx.project.id}/handover`);
}

export async function deleteMaintenance(formData: FormData) {
  const ctx = await loadProjectForAction(String(formData.get("projectId")));
  if (!ctx || !ctx.isOwner) return;
  await db().delete(maintenanceItems).where(and(eq(maintenanceItems.id, String(formData.get("itemId"))), eq(maintenanceItems.projectId, ctx.project.id)));
  revalidatePath(`/projects/${ctx.project.id}/handover`);
}
