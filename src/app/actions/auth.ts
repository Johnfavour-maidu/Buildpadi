"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";

export type FormState = { error?: string; ok?: string } | undefined;

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard";
}

const signupSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  phone: z.string().trim().min(7, "Enter a phone number").max(20),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["client", "pro", "supplier"]),
  city: z.string().trim().min(2, "Choose your city"),
});

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const data = parsed.data;

  const existing = await db().query.users.findFirst({ where: eq(schema.users.email, data.email) });
  if (existing) return { error: "An account with this email already exists. Try logging in." };

  const [user] = await db()
    .insert(schema.users)
    .values({
      name: data.name,
      email: data.email,
      phone: data.phone,
      city: data.city,
      role: data.role,
      passwordHash: await bcrypt.hash(data.password, 10),
    })
    .returning();

  await createSession({ id: user.id, name: user.name, email: user.email, role: user.role });
  // Pros and suppliers finish their profile before anything else.
  redirect(data.role === "client" ? safeNext(formData.get("next")) : "/dashboard/profile");
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password" };

  const user = await db().query.users.findFirst({ where: eq(schema.users.email, email) });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Email or password is incorrect" };
  }
  await createSession({ id: user.id, name: user.name, email: user.email, role: user.role });
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
