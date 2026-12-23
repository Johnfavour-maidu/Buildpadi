import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { tradeName } from "@/lib/constants";
import { SetupNotice } from "@/components/ui";
import { NewProjectForm } from "./new-project-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ pro?: string; abroad?: string }> }) {
  const { pro: proParam, abroad } = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  await requireUser(`/projects/new${proParam ? `?pro=${proParam}` : ""}`);

  let pro: { id: string; name: string; trade: string } | null = null;
  if (proParam && /^[0-9a-f-]{36}$/i.test(proParam)) {
    const [row] = await db()
      .select({ id: schema.users.id, name: schema.users.name, trade: schema.proProfiles.trade })
      .from(schema.proProfiles)
      .innerJoin(schema.users, eq(schema.users.id, schema.proProfiles.userId))
      .where(eq(schema.users.id, proParam));
    pro = row ?? null;
  }

  return (
    <div className="container-bp max-w-2xl py-10">
      <h1 className="text-2xl font-bold text-navy-900">Start a project</h1>
      <p className="mt-1 text-slate-600">
        Set up your build in stages. You&apos;ll pay each stage into safe hold and release it only when
        you&apos;re happy with the work.
      </p>
      <NewProjectForm pro={pro ? { ...pro, trade: tradeName(pro.trade) } : null} abroad={abroad === "1"} />
    </div>
  );
}
