"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { FormState } from "./auth";

const { financeApplications, orders, projects } = schema;

const applySchema = z
  .object({
    type: z.enum(["materials", "project"]),
    amountNaira: z.coerce.number().int().min(50000, "The minimum is ₦50,000"),
    tenorMonths: z.coerce.number().int().min(1).max(60),
    purpose: z.string().trim().min(10, "Tell the lender what the money is for (10+ characters)").max(1500),
    employment: z.enum(["Salaried", "Self-employed", "Business owner", "Other"]),
    monthlyIncomeBand: z.string().min(3, "Choose your monthly income"),
    orderId: z.string().uuid().optional().or(z.literal("")),
    projectId: z.string().uuid().optional().or(z.literal("")),
    consent: z.literal("on", { message: "Please agree to share your details with partner lenders" }),
  })
  .refine((d) => d.type === "project" || d.tenorMonths <= 12, { message: "Pay-later for materials is up to 12 months" });

export async function applyForFinance(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/financing/apply");
  const parsed = applySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  let orderId: string | null = null;
  if (d.orderId) {
    const o = await db().query.orders.findFirst({ where: eq(orders.id, d.orderId) });
    if (o && o.buyerId === user.id) orderId = o.id;
  }
  let projectId: string | null = null;
  if (d.projectId) {
    const p = await db().query.projects.findFirst({ where: eq(projects.id, d.projectId) });
    if (p && p.ownerId === user.id) projectId = p.id;
  }
  const [app] = await db()
    .insert(financeApplications)
    .values({
      userId: user.id,
      type: d.type,
      amountNaira: d.amountNaira,
      tenorMonths: d.tenorMonths,
      purpose: d.purpose,
      employment: d.employment,
      monthlyIncomeBand: d.monthlyIncomeBand,
      orderId,
      projectId,
    })
    .returning();
  redirect(`/financing/${app.id}`);
}

async function loadApp(id: string) {
  const a = await db().query.financeApplications.findFirst({ where: eq(financeApplications.id, id) });
  if (!a) throw new Error("Application not found");
  return a;
}

async function update(id: string, values: Partial<typeof financeApplications.$inferInsert>) {
  await db().update(financeApplications).set({ ...values, updatedAt: new Date() }).where(eq(financeApplications.id, id));
  revalidatePath(`/financing/${id}`);
  revalidatePath("/financing");
  revalidatePath("/admin/financing");
}

export async function respondToOffer(formData: FormData) {
  const user = await requireUser();
  const a = await loadApp(String(formData.get("applicationId")));
  if (a.userId !== user.id || a.status !== "offered") return;
  await update(a.id, { status: formData.get("decision") === "accept" ? "accepted" : "withdrawn" });
}

export async function withdrawApplication(formData: FormData) {
  const user = await requireUser();
  const a = await loadApp(String(formData.get("applicationId")));
  if (a.userId !== user.id || !["submitted", "reviewing"].includes(a.status)) return;
  await update(a.id, { status: "withdrawn" });
}

/* ---------- Admin, acting for the partner lender ---------- */

async function requireAdmin() {
  const user = await requireUser("/admin/financing");
  if (user.role !== "admin") throw new Error("Admins only");
}

export async function markReviewing(formData: FormData) {
  await requireAdmin();
  const a = await loadApp(String(formData.get("applicationId")));
  if (a.status !== "submitted") return;
  await update(a.id, { status: "reviewing", partnerName: String(formData.get("partnerName") ?? "").trim() || null });
}

export async function recordOffer(formData: FormData) {
  await requireAdmin();
  const a = await loadApp(String(formData.get("applicationId")));
  if (!["submitted", "reviewing"].includes(a.status)) return;
  const amount = Math.round(Number(formData.get("offerAmountNaira")));
  const monthly = Math.round(Number(formData.get("offerMonthlyNaira")));
  const tenor = Math.round(Number(formData.get("offerTenorMonths")));
  const partnerName = String(formData.get("partnerName") ?? "").trim();
  const terms = String(formData.get("offerTerms") ?? "").trim();
  if (!(amount > 0 && monthly > 0 && tenor > 0) || partnerName.length < 2 || terms.length < 10) return;
  await update(a.id, {
    status: "offered",
    partnerName,
    offerAmountNaira: amount,
    offerMonthlyNaira: monthly,
    offerTenorMonths: tenor,
    offerTerms: terms,
  });
}

export async function declineApplication(formData: FormData) {
  await requireAdmin();
  const a = await loadApp(String(formData.get("applicationId")));
  if (!["submitted", "reviewing"].includes(a.status)) return;
  await update(a.id, { status: "declined", adminNote: String(formData.get("adminNote") ?? "").trim() || null });
}
