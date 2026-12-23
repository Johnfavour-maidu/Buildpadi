import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "How safe payments work" };

const STEPS = [
  ["You pay Buildpadi", "When you order materials or start a stage of work, you pay into a protected account held by Buildpadi — not to the seller or builder directly."],
  ["The money is held safely", "The seller or builder can see that the money is there, so they can deliver with confidence. Nobody can touch it yet."],
  ["You confirm", "When the materials arrive or the stage is finished, you check it and confirm in the app."],
  ["They get paid", "Only then do we release the money. If something is wrong, raise a dispute and the money stays held while we sort it out."],
];

export default function HowEscrowWorks() {
  return (
    <>
      <PageHeader eyebrow="Safe payments" title="Your money moves only when the work is done">
        Buildpadi holds your payment in the middle, so neither side can cheat the other.
      </PageHeader>
      <div className="container-bp max-w-3xl py-12">
        <ol className="space-y-6">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-leaf-500 font-bold text-white">{i + 1}</span>
              <div>
                <h2 className="font-semibold text-navy-900">{title}</h2>
                <p className="mt-1 text-slate-600">{body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/marketplace" className="btn-primary">Buy materials</Link>
          <Link href="/projects/new" className="btn-outline">Start a tracked project</Link>
        </div>
      </div>
    </>
  );
}
