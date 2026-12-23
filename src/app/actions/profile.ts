"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { MATERIAL_CATEGORIES, TRADES } from "@/lib/constants";
import type { FormState } from "./auth";

const { proProfiles, supplierProfiles, portfolioItems, products, verifications } = schema;

const optionalUrl = z
  .string()
  .trim()
  .url("Enter a full link starting with https://")
  .optional()
  .or(z.literal(""));

const proSchema = z.object({
  trade: z.enum(TRADES.map((t) => t.slug) as [string, ...string[]]),
  headline: z.string().trim().min(10, "Write a one-line summary of what you do (10+ characters)").max(140),
  bio: z.string().trim().max(3000).optional(),
  city: z.string().trim().min(2),
  yearsExperience: z.coerce.number().int().min(0).max(70),
  dayRateNaira: z.coerce.number().int().min(0).optional(),
  whatsapp: z.string().trim().max(20).optional(),
  avatarUrl: optionalUrl,
});

export async function saveProProfile(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "pro") return { error: "Only professional accounts have a pro profile" };
  const parsed = proSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = { ...parsed.data, dayRateNaira: parsed.data.dayRateNaira || null, avatarUrl: parsed.data.avatarUrl || null };
  await db()
    .insert(proProfiles)
    .values({ userId: user.id, ...v })
    .onConflictDoUpdate({ target: proProfiles.userId, set: v });
  revalidatePath("/dashboard");
  revalidatePath(`/pros/${user.id}`);
  return { ok: "Profile saved. Clients can now find you." };
}

const supplierSchema = z.object({
  businessName: z.string().trim().min(2, "Enter your business name"),
  city: z.string().trim().min(2),
  address: z.string().trim().max(300).optional(),
  whatsapp: z.string().trim().max(20).optional(),
  description: z.string().trim().max(2000).optional(),
});

export async function saveSupplierProfile(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "supplier") return { error: "Only supplier accounts have a business profile" };
  const parsed = supplierSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db()
    .insert(supplierProfiles)
    .values({ userId: user.id, ...parsed.data })
    .onConflictDoUpdate({ target: supplierProfiles.userId, set: parsed.data });
  revalidatePath("/dashboard");
  return { ok: "Business profile saved. You can now list products." };
}

const portfolioSchema = z.object({
  title: z.string().trim().min(3, "Give the project a title"),
  description: z.string().trim().max(500).optional(),
  imageUrl: optionalUrl,
});

export async function addPortfolioItem(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "pro") return { error: "Only professionals can add portfolio items" };
  const parsed = portfolioSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db().insert(portfolioItems).values({ proId: user.id, ...parsed.data, imageUrl: parsed.data.imageUrl || null });
  revalidatePath("/dashboard/profile");
  revalidatePath(`/pros/${user.id}`);
  return { ok: "Added to your portfolio" };
}

export async function deletePortfolioItem(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await db().delete(portfolioItems).where(and(eq(portfolioItems.id, id), eq(portfolioItems.proId, user.id)));
  revalidatePath("/dashboard/profile");
}

const productSchema = z.object({
  name: z.string().trim().min(3, "Enter the product name"),
  category: z.enum(MATERIAL_CATEGORIES.map((c) => c.slug) as [string, ...string[]]),
  unit: z.string().trim().min(1, "Enter the unit, e.g. bag"),
  priceNaira: z.coerce.number().int().min(1, "Enter a price"),
  stock: z.coerce.number().int().min(0),
  description: z.string().trim().max(2000).optional(),
  imageUrl: optionalUrl,
  isSmart: z.string().optional(),
  smartBenefit: z.string().trim().max(500).optional(),
  smartSavings: z.string().trim().max(300).optional(),
  installTrade: z.string().trim().optional(),
});

export async function addProduct(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "supplier") return { error: "Only suppliers can list products" };
  const profile = await db().query.supplierProfiles.findFirst({ where: eq(supplierProfiles.userId, user.id) });
  if (!profile) return { error: "Save your business profile first" };
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { isSmart, smartBenefit, smartSavings, installTrade, ...rest } = parsed.data;
  const smart = isSmart === "on";
  if (smart && !smartBenefit) return { error: "Explain in plain words what this smart material does" };
  await db()
    .insert(products)
    .values({
      supplierId: user.id,
      ...rest,
      imageUrl: rest.imageUrl || null,
      isSmart: smart,
      smartBenefit: smart ? smartBenefit || null : null,
      smartSavings: smart ? smartSavings || null : null,
      installTrade: smart && TRADES.some((t) => t.slug === installTrade) ? installTrade : null,
    });
  revalidatePath("/smart");
  revalidatePath("/dashboard/listings");
  revalidatePath("/marketplace");
  return { ok: "Product listed" };
}

export async function updateProductStock(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  const price = Number(formData.get("priceNaira"));
  const stock = Number(formData.get("stock"));
  const active = formData.get("active") === "on";
  if (!Number.isFinite(price) || price < 1 || !Number.isFinite(stock) || stock < 0) return;
  await db()
    .update(products)
    .set({ priceNaira: Math.round(price), stock: Math.round(stock), active })
    .where(and(eq(products.id, id), eq(products.supplierId, user.id)));
  revalidatePath("/dashboard/listings");
  revalidatePath("/marketplace");
}

const verificationSchema = z.object({
  type: z.enum(["id", "business", "professional_body", "skills_test"]),
  label: z.string().trim().min(3, "Describe what should be checked").max(120),
});

/** Users request a check; the Buildpadi team reviews it and marks it verified. */
export async function requestVerification(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = verificationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const existing = await db().query.verifications.findFirst({
    where: and(eq(verifications.userId, user.id), eq(verifications.type, parsed.data.type), eq(verifications.status, "pending")),
  });
  if (existing) return { error: "You already have a pending request of this type" };
  await db().insert(verifications).values({ userId: user.id, ...parsed.data });
  revalidatePath("/dashboard");
  return { ok: "Request sent. Our team will contact you to complete the check." };
}
