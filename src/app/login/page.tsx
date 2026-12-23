import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="container-bp flex justify-center py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-navy-900">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-600">Log in to your Buildpadi account.</p>
        <LoginForm next={next} />
        <p className="mt-6 text-center text-sm text-slate-600">
          New to Buildpadi?{" "}
          <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-leaf-600">
            Join free
          </Link>
        </p>
      </div>
    </div>
  );
}
