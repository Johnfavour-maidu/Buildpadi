import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Build from abroad" };

const FEATURES = [
  ["A verified builder", "Choose from professionals whose ID and credentials we've checked, or collect bids from several and compare them."],
  ["Pay stage by stage", "Pay each stage into safe hold. The money is released only when you approve the work, never upfront for the whole build."],
  ["Photos you can trust", "Site updates are stamped with the date and the GPS location they were taken at, so old or borrowed photos can't be passed off as progress."],
  ["Independent inspections", "Book an inspector who doesn't work for your builder to visit, check the work and send you a report with a video walkthrough."],
  ["Your currency", "See your budget, stages and payments in dollars, pounds, euros or Canadian dollars alongside naira."],
  ["Everything in one place", "Materials, receipts, inspection reports and every conversation stay in your project, not scattered across WhatsApp chats."],
];

export default function AbroadPage() {
  return (
    <>
      <section className="bg-navy-900 text-white">
        <div className="container-bp py-16 md:py-20">
          <p className="text-sm font-semibold tracking-wider text-leaf-500 uppercase">Build from abroad</p>
          <h1 className="mt-3 max-w-2xl text-4xl leading-tight font-bold md:text-5xl">
            Watch your house go up at home, <span className="text-leaf-500">from anywhere.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-navy-100">
            Stop relying on a relative&apos;s word or blurry photos. Pay for real progress, see verified updates
            and send an independent inspector whenever you want.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/projects/new?abroad=1" className="btn-primary px-6 py-3 text-base">Start my project</Link>
            <Link href="/jobs/new" className="btn border border-white/30 px-6 py-3 text-base text-white hover:bg-white/10">Get builder bids</Link>
          </div>
        </div>
      </section>
      <section className="container-bp py-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([t, b]) => (
            <div key={t} className="card p-6">
              <h2 className="font-semibold text-navy-900">{t}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{b}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 rounded-2xl bg-leaf-50 p-8 text-center">
          <h2 className="text-2xl font-bold text-navy-900">Not sure what it will cost?</h2>
          <p className="mt-2 text-slate-600">Get a free rough estimate at this week&apos;s material prices.</p>
          <Link href="/estimator" className="btn-navy mt-5">Estimate my build</Link>
        </div>
      </section>
    </>
  );
}
