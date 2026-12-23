import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Join Buildpadi" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  const { role, next } = await searchParams;
  const initialRole = role === "pro" || role === "supplier" ? role : "client";
  return (
    <div className="container-bp flex justify-center py-14">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold text-navy-900">Join Buildpadi</h1>
        <p className="mt-1 text-sm text-slate-600">Free to join. Choose how you&apos;ll use the app.</p>
        <SignupForm initialRole={initialRole} next={next} />
        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-leaf-600">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
