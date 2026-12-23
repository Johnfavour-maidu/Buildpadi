import type { Metadata } from "next";
import Link from "next/link";
import { SERVICES } from "@/lib/constants";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Services" };

export default function ServicesPage() {
  return (
    <>
      <PageHeader eyebrow="Services" title="Help at every stage of your build">
        Tell us what you need. We send you a price, you pay safely, and the payment is released only when
        the job is done and the report is in your hands.
      </PageHeader>
      <div className="container-bp py-10">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(SERVICES).map((s) => (
            <Link key={s.slug} href={`/services/${s.slug}`} className="card flex flex-col p-6 transition hover:border-leaf-500">
              <h2 className="font-semibold text-navy-900">{s.name}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{s.short}</p>
              <span className="mt-4 text-sm font-semibold text-leaf-600">Request this →</span>
            </Link>
          ))}
          <Link href="/estimator" className="card flex flex-col p-6 transition hover:border-leaf-500">
            <h2 className="font-semibold text-navy-900">Cost estimator</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">Get a free rough estimate of the materials and cost for your building.</p>
            <span className="mt-4 text-sm font-semibold text-leaf-600">Estimate my build →</span>
          </Link>
        </div>
        <ol className="mt-12 grid gap-6 md:grid-cols-4">
          {[
            ["Request", "Fill in a short form. It takes two minutes."],
            ["Get a price", "Our team or a vetted partner sends you a quote, usually within a day."],
            ["Pay safely", "Your payment is held by Buildpadi, not the partner."],
            ["Get the result", "When the work is done and you have the report, the partner is paid."],
          ].map(([t, b], i) => (
            <li key={t}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-leaf-500 text-sm font-bold text-white">{i + 1}</span>
              <p className="mt-3 font-semibold text-navy-900">{t}</p>
              <p className="mt-1 text-sm text-slate-600">{b}</p>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
