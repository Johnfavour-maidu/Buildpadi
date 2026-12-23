import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, gte } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "House plan library" };

export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ beds?: string; floors?: string }>;
}) {
  const sp = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const { housePlans, users } = schema;
  const conds = [eq(housePlans.active, true)];
  const beds = Number(sp.beds);
  if (beds) conds.push(beds >= 5 ? gte(housePlans.bedrooms, 5) : eq(housePlans.bedrooms, beds));
  if (sp.floors === "1" || sp.floors === "2") conds.push(eq(housePlans.floors, Number(sp.floors)));
  const plans = await db()
    .select({ p: housePlans, architect: users.name })
    .from(housePlans)
    .innerJoin(users, eq(users.id, housePlans.architectId))
    .where(and(...conds))
    .orderBy(asc(housePlans.priceNaira))
    .limit(90);

  const chip = (label: string, patch: Record<string, string | undefined>, active: boolean) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) p.set(k, v);
    return (
      <Link key={label} href={`/plans${p.toString() ? `?${p}` : ""}`} className={`rounded-full px-3 py-1.5 text-sm ${active ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
        {label}
      </Link>
    );
  };

  return (
    <>
      <PageHeader eyebrow="House plan library" title="Ready-made house plans by verified architects">
        Browse designs like a shop, see what each one will roughly cost to build, and buy the full
        drawings for far less than a custom design.
      </PageHeader>
      <div className="container-bp py-8">
        <div className="flex flex-wrap items-center gap-2">
          {chip("Any size", { beds: undefined }, !sp.beds)}
          {[2, 3, 4].map((b) => chip(`${b} bedrooms`, { beds: String(b) }, sp.beds === String(b)))}
          {chip("5+ bedrooms", { beds: "5" }, sp.beds === "5")}
          <span className="mx-2 h-5 w-px bg-slate-200" />
          {chip("All", { floors: undefined }, !sp.floors)}
          {chip("Bungalows", { floors: "1" }, sp.floors === "1")}
          {chip("Duplexes", { floors: "2" }, sp.floors === "2")}
        </div>

        {plans.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No plans match yet" body="Are you an architect? Sell your designs to people ready to build." action={{ href: "/dashboard/plans", label: "Sell a plan" }} />
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {plans.map(({ p, architect }) => (
              <Link key={p.id} href={`/plans/${p.id}`} className="card flex flex-col overflow-hidden transition hover:border-leaf-500">
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <div className="flex aspect-[4/3] flex-col items-center justify-center gap-1 bg-navy-50 text-navy-600">
                    <span className="text-3xl font-bold">{p.bedrooms}</span>
                    <span className="text-xs font-medium tracking-wider uppercase">bedroom {p.floors > 1 ? "duplex" : "bungalow"}</span>
                  </div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <p className="font-semibold text-navy-900">{p.title}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {p.bedrooms} bed · {p.bathrooms} bath · {p.floorAreaM2} m² · {p.floors > 1 ? `${p.floors} floors` : "1 floor"}
                  </p>
                  <div className="mt-auto flex items-end justify-between pt-4">
                    <span className="text-xs text-slate-500">by {architect}</span>
                    <span className="text-lg font-bold text-navy-900">{formatNaira(p.priceNaira)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
