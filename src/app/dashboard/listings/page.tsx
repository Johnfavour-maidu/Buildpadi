import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { categoryName } from "@/lib/constants";
import { PageHeader, SetupNotice } from "@/components/ui";
import { updateProductStock } from "@/app/actions/profile";
import { AddProductForm } from "./add-product-form";
import { GroupBuyForm } from "./group-buy-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My products" };

export default async function ListingsPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/dashboard/listings");
  if (user.role !== "supplier") redirect("/dashboard");
  const [profile, items] = await Promise.all([
    db().query.supplierProfiles.findFirst({ where: eq(schema.supplierProfiles.userId, user.id) }),
    db().select().from(schema.products).where(eq(schema.products.supplierId, user.id)).orderBy(desc(schema.products.createdAt)),
  ]);

  return (
    <>
      <PageHeader title="My products">Keep prices and stock up to date so buyers can order with confidence.</PageHeader>
      <div className="container-bp grid gap-8 py-8 lg:grid-cols-[1fr_360px]">
        <div>
          {items.length === 0 ? (
            <p className="card p-6 text-sm text-slate-500">You haven&apos;t listed any products yet.</p>
          ) : (
            <div className="card divide-y divide-slate-100">
              {items.map((p) => (
                <form key={p.id} action={updateProductStock} className="grid items-center gap-3 p-4 sm:grid-cols-[1fr_120px_100px_auto_auto]">
                  <input type="hidden" name="id" value={p.id} />
                  <div className="min-w-0">
                    <Link href={`/marketplace/${p.id}`} className="block truncate font-medium text-navy-900 hover:underline">{p.name}</Link>
                    <p className="text-xs text-slate-500">{categoryName(p.category)} · per {p.unit}</p>
                  </div>
                  <label className="text-xs text-slate-500">
                    Price ₦
                    <input name="priceNaira" type="number" min={1} defaultValue={p.priceNaira} className="input mt-1 py-1.5" />
                  </label>
                  <label className="text-xs text-slate-500">
                    Stock
                    <input name="stock" type="number" min={0} defaultValue={p.stock} className="input mt-1 py-1.5" />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input type="checkbox" name="active" defaultChecked={p.active} className="accent-leaf-500" /> Visible
                  </label>
                  <button className="btn-outline py-1.5">Save</button>
                </form>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-6">
        <div className="card p-5">
          <h2 className="font-semibold text-navy-900">List a product</h2>
          {profile ? (
            <AddProductForm />
          ) : (
            <div className="mt-3 text-sm text-slate-600">
              Set up your business profile first.
              <Link href="/dashboard/profile" className="btn-primary mt-3 w-full">Set up profile</Link>
            </div>
          )}
        </div>
        {items.filter((p) => p.active).length > 0 && (
          <div className="card p-5">
            <h2 className="font-semibold text-navy-900">Start a group deal</h2>
            <p className="text-sm text-slate-500">Offer a lower price if enough buyers order together. Nobody pays unless the target is reached.</p>
            <GroupBuyForm products={items.filter((p) => p.active).map((p) => ({ id: p.id, name: p.name, priceNaira: p.priceNaira }))} />
          </div>
        )}
        </div>
      </div>
    </>
  );
}
