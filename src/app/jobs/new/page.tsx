import type { Metadata } from "next";
import { hasDatabase } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SetupNotice } from "@/components/ui";
import { JobForm } from "./job-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Post a job" };

export default async function NewJobPage() {
  if (!hasDatabase()) return <SetupNotice />;
  await requireUser("/jobs/new");
  return (
    <div className="container-bp max-w-2xl py-10">
      <h1 className="text-2xl font-bold text-navy-900">Post a job for bids</h1>
      <p className="mt-1 text-slate-600">
        Describe the work once. Verified professionals send their price and timeline, and you compare
        them side by side. When you pick one, a tracked project is set up with safe stage payments.
      </p>
      <JobForm />
    </div>
  );
}
