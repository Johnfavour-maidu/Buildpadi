import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { isUuid, serviceBySlug, SERVICES } from "@/lib/constants";
import { ServiceForm } from "./service-form";

export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return params.then(({ slug }) => ({ title: serviceBySlug(slug)?.name ?? "Service" }));
}

export default async function ServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ project?: string; product?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const service = serviceBySlug(slug);
  if (!service) notFound();
  const user = await getSession();

  let project: { id: string; title: string; location: string } | null = null;
  let product: { id: string; name: string } | null = null;
  if (hasDatabase() && user) {
    if (sp.project && isUuid(sp.project)) {
      const p = await db().query.projects.findFirst({ where: eq(schema.projects.id, sp.project) });
      if (p && p.ownerId === user.id) project = { id: p.id, title: p.title, location: p.location };
    }
    if (sp.product && isUuid(sp.product)) {
      const p = await db().query.products.findFirst({ where: eq(schema.products.id, sp.product) });
      if (p) product = { id: p.id, name: p.name };
    }
  }

  return (
    <div className="container-bp grid gap-10 py-10 lg:grid-cols-[1fr_460px]">
      <div>
        <Link href="/services" className="text-sm text-slate-500 hover:text-navy-900">← All services</Link>
        <p className="eyebrow mt-4">Service</p>
        <h1 className="mt-1 text-3xl font-bold text-navy-900">{service.name}</h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-600">{service.intro}</p>
        <ul className="mt-8 space-y-3 text-sm text-slate-700">
          <li>✓ You see the price before you pay anything.</li>
          <li>✓ Your payment is held safely until the work is done.</li>
          <li>✓ You get the result in writing, kept in your Buildpadi account.</li>
        </ul>
        <div className="mt-10">
          <p className="text-sm font-semibold text-navy-900">Other services</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {Object.values(SERVICES)
              .filter((s) => s.slug !== slug)
              .map((s) => (
                <Link key={s.slug} href={`/services/${s.slug}`} className="rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200">
                  {s.name}
                </Link>
              ))}
          </div>
        </div>
      </div>
      <div className="card p-6">
        {user ? (
          <ServiceForm type={service.type} detailsPrompt={service.detailsPrompt} project={project} product={product} />
        ) : (
          <>
            <p className="font-semibold text-navy-900">Request {service.name.toLowerCase()}</p>
            <p className="mt-1 text-sm text-slate-600">Log in so we can send you the quote and keep the report in your account.</p>
            <Link href={`/login?next=/services/${slug}`} className="btn-primary mt-4 w-full">Log in to request</Link>
          </>
        )}
      </div>
    </div>
  );
}
