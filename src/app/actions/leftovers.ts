"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { MATERIAL_CATEGORIES } from "@/lib/constants";
import { uploadPhoto } from "@/lib/upload";
import type { FormState } from "./auth";

const { leftovers, orders, orderItems, projects } = schema;

const leftoverSchema = z.object({
  title: z.string().trim().min(3, "Say what you're selling"),
  category: z.enum(MATERIAL_CATEGORIES.map((c) => c.slug) as [string, ...string[]]),
  quantity: z.coerce.number().int().min(1, "Enter the quantity"),
  unit: z.string().trim().min(1, "Enter the unit, e.g. bags"),
  priceNaira: z.coerce.number().int().min(100, "Enter a price for the whole lot"),
  city: z.string().trim().min(2, "Choose a city"),
  pickupArea: z.string().trim().min(3, "Where can buyers collect it?"),
  condition: z.string().trim().max(500).optional(),
  batchInfo: z.string().trim().max(200).optional(),
  projectId: z.string().uuid().optional().or(z.literal("")),
});

export async function listLeftover(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/leftovers/new");
  const parsed = leftoverSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (d.category === "cement-concrete" && !d.batchInfo) {
    return { error: "For cement, add the manufacture date — buyers need to know it's still good" };
  }
  let projectId: string | null = null;
  if (d.projectId) {
    const p = await db().query.projects.findFirst({ where: eq(projects.id, d.projectId) });
    if (p && p.ownerId === user.id) projectId = p.id;
  }
  const photo = await uploadPhoto(formData.get("photo"), `leftovers/${user.id}`);
  if (photo.error) return { error: photo.error };
  const [item] = await db()
    .insert(leftovers)
    .values({
      ...d,
      condition: d.condition || null,
      batchInfo: d.batchInfo || null,
      projectId,
      sellerId: user.id,
      imageUrl: photo.url,
    })
    .returning();
  redirect(`/leftovers/${item.id}`);
}

export async function withdrawLeftover(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  await db()
    .update(leftovers)
    .set({ status: "withdrawn" })
    .where(and(eq(leftovers.id, id), eq(leftovers.sellerId, user.id), eq(leftovers.status, "available")));
  revalidatePath(`/leftovers/${id}`);
  revalidatePath("/leftovers");
}

/** Buying a lot creates a normal order with safe payment; the lot is reserved meanwhile. */
export async function buyLeftover(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(formData.get("leftoverId"));
  const address = String(formData.get("deliveryAddress") ?? "").trim();
  if (address.length < 3) return { error: "Say where it's going, or write 'I'll pick it up'" };
  const item = await db().query.leftovers.findFirst({ where: eq(leftovers.id, id) });
  if (!item || item.status !== "available") return { error: "Sorry, this lot is no longer available" };
  if (item.sellerId === user.id) return { error: "You can't buy your own listing" };

  // Reserve first so two buyers can't take the same lot.
  const reserved = await db()
    .update(leftovers)
    .set({ status: "reserved" })
    .where(and(eq(leftovers.id, id), eq(leftovers.status, "available")))
    .returning({ id: leftovers.id });
  if (reserved.length === 0) return { error: "Sorry, someone else just reserved this lot" };

  const [order] = await db()
    .insert(orders)
    .values({ buyerId: user.id, supplierId: item.sellerId, totalNaira: item.priceNaira, deliveryAddress: address })
    .returning();
  await db().insert(orderItems).values({
    orderId: order.id,
    leftoverId: item.id,
    name: `${item.title} (${item.quantity} ${item.unit}, leftover lot)`,
    unit: "lot",
    quantity: 1,
    unitPriceNaira: item.priceNaira,
  });
  redirect(`/orders/${order.id}`);
}
