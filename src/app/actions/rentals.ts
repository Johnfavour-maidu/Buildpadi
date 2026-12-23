"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { EQUIPMENT_CATEGORIES } from "@/lib/constants";
import { testReference } from "@/lib/payments";
import { uploadPhoto } from "@/lib/upload";
import { rentalDays, rentalPrice } from "@/lib/rental-pricing";
import type { FormState } from "./auth";

const { equipment, rentals, escrowLedger } = schema;

const optionalInt = z.preprocess((v) => (v === "" || v === null ? undefined : v), z.coerce.number().int().min(0).optional());

const equipmentSchema = z.object({
  name: z.string().trim().min(3, "Enter the equipment name"),
  category: z.enum(EQUIPMENT_CATEGORIES.map((c) => c.slug) as [string, ...string[]]),
  city: z.string().trim().min(2, "Choose a city"),
  dailyRateNaira: z.coerce.number().int().min(500, "Enter a daily rate"),
  weeklyRateNaira: optionalInt,
  depositNaira: z.coerce.number().int().min(0),
  operatorAvailable: z.string().optional(),
  operatorDailyNaira: optionalInt,
  description: z.string().trim().max(2000).optional(),
});

export async function addEquipment(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/dashboard/equipment");
  const parsed = equipmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const withOperator = d.operatorAvailable === "on";
  if (withOperator && !d.operatorDailyNaira) return { error: "Enter the operator's daily rate" };
  const photo = await uploadPhoto(formData.get("photo"), `equipment/${user.id}`);
  if (photo.error) return { error: photo.error };
  await db().insert(equipment).values({
    ownerId: user.id,
    name: d.name,
    category: d.category,
    city: d.city,
    dailyRateNaira: d.dailyRateNaira,
    weeklyRateNaira: d.weeklyRateNaira || null,
    depositNaira: d.depositNaira,
    operatorAvailable: withOperator,
    operatorDailyNaira: withOperator ? d.operatorDailyNaira : null,
    description: d.description || null,
    imageUrl: photo.url,
  });
  revalidatePath("/dashboard/equipment");
  revalidatePath("/equipment");
  return { ok: "Equipment listed. Renters can now book it." };
}

export async function toggleEquipment(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  const active = formData.get("active") === "true";
  await db().update(equipment).set({ active }).where(and(eq(equipment.id, id), eq(equipment.ownerId, user.id)));
  revalidatePath("/dashboard/equipment");
  revalidatePath("/equipment");
}

const bookingSchema = z.object({
  equipmentId: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a start date"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose an end date"),
  withOperator: z.string().optional(),
  siteAddress: z.string().trim().min(5, "Enter the site address"),
});

export async function requestRental(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const item = await db().query.equipment.findFirst({ where: eq(equipment.id, d.equipmentId) });
  if (!item || !item.active) return { error: "This equipment is not available" };
  if (item.ownerId === user.id) return { error: "You can't rent your own equipment" };
  const today = new Date().toISOString().slice(0, 10);
  if (d.startDate < today) return { error: "Start date can't be in the past" };
  const days = rentalDays(d.startDate, d.endDate);
  if (days < 1) return { error: "End date must be on or after the start date" };
  if (days > 180) return { error: "For hires longer than 6 months, contact the owner directly" };

  // Refuse dates that overlap an existing active booking.
  const clash = await db().query.rentals.findFirst({
    where: and(
      eq(rentals.equipmentId, item.id),
      inArray(rentals.status, ["confirmed", "paid", "on_hire"]),
      lte(rentals.startDate, d.endDate),
      gte(rentals.endDate, d.startDate),
    ),
  });
  if (clash) return { error: "Those dates are already booked. Try different dates." };

  const withOperator = d.withOperator === "on" && item.operatorAvailable;
  const price = rentalPrice(item, days, withOperator);
  const [rental] = await db()
    .insert(rentals)
    .values({
      equipmentId: item.id,
      renterId: user.id,
      ownerId: item.ownerId,
      startDate: d.startDate,
      endDate: d.endDate,
      days,
      withOperator,
      rentNaira: price.total,
      depositNaira: item.depositNaira,
      siteAddress: d.siteAddress,
    })
    .returning();
  redirect(`/rentals/${rental.id}`);
}

async function loadRental(id: string) {
  const r = await db().query.rentals.findFirst({ where: eq(rentals.id, id) });
  if (!r) throw new Error("Rental not found");
  return r;
}

async function setStatus(id: string, values: Partial<typeof rentals.$inferInsert>) {
  await db().update(rentals).set({ ...values, updatedAt: new Date() }).where(eq(rentals.id, id));
  revalidatePath(`/rentals/${id}`);
  revalidatePath("/rentals");
}

export async function respondToRental(formData: FormData) {
  const user = await requireUser();
  const r = await loadRental(String(formData.get("rentalId")));
  if (r.ownerId !== user.id || r.status !== "requested") return;
  await setStatus(r.id, { status: formData.get("decision") === "accept" ? "confirmed" : "declined" });
}

export async function cancelRental(formData: FormData) {
  const user = await requireUser();
  const r = await loadRental(String(formData.get("rentalId")));
  if (r.renterId !== user.id || !["requested", "confirmed"].includes(r.status)) return;
  await setStatus(r.id, { status: "cancelled" });
}

/** Renter pays rent + refundable deposit into safe hold (test mode). */
export async function payRental(formData: FormData) {
  const user = await requireUser();
  const r = await loadRental(String(formData.get("rentalId")));
  if (r.renterId !== user.id || r.status !== "confirmed") return;
  await db().insert(escrowLedger).values({
    rentalId: r.id,
    type: "hold",
    amountNaira: r.rentNaira + r.depositNaira,
    reference: testReference("RNT"),
  });
  await setStatus(r.id, { status: "paid" });
}

/** Owner hands the machine over, with a photo of its condition. */
export async function handOver(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const r = await loadRental(String(formData.get("rentalId")));
  if (r.ownerId !== user.id || r.status !== "paid") return { error: "This rental isn't ready for handover" };
  const photo = await uploadPhoto(formData.get("photo"), `rentals/${r.id}`);
  if (photo.error) return { error: photo.error };
  if (!photo.url) return { error: "Take a photo of the equipment's condition at handover" };
  await setStatus(r.id, {
    status: "on_hire",
    handoverPhotoUrl: photo.url,
    handoverNote: String(formData.get("note") ?? "").trim() || null,
  });
  return { ok: "Handover recorded" };
}

/** Renter (or owner) records the return, with a photo. */
export async function markReturned(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const r = await loadRental(String(formData.get("rentalId")));
  if ((r.renterId !== user.id && r.ownerId !== user.id) || r.status !== "on_hire") return { error: "This rental isn't on hire" };
  const photo = await uploadPhoto(formData.get("photo"), `rentals/${r.id}`);
  if (photo.error) return { error: photo.error };
  if (!photo.url) return { error: "Take a photo of the equipment's condition at return" };
  await setStatus(r.id, {
    status: "returned",
    returnPhotoUrl: photo.url,
    returnNote: String(formData.get("note") ?? "").trim() || null,
  });
  return { ok: "Return recorded" };
}

/** Owner confirms the machine came back fine: rent is released and the deposit refunded. */
export async function completeRental(formData: FormData) {
  const user = await requireUser();
  const r = await loadRental(String(formData.get("rentalId")));
  if (r.ownerId !== user.id || r.status !== "returned") return;
  await db().insert(escrowLedger).values({ rentalId: r.id, type: "release", amountNaira: r.rentNaira, reference: testReference("REL") });
  if (r.depositNaira > 0) {
    await db().insert(escrowLedger).values({ rentalId: r.id, type: "refund", amountNaira: r.depositNaira, reference: testReference("DEP") });
  }
  await setStatus(r.id, { status: "completed" });
}

/** Either side reports a problem; money stays held while the Buildpadi team reviews it. */
export async function disputeRental(formData: FormData) {
  const user = await requireUser();
  const r = await loadRental(String(formData.get("rentalId")));
  const reason = String(formData.get("reason") ?? "").trim();
  if ((r.renterId !== user.id && r.ownerId !== user.id) || !["paid", "on_hire", "returned"].includes(r.status) || reason.length < 5) return;
  await setStatus(r.id, { status: "disputed", disputeReason: reason });
}
