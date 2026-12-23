"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SERVICES, type ServiceType } from "@/lib/constants";
import { testReference } from "@/lib/payments";
import type { FormState } from "./auth";

const { serviceRequests, escrowLedger, projects, products } = schema;
const TYPES = Object.keys(SERVICES) as [ServiceType, ...ServiceType[]];

const requestSchema = z.object({
  type: z.enum(TYPES),
  city: z.string().trim().min(2, "Choose a city"),
  location: z.string().trim().min(3, "Enter the address or area"),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  details: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(3000),
  projectId: z.string().uuid().optional().or(z.literal("")),
  productId: z.string().uuid().optional().or(z.literal("")),
});

/** Extra fields some services ask for, stored as JSON text. */
const EXTRA_FIELDS = ["truckType", "dropoff", "plotSize", "titleType", "buildingSize", "samples"];

export async function requestService(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = requestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  let projectId: string | null = null;
  if (d.projectId) {
    const p = await db().query.projects.findFirst({ where: eq(projects.id, d.projectId) });
    if (p && p.ownerId === user.id) projectId = p.id;
  }
  let productId: string | null = null;
  if (d.productId) {
    const p = await db().query.products.findFirst({ where: eq(products.id, d.productId) });
    if (p) productId = p.id;
  }
  if (d.type === "truck" && !String(formData.get("dropoff") ?? "").trim()) {
    return { error: "Enter where the truck is going" };
  }

  const extra: Record<string, string> = {};
  for (const k of EXTRA_FIELDS) {
    const v = String(formData.get(k) ?? "").trim();
    if (v) extra[k] = v.slice(0, 300);
  }

  const [req] = await db()
    .insert(serviceRequests)
    .values({
      userId: user.id,
      type: d.type,
      city: d.city,
      location: d.location,
      preferredDate: d.preferredDate || null,
      details: d.details,
      extra: Object.keys(extra).length ? JSON.stringify(extra) : null,
      projectId,
      productId,
    })
    .returning();
  redirect(`/requests/${req.id}`);
}

async function loadRequest(id: string) {
  const r = await db().query.serviceRequests.findFirst({ where: eq(serviceRequests.id, id) });
  if (!r) throw new Error("Request not found");
  return r;
}

async function update(id: string, values: Partial<typeof serviceRequests.$inferInsert>) {
  await db().update(serviceRequests).set({ ...values, updatedAt: new Date() }).where(eq(serviceRequests.id, id));
  revalidatePath(`/requests/${id}`);
  revalidatePath("/requests");
  revalidatePath("/admin/services");
}

export async function payService(formData: FormData) {
  const user = await requireUser();
  const r = await loadRequest(String(formData.get("requestId")));
  if (r.userId !== user.id || r.status !== "quoted" || !r.quoteNaira) return;
  await db().insert(escrowLedger).values({
    serviceRequestId: r.id,
    type: "hold",
    amountNaira: r.quoteNaira,
    reference: testReference("SRV"),
  });
  await update(r.id, { status: "paid" });
}

export async function cancelService(formData: FormData) {
  const user = await requireUser();
  const r = await loadRequest(String(formData.get("requestId")));
  if (r.userId !== user.id || !["submitted", "quoted"].includes(r.status)) return;
  await update(r.id, { status: "cancelled" });
}

/* ---------- Buildpadi team actions ---------- */

async function requireAdmin() {
  const user = await requireUser("/admin/services");
  if (user.role !== "admin") throw new Error("Admins only");
  return user;
}

export async function quoteService(formData: FormData) {
  await requireAdmin();
  const r = await loadRequest(String(formData.get("requestId")));
  const quote = Math.round(Number(formData.get("quoteNaira")));
  if (!["submitted", "quoted"].includes(r.status) || !Number.isFinite(quote) || quote < 1) return;
  await update(r.id, { status: "quoted", quoteNaira: quote, quoteNote: String(formData.get("quoteNote") ?? "").trim() || null });
}

export async function scheduleService(formData: FormData) {
  await requireAdmin();
  const r = await loadRequest(String(formData.get("requestId")));
  const date = String(formData.get("scheduledFor") ?? "");
  if (r.status !== "paid" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  await update(r.id, { status: "scheduled", scheduledFor: date });
}

/** Deliver the report and release the held payment to the partner who did the work. */
export async function completeService(formData: FormData) {
  await requireAdmin();
  const r = await loadRequest(String(formData.get("requestId")));
  if (!["paid", "scheduled"].includes(r.status)) return;
  const reportNote = String(formData.get("reportNote") ?? "").trim();
  if (reportNote.length < 5) return;
  const reportUrl = String(formData.get("reportUrl") ?? "").trim();
  if (r.quoteNaira) {
    await db().insert(escrowLedger).values({
      serviceRequestId: r.id,
      type: "release",
      amountNaira: r.quoteNaira,
      reference: testReference("REL"),
    });
  }
  // A quality test that passed gives the product its "tested" badge.
  if (r.type === "quality_test" && r.productId && formData.get("passed") === "on") {
    await db().update(products).set({ tested: true, testedNote: reportNote.slice(0, 200) }).where(eq(products.id, r.productId));
    revalidatePath(`/marketplace/${r.productId}`);
  }
  await update(r.id, { status: "completed", reportNote, reportUrl: /^https?:\/\//.test(reportUrl) ? reportUrl : null });
}

export async function adminCancelService(formData: FormData) {
  await requireAdmin();
  const r = await loadRequest(String(formData.get("requestId")));
  if (r.status === "completed") return;
  if (["paid", "scheduled"].includes(r.status) && r.quoteNaira) {
    await db().insert(escrowLedger).values({ serviceRequestId: r.id, type: "refund", amountNaira: r.quoteNaira, reference: testReference("RFD") });
  }
  await update(r.id, { status: "cancelled" });
}
