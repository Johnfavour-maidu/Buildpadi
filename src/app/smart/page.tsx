import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { tradeName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { EmptyState, SetupNotice } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Smart building materials" };

const WHY = [
  ["Lower running costs", "Solar, insulation and heat-reflecting roofs cut what you spend on fuel and electricity every month."],
  ["Faster, cheaper building", "Interlocking and lightweight blocks need less mortar and labour, and go up faster."],
  ["Safer homes", "Smart locks, leak sensors and smart meters warn you before small problems become big ones."],
];

export default async function SmartPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const { products, supplierProfiles } = schema;
  const items = await db()
    .select({ p: products, supplier: supplierProfiles.businessName, city: supplierProfiles.city })
    .from(products)
    .innerJoin(supplierProfiles, eq(supplierProfiles.userId, products.supplierId))
    .where(and(eq(products.isSmart, true), eq(products.active, true)))
    .orderBy(asc(products.priceNaira));

  return (
    <>
      <section className="bg-navy-900 text-white">
        <div className="container-bp py-14">
          <p className="text-sm font-semibold tracking-wider text-leaf-500 uppercase">Smart materials store</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-bold md:text-4xl">Build once, spend less for years</h1>
          <p className="mt-4 max-w-2xl text-navy-100">
            Modern materials that save energy, labour or worry, explained in plain words, with the
            professionals who know how to install them.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {WHY.map(([t, b]) => (
              <div key={t} className="rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
                <p className="font-semibold">{t}</p>
                <p className="mt-1 text-sm text-navy-100">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="container-bp py-10">
        {items.length === 0 ? (
          <EmptyState title="No smart materials listed yet" body="Suppliers can mark a product as smart when they list it." />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {items.map(({ p, supplier, city }) => (
              <div key={p.id} className="card flex flex-col overflow-hidden sm:flex-row">
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt="" className="aspect-[4/3] w-full object-cover sm:aspect-auto sm:w-44" />
                ) : (
                  <div className="flex aspect-[4/3] w-full items-center justify-center bg-leaf-50 px-4 text-center text-sm font-semibold text-leaf-700 sm:aspect-auto sm:w-44">
                    Smart material
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <Link href={`/marketplace/${p.id}`} className="font-semibold text-navy-900 hover:underline">{p.name}</Link>
                  <p className="text-xs text-slate-500">{supplier} · {city}</p>
                  {p.smartBenefit && <p className="mt-3 text-sm leading-relaxed text-slate-700">{p.smartBenefit}</p>}
                  {p.smartSavings && (
                    <p className="mt-2 text-sm font-medium text-leaf-700">💡 {p.smartSavings}</p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                    <span className="text-lg font-bold text-navy-900">
                      {formatNaira(p.priceNaira)} <span className="text-sm font-normal text-slate-500">/ {p.unit}</span>
                    </span>
                    <span className="flex gap-2">
                      {p.installTrade && (
                        <Link href={`/pros?trade=${p.installTrade}`} className="btn-outline py-1.5">Find a {tradeName(p.installTrade).toLowerCase()}</Link>
                      )}
                      <Link href={`/marketplace/${p.id}`} className="btn-primary py-1.5">View</Link>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
