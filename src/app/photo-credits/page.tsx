import type { Metadata } from "next";
import { PHOTO_CREDITS } from "@/lib/photos";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Photo credits" };

export default function PhotoCreditsPage() {
  return (
    <>
      <PageHeader eyebrow="Thank you" title="Photo credits">
        The sample photos on Buildpadi come from Unsplash and are used under the Unsplash License. Thank you to
        these photographers. Suppliers, owners and professionals replace them with their own photos as they join.
      </PageHeader>
      <div className="container-bp grid grid-cols-2 gap-4 py-10 sm:grid-cols-4 lg:grid-cols-6">
        {PHOTO_CREDITS.map((c) => (
          <a key={c.key} href={c.page} target="_blank" rel="noopener noreferrer" className="card group overflow-hidden">
            <div className="aspect-[3/2] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.thumb} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            </div>
            <p className="truncate px-3 py-2 text-xs text-slate-600">Photo by {c.by}</p>
          </a>
        ))}
      </div>
    </>
  );
}
