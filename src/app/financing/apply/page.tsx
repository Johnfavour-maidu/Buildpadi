import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isUuid } from "@/lib/constants";
import { SetupNotice } from "@/components/ui";
import { ApplyForm } from "./apply-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Apply for financing" };

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; order?: string; project?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/financing/apply");
  let order: { id: string; total: number } | null = null;
  let project: { id: string; title: string; budget: number } | null = null;
  if (sp.order && isUuid(sp.order)) {
    const o = await db().query.orders.findFirst({ where: eq(schema.orders.id, sp.order) });
    if (o && o.buyerId === user.id) order = { id: o.id, total: o.totalNaira };
  }
  if (sp.project && isUuid(sp.project)) {
    const p = await db().query.projects.findFirst({ where: eq(schema.projects.id, sp.project) });
    if (p && p.ownerId === user.id) project = { id: p.id, title: p.title, budget: p.budgetNaira };
  }
  const type = order ? "materials" : project ? "project" : sp.type === "project" ? "project" : "materials";

  return (
    <div className="container-bp max-w-2xl py-10">
      <h1 className="text-2xl font-bold text-navy-900">{type === "materials" ? "Pay later for materials" : "Apply for project financing"}</h1>
      <p className="mt-1 text-slate-600">It takes a few minutes. Applying is free and doesn&apos;t commit you to anything.</p>
      <ApplyForm initialType={type} order={order} project={project} />
    </div>
  );
}
