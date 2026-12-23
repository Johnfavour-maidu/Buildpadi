"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, sum } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { FormState } from "./auth";

const { groupBuys, groupBuyPledges, products, orders, orderItems } = schema;

const createSchema = z.object({
  productId: z.string().uuid("Choose a product"),
  dealPriceNaira: z.coerce.number().int().min(1, "Enter the group price"),
  targetQuantity: z.coerce.number().int().min(2, "Target must be at least 2"),
  closesOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a closing date"),
});

export async function createGroupBuy(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "supplier") return { error: "Only suppliers can start group deals" };
  const parsed = createSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const product = await db().query.products.findFirst({ where: eq(products.id, d.productId) });
  if (!product || product.supplierId !== user.id) return { error: "Choose one of your own products" };
  if (d.dealPriceNaira >= product.priceNaira) return { error: "The group price must be lower than your normal price" };
  if (d.targetQuantity > product.stock) return { error: `You only have ${product.stock} in stock` };
  if (d.closesOn <= new Date().toISOString().slice(0, 10)) return { error: "Closing date must be in the future" };
  const [gb] = await db()
    .insert(groupBuys)
    .values({ ...d, supplierId: user.id })
    .returning();
  redirect(`/group-buys/${gb.id}`);
}

async function pledgedTotal(groupBuyId: string) {
  const [{ total }] = await db()
    .select({ total: sum(groupBuyPledges.quantity) })
    .from(groupBuyPledges)
    .where(eq(groupBuyPledges.groupBuyId, groupBuyId));
  return Number(total ?? 0);
}

const pledgeSchema = z.object({
  groupBuyId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1, "Enter how many you want"),
  deliveryAddress: z.string().trim().min(5, "Enter a delivery address"),
});

export async function pledge(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = pledgeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const gb = await db().query.groupBuys.findFirst({ where: eq(groupBuys.id, parsed.data.groupBuyId) });
  if (!gb || gb.status !== "open" || gb.closesOn < new Date().toISOString().slice(0, 10)) return { error: "This deal is closed" };
  if (gb.supplierId === user.id) return { error: "You can't join your own deal" };
  const existing = await db().query.groupBuyPledges.findFirst({
    where: and(eq(groupBuyPledges.groupBuyId, gb.id), eq(groupBuyPledges.userId, user.id)),
  });
  if (existing) return { error: "You've already joined this deal" };
  const product = await db().query.products.findFirst({ where: eq(products.id, gb.productId) });
  const already = await pledgedTotal(gb.id);
  if (product && already + parsed.data.quantity > product.stock) {
    return { error: `Only ${Math.max(0, product.stock - already)} left in this deal` };
  }
  await db().insert(groupBuyPledges).values({ ...parsed.data, userId: user.id });
  revalidatePath(`/group-buys/${gb.id}`);
  revalidatePath("/group-buys");
  return { ok: "You're in! You'll only pay if the group reaches its target." };
}

export async function leaveGroupBuy(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("groupBuyId"));
  const gb = await db().query.groupBuys.findFirst({ where: eq(groupBuys.id, id) });
  if (!gb || gb.status !== "open") return;
  await db().delete(groupBuyPledges).where(and(eq(groupBuyPledges.groupBuyId, id), eq(groupBuyPledges.userId, user.id)));
  revalidatePath(`/group-buys/${id}`);
}

/**
 * Supplier closes the deal. If the target was reached, every pledge becomes an order at the
 * group price, waiting for that buyer to pay safely. Otherwise nobody is charged.
 */
export async function closeGroupBuy(formData: FormData) {
  const user = await requireUser();
  const gb = await db().query.groupBuys.findFirst({ where: eq(groupBuys.id, String(formData.get("groupBuyId"))) });
  if (!gb || gb.supplierId !== user.id || gb.status !== "open") return;
  const product = await db().query.products.findFirst({ where: eq(products.id, gb.productId) });
  const pledges = await db().select().from(groupBuyPledges).where(eq(groupBuyPledges.groupBuyId, gb.id));
  const total = pledges.reduce((t, p) => t + p.quantity, 0);

  if (total < gb.targetQuantity || !product) {
    await db().update(groupBuys).set({ status: "failed" }).where(eq(groupBuys.id, gb.id));
  } else {
    for (const p of pledges) {
      const [order] = await db()
        .insert(orders)
        .values({
          buyerId: p.userId,
          supplierId: gb.supplierId,
          totalNaira: p.quantity * gb.dealPriceNaira,
          deliveryAddress: p.deliveryAddress,
        })
        .returning();
      await db().insert(orderItems).values({
        orderId: order.id,
        productId: product.id,
        name: `${product.name} (group deal)`,
        unit: product.unit,
        quantity: p.quantity,
        unitPriceNaira: gb.dealPriceNaira,
      });
      await db().update(groupBuyPledges).set({ orderId: order.id }).where(eq(groupBuyPledges.id, p.id));
    }
    await db().update(groupBuys).set({ status: "succeeded" }).where(eq(groupBuys.id, gb.id));
  }
  revalidatePath(`/group-buys/${gb.id}`);
  revalidatePath("/group-buys");
}
