"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { testReference } from "@/lib/payments";
import { uploadPhoto } from "@/lib/upload";
import type { FormState } from "./auth";

const { housePlans, planPurchases, proProfiles } = schema;

const planSchema = z.object({
  title: z.string().trim().min(5, "Give the plan a title"),
  bedrooms: z.coerce.number().int().min(1).max(12),
  bathrooms: z.coerce.number().int().min(1).max(12),
  floors: z.coerce.number().int().min(1).max(4),
  floorAreaM2: z.coerce.number().int().min(20, "Enter the total floor area").max(5000),
  plotSize: z.string().trim().max(80).optional(),
  style: z.string().trim().max(60).optional(),
  description: z.string().trim().min(30, "Describe the layout (30+ characters)").max(3000),
  priceNaira: z.coerce.number().int().min(1000, "Enter a price"),
  planFileUrl: z.string().trim().url("Add a link to the full drawings (Google Drive, Dropbox…)"),
});

async function requireArchitect() {
  const user = await requireUser("/dashboard/plans");
  if (user.role === "admin") return user;
  const profile = await db().query.proProfiles.findFirst({ where: eq(proProfiles.userId, user.id) });
  if (!profile || profile.trade !== "architect") return null;
  return user;
}

export async function addPlan(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireArchitect();
  if (!user) return { error: "Only architects can sell house plans. Set your trade to Architect in your profile." };
  const parsed = planSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const photo = await uploadPhoto(formData.get("photo"), `plans/${user.id}`);
  if (photo.error) return { error: photo.error };
  const [plan] = await db()
    .insert(housePlans)
    .values({
      ...parsed.data,
      plotSize: parsed.data.plotSize || null,
      style: parsed.data.style || null,
      architectId: user.id,
      imageUrl: photo.url,
    })
    .returning();
  redirect(`/plans/${plan.id}`);
}

export async function togglePlan(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await db()
    .update(housePlans)
    .set({ active: formData.get("active") === "true" })
    .where(and(eq(housePlans.id, id), eq(housePlans.architectId, user.id)));
  revalidatePath("/dashboard/plans");
  revalidatePath("/plans");
}

/** Plans are digital: once paid (test mode), the buyer gets the drawings link straight away. */
export async function buyPlan(formData: FormData) {
  const user = await requireUser();
  const plan = await db().query.housePlans.findFirst({ where: eq(housePlans.id, String(formData.get("planId"))) });
  if (!plan || !plan.active || plan.architectId === user.id) return;
  const existing = await db().query.planPurchases.findFirst({
    where: and(eq(planPurchases.planId, plan.id), eq(planPurchases.buyerId, user.id)),
  });
  if (!existing) {
    await db().insert(planPurchases).values({
      planId: plan.id,
      buyerId: user.id,
      priceNaira: plan.priceNaira,
      reference: testReference("PLN"),
    });
  }
  revalidatePath(`/plans/${plan.id}`);
}
