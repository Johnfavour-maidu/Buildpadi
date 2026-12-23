import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CITIES, MATERIAL_CATEGORIES, isUuid } from "@/lib/constants";
import { SetupNotice } from "@/components/ui";
import { PhotoForm, PhotoInput } from "@/components/photo-form";
import { listLeftover } from "@/app/actions/leftovers";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sell leftover materials" };

export default async function NewLeftoverPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const { project: projectParam } = await searchParams;
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/leftovers/new");
  let project: { id: string; title: string } | null = null;
  if (projectParam && isUuid(projectParam)) {
    const p = await db().query.projects.findFirst({ where: eq(schema.projects.id, projectParam) });
    if (p && p.ownerId === user.id) project = { id: p.id, title: p.title };
  }
  const me = await db().query.users.findFirst({ where: eq(schema.users.id, user.id) });

  return (
    <div className="container-bp max-w-2xl py-10">
      <h1 className="text-2xl font-bold text-navy-900">Sell leftover materials</h1>
      <p className="mt-1 text-slate-600">
        List what&apos;s left after your build. Buyers pay safely through Buildpadi, and the money comes to you
        once they&apos;ve collected it.
      </p>
      <div className="card mt-6 p-6">
        <PhotoForm action={listLeftover} submitLabel="List my leftovers" className="space-y-4">
          {project && (
            <div className="rounded-lg bg-leaf-50 px-3 py-2 text-sm text-leaf-700">
              From your project <strong>{project.title}</strong>
              <input type="hidden" name="projectId" value={project.id} />
            </div>
          )}
          <div>
            <label className="label" htmlFor="title">What are you selling?</label>
            <input id="title" name="title" required className="input" placeholder="e.g. 9-inch sandcrete blocks" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label className="label" htmlFor="category">Type</label>
              <select id="category" name="category" required className="input" defaultValue="">
                <option value="" disabled>Choose…</option>
                {MATERIAL_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="quantity">Quantity</label>
              <input id="quantity" name="quantity" type="number" min={1} required className="input" />
            </div>
            <div>
              <label className="label" htmlFor="unit">Unit</label>
              <input id="unit" name="unit" required className="input" placeholder="pieces, bags, m²" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="priceNaira">Price for the whole lot (₦)</label>
            <input id="priceNaira" name="priceNaira" type="number" min={100} required className="input" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="city">City</label>
              <select id="city" name="city" required className="input" defaultValue={me?.city ?? ""}>
                <option value="" disabled>Choose…</option>
                {CITIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="pickupArea">Pick-up area</label>
              <input id="pickupArea" name="pickupArea" required className="input" placeholder="e.g. Lekki Phase 1" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="batchInfo">Manufacture date or batch number</label>
            <input id="batchInfo" name="batchInfo" className="input" placeholder="Required for cement. Helpful for tiles (so buyers can match the shade)." />
          </div>
          <div>
            <label className="label" htmlFor="condition">Condition</label>
            <textarea id="condition" name="condition" rows={2} className="input" placeholder="e.g. Stored under tarpaulin, 10 pieces slightly chipped" />
          </div>
          <PhotoInput label="Photo" />
        </PhotoForm>
      </div>
    </div>
  );
}
