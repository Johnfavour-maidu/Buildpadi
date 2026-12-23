import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, count, eq, inArray, lte, or } from "drizzle-orm";
import { formatDate } from "@/lib/format";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, SetupNotice, StatusPill } from "@/components/ui";
import { VerificationForm } from "./verification-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/dashboard");
  const { orders, projects, verifications, proProfiles, supplierProfiles, products } = schema;

  const [[openOrders], [projectCount], checks, proProfile, supplierProfile, [listingCount]] = await Promise.all([
    db()
      .select({ n: count() })
      .from(orders)
      .where(
        and(
          or(eq(orders.buyerId, user.id), eq(orders.supplierId, user.id)),
          inArray(orders.status, ["awaiting_payment", "in_escrow", "delivered", "disputed"]),
        ),
      ),
    db().select({ n: count() }).from(projects).where(or(eq(projects.ownerId, user.id), eq(projects.proId, user.id))),
    db().select().from(verifications).where(eq(verifications.userId, user.id)),
    user.role === "pro" ? db().query.proProfiles.findFirst({ where: eq(proProfiles.userId, user.id) }) : null,
    user.role === "supplier" ? db().query.supplierProfiles.findFirst({ where: eq(supplierProfiles.userId, user.id) }) : null,
    user.role === "supplier"
      ? db().select({ n: count() }).from(products).where(eq(products.supplierId, user.id))
      : Promise.resolve([{ n: 0 }]),
  ]);

  const soon = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const upkeep = await db()
    .select({ m: schema.maintenanceItems, title: projects.title })
    .from(schema.maintenanceItems)
    .innerJoin(projects, eq(projects.id, schema.maintenanceItems.projectId))
    .where(and(eq(projects.ownerId, user.id), lte(schema.maintenanceItems.nextDueOn, soon)))
    .orderBy(asc(schema.maintenanceItems.nextDueOn))
    .limit(5);

  const needsProfile = (user.role === "pro" && !proProfile) || (user.role === "supplier" && !supplierProfile);

  const tiles = [
    { href: "/orders", label: "Open orders", value: openOrders.n },
    { href: "/projects", label: "Projects", value: projectCount.n },
    ...(user.role === "supplier" ? [{ href: "/dashboard/listings", label: "Products listed", value: listingCount.n }] : []),
  ];

  return (
    <>
      <PageHeader eyebrow={user.role === "client" ? "Client" : user.role === "pro" ? "Professional" : user.role === "supplier" ? "Supplier" : "Admin"} title={`Hello, ${user.name.split(" ")[0]}`} />
      <div className="container-bp space-y-8 py-8">
        {needsProfile && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-leaf-100 bg-leaf-50 p-5">
            <div>
              <p className="font-semibold text-navy-900">Finish your {user.role === "pro" ? "professional" : "business"} profile</p>
              <p className="text-sm text-slate-600">
                {user.role === "pro" ? "Clients can't find you until your profile is set up." : "You need a business profile before you can list products."}
              </p>
            </div>
            <Link href="/dashboard/profile" className="btn-primary">Set up profile</Link>
          </div>
        )}

        {upkeep.length > 0 && (
          <div className="card p-5">
            <h2 className="font-semibold text-navy-900">Upkeep coming up</h2>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {upkeep.map(({ m, title }) => (
                <li key={m.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <Link href={`/projects/${m.projectId}/handover`} className="text-navy-900 hover:underline">{m.title} <span className="text-slate-500">· {title}</span></Link>
                  <span className={m.nextDueOn <= new Date().toISOString().slice(0, 10) ? "font-medium text-red-600" : "text-slate-500"}>{formatDate(m.nextDueOn)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          {tiles.map((t) => (
            <Link key={t.label} href={t.href} className="card p-5 transition hover:border-leaf-500">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{t.label}</p>
              <p className="mt-1 text-3xl font-bold text-navy-900">{t.value}</p>
            </Link>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="font-semibold text-navy-900">Quick actions</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Link href="/marketplace" className="btn-outline">Buy materials</Link>
              <Link href="/projects/new" className="btn-outline">Start a project</Link>
              <Link href="/pros" className="btn-outline">Find a professional</Link>
              <Link href="/prices" className="btn-outline">Check prices</Link>
              <Link href="/orders" className="btn-outline">My orders</Link>
              <Link href="/rentals" className="btn-outline">My rentals</Link>
              <Link href="/requests" className="btn-outline">My service requests</Link>
              <Link href="/jobs?mine=1" className="btn-outline">Jobs I&apos;ve posted</Link>
              <Link href="/dashboard/equipment" className="btn-outline">My equipment</Link>
              <Link href="/leftovers/new" className="btn-outline">Sell leftovers</Link>
              <Link href="/financing" className="btn-outline">Pay later & financing</Link>
              <Link href="/training" className="btn-outline">Training & badges</Link>
              {user.role === "pro" && <Link href="/dashboard/plans" className="btn-outline">Sell house plans</Link>}
              {user.role === "pro" && <Link href="/jobs" className="btn-outline">Find jobs to bid on</Link>}
              {user.role === "admin" && <Link href="/admin" className="btn-navy">Admin</Link>}
              {user.role !== "client" && <Link href="/dashboard/profile" className="btn-outline">Edit my profile</Link>}
              {user.role === "supplier" && <Link href="/dashboard/listings" className="btn-outline">Manage products</Link>}
              {user.role === "pro" && <Link href={`/pros/${user.id}`} className="btn-outline">View my public profile</Link>}
            </div>
          </div>

          {user.role !== "client" && (
            <div className="card p-5">
              <h2 className="font-semibold text-navy-900">Verification</h2>
              <p className="mt-1 text-sm text-slate-600">
                Verified badges show clients exactly what Buildpadi has checked about you, and verified
                accounts appear first.
              </p>
              {checks.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {checks.map((c) => (
                    <li key={c.id} className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">{c.label}</span>
                      <StatusPill status={c.status === "verified" ? "approved" : c.status === "pending" ? "submitted" : "cancelled"} />
                    </li>
                  ))}
                </ul>
              )}
              <VerificationForm role={user.role} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
