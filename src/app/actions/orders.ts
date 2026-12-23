"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { testReference } from "@/lib/payments";
import type { FormState } from "./auth";

const { orders, orderItems, products, escrowLedger, reviews, leftovers } = schema;

/** Keep leftover lots in step with the order that bought them. */
async function syncLeftovers(orderId: string, status: "sold" | "available") {
  const items = await db().select({ leftoverId: orderItems.leftoverId }).from(orderItems).where(eq(orderItems.orderId, orderId));
  for (const it of items) {
    if (it.leftoverId) await db().update(leftovers).set({ status }).where(eq(leftovers.id, it.leftoverId));
  }
}

const orderSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1),
  deliveryAddress: z.string().trim().min(5, "Enter a delivery address"),
});

export async function createOrder(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = orderSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { productId, quantity, deliveryAddress } = parsed.data;

  const product = await db().query.products.findFirst({ where: eq(products.id, productId) });
  if (!product || !product.active) return { error: "This item is no longer available" };
  if (product.supplierId === user.id) return { error: "You can't order your own product" };
  if (quantity > product.stock) return { error: `Only ${product.stock} available` };

  const [order] = await db()
    .insert(orders)
    .values({
      buyerId: user.id,
      supplierId: product.supplierId,
      totalNaira: product.priceNaira * quantity,
      deliveryAddress,
    })
    .returning();
  await db().insert(orderItems).values({
    orderId: order.id,
    productId: product.id,
    name: product.name,
    unit: product.unit,
    quantity,
    unitPriceNaira: product.priceNaira,
  });
  redirect(`/orders/${order.id}`);
}

async function loadOrder(orderId: string) {
  const order = await db().query.orders.findFirst({ where: eq(orders.id, orderId) });
  if (!order) throw new Error("Order not found");
  return order;
}

async function touch(orderId: string, values: Partial<typeof orders.$inferInsert>) {
  await db()
    .update(orders)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(orders.id, orderId));
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
}

/** Buyer pays into escrow (test mode records the hold without charging). */
export async function payOrder(formData: FormData) {
  const user = await requireUser();
  const order = await loadOrder(String(formData.get("orderId")));
  if (order.buyerId !== user.id || order.status !== "awaiting_payment") return;
  await db().insert(escrowLedger).values({
    orderId: order.id,
    type: "hold",
    amountNaira: order.totalNaira,
    reference: testReference("ORD"),
  });
  // Reserve the stock now that the order is paid.
  const items = await db().select().from(orderItems).where(eq(orderItems.orderId, order.id));
  for (const it of items) {
    if (it.productId) {
      await db()
        .update(products)
        .set({ stock: sql`greatest(${products.stock} - ${it.quantity}, 0)` })
        .where(eq(products.id, it.productId));
    }
  }
  await touch(order.id, { status: "in_escrow" });
}

/** Supplier marks the order as delivered. */
export async function markDelivered(formData: FormData) {
  const user = await requireUser();
  const order = await loadOrder(String(formData.get("orderId")));
  if (order.supplierId !== user.id || order.status !== "in_escrow") return;
  await touch(order.id, { status: "delivered" });
}

/** Buyer confirms delivery; money is released to the supplier. */
export async function releaseOrder(formData: FormData) {
  const user = await requireUser();
  const order = await loadOrder(String(formData.get("orderId")));
  if (order.buyerId !== user.id || !["in_escrow", "delivered"].includes(order.status)) return;
  await db().insert(escrowLedger).values({
    orderId: order.id,
    type: "release",
    amountNaira: order.totalNaira,
    reference: testReference("REL"),
  });
  await syncLeftovers(order.id, "sold");
  await touch(order.id, { status: "released" });
}

export async function disputeOrder(formData: FormData) {
  const user = await requireUser();
  const order = await loadOrder(String(formData.get("orderId")));
  const reason = String(formData.get("reason") ?? "").trim();
  if (order.buyerId !== user.id || !["in_escrow", "delivered"].includes(order.status) || reason.length < 5) return;
  await touch(order.id, { status: "disputed", disputeReason: reason });
}

export async function cancelOrder(formData: FormData) {
  const user = await requireUser();
  const order = await loadOrder(String(formData.get("orderId")));
  if (order.buyerId !== user.id || order.status !== "awaiting_payment") return;
  await syncLeftovers(order.id, "available");
  await touch(order.id, { status: "cancelled" });
}

const reviewSchema = z.object({
  orderId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

/** Reviews are only allowed after a completed (released) order. */
export async function reviewOrder(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Choose a rating from 1 to 5 stars" };
  const order = await loadOrder(parsed.data.orderId);
  if (order.buyerId !== user.id || order.status !== "released") {
    return { error: "You can review once the order is complete" };
  }
  const existing = await db().query.reviews.findFirst({
    where: and(eq(reviews.orderId, order.id), eq(reviews.reviewerId, user.id)),
  });
  if (existing) return { error: "You've already reviewed this order" };
  await db().insert(reviews).values({
    reviewerId: user.id,
    subjectId: order.supplierId,
    orderId: order.id,
    rating: parsed.data.rating,
    comment: parsed.data.comment || null,
  });
  revalidatePath(`/orders/${order.id}`);
  return { ok: "Thanks! Your review has been posted." };
}
