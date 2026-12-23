import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, SetupNotice } from "@/components/ui";
import { deletePortfolioItem } from "@/app/actions/profile";
import { PortfolioForm, ProProfileForm, SupplierProfileForm } from "./forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My profile" };

export default async function ProfilePage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/dashboard/profile");
  if (user.role === "client") redirect("/dashboard");
  const me = await db().query.users.findFirst({ where: eq(schema.users.id, user.id) });

  if (user.role === "supplier") {
    const profile = await db().query.supplierProfiles.findFirst({ where: eq(schema.supplierProfiles.userId, user.id) });
    return (
      <>
        <PageHeader title="Business profile">This is what buyers see next to your products.</PageHeader>
        <div className="container-bp max-w-2xl py-8">
          <SupplierProfileForm profile={profile ?? null} defaults={{ city: me?.city ?? "", whatsapp: me?.phone ?? "" }} />
        </div>
      </>
    );
  }

  const [profile, portfolio] = await Promise.all([
    db().query.proProfiles.findFirst({ where: eq(schema.proProfiles.userId, user.id) }),
    db().select().from(schema.portfolioItems).where(eq(schema.portfolioItems.proId, user.id)).orderBy(desc(schema.portfolioItems.createdAt)),
  ]);

  return (
    <>
      <PageHeader title="Professional profile">Clients use this to decide whether to contact you.</PageHeader>
      <div className="container-bp grid max-w-5xl gap-8 py-8 lg:grid-cols-[1fr_360px]">
        <ProProfileForm profile={profile ?? null} defaults={{ city: me?.city ?? "", whatsapp: me?.phone ?? "" }} />
        <div>
          <div className="card p-5">
            <h2 className="font-semibold text-navy-900">Portfolio</h2>
            <p className="text-sm text-slate-500">Show clients the work you&apos;ve done.</p>
            <PortfolioForm />
          </div>
          {portfolio.length > 0 && (
            <ul className="mt-4 space-y-2">
              {portfolio.map((p) => (
                <li key={p.id} className="card flex items-center justify-between gap-3 p-3 text-sm">
                  <span className="truncate text-navy-900">{p.title}</span>
                  <form action={deletePortfolioItem}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="text-xs text-slate-500 hover:text-red-600">Remove</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
