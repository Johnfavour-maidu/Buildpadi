import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasDatabase } from "@/lib/db";
import { getPro } from "@/lib/queries";
import { tradeName } from "@/lib/constants";
import { formatDate, formatNaira, whatsappLink } from "@/lib/format";
import { resizePhoto } from "@/lib/photos";
import { Avatar, RatingLine, SetupNotice, Stars, VerifiedBadges } from "@/components/ui";
import { SampleNotice, SampleTag } from "@/components/store";

export const dynamic = "force-dynamic";

const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!hasDatabase() || !isUuid(id)) return { title: "Professional" };
  const pro = await getPro(id);
  return { title: pro ? `${pro.name} · ${tradeName(pro.trade)}` : "Professional" };
}

export default async function ProPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const pro = await getPro(id);
  if (!pro) notFound();

  const contactNumber = pro.whatsapp ?? pro.phone;
  const waText = `Hello ${pro.name.split(" ")[0]}, I found you on Buildpadi and I'd like to discuss a project.`;

  return (
    <>
    {pro.isSample && (
      <SampleNotice>this is a sample profile shown while Buildpadi is in preview. The person, reviews and qualifications are examples, and work photos are illustrations from Unsplash.</SampleNotice>
    )}
    <div className="container-bp py-10">
      <Link href="/pros" className="chip !py-1.5">← All professionals</Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="flex items-start gap-4">
            <Avatar name={pro.name} url={pro.avatarUrl} size={80} />
            <div>
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-navy-900">
                {pro.name}
                {pro.isSample && <SampleTag />}
              </h1>
              <p className="text-slate-600">
                {tradeName(pro.trade)} · {pro.city} · {pro.yearsExperience} years experience
              </p>
              <div className="mt-2"><RatingLine rating={pro.rating} /></div>
            </div>
          </div>

          <p className="mt-6 text-lg text-navy-900">{pro.headline}</p>
          {pro.bio && <p className="mt-3 leading-relaxed whitespace-pre-line text-slate-600">{pro.bio}</p>}

          {pro.services.length > 0 && (
            <section className="mt-8">
              <h2 className="font-semibold text-navy-900">Services</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {pro.services.map((s) => (
                  <span key={s} className="rounded-full border border-leaf-100 bg-leaf-50 px-3 py-1 text-sm font-medium text-leaf-700">
                    {s}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="mt-8">
            <h2 className="font-semibold text-navy-900">Qualifications</h2>
            {pro.qualifications.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No qualifications added yet.</p>
            ) : (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {pro.qualifications.map((q, i) => (
                  <li key={i} className="card flex gap-3 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-50 text-lg">🎓</span>
                    <div className="min-w-0">
                      <p className="font-medium text-navy-900">{q.title}</p>
                      <p className="text-sm text-slate-500">
                        {q.issuer}
                        {q.year ? ` · ${q.year}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-8">
            <h2 className="font-semibold text-navy-900">What Buildpadi has checked</h2>
            <div className="mt-3"><VerifiedBadges badges={pro.badges} /></div>
          </section>

          <section className="mt-10">
            <h2 className="font-semibold text-navy-900">Past work</h2>
            {pro.portfolio.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No portfolio items yet.</p>
            ) : (
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {pro.portfolio.map((item) => (
                  <div key={item.id} className="card group overflow-hidden">
                    {item.imageUrl ? (
                      <div className="relative aspect-[4/3] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resizePhoto(item.imageUrl, 720, 540)}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        {pro.isSample && (
                          <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            Illustration
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex aspect-[4/3] items-center justify-center bg-navy-50 text-sm text-navy-600">
                        {item.title}
                      </div>
                    )}
                    <div className="p-4">
                      <p className="font-medium text-navy-900">{item.title}</p>
                      {item.description && <p className="mt-1 text-sm text-slate-600">{item.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="mt-10">
            <h2 className="font-semibold text-navy-900">Reviews from clients</h2>
            <p className="text-xs text-slate-500">Only clients who hired through Buildpadi can review.</p>
            {pro.reviews.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No reviews yet.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {pro.reviews.map((r) => (
                  <li key={r.id} className="card p-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-medium text-navy-900">
                        {r.reviewerName}
                        {pro.isSample && <SampleTag />}
                      </span>
                      <span className="text-xs text-slate-500">{formatDate(r.createdAt)}</span>
                    </div>
                    <Stars rating={r.rating} />
                    {r.comment && <p className="mt-2 text-sm text-slate-600">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            {pro.dayRateNaira && (
              <p className="text-sm text-slate-600">
                From <span className="text-xl font-bold text-navy-900">{formatNaira(pro.dayRateNaira)}</span> / day
              </p>
            )}
            <div className="mt-4 grid gap-2">
              {contactNumber && (
                <>
                  <a href={whatsappLink(contactNumber, waText)} target="_blank" rel="noopener noreferrer" className="btn-primary">
                    Chat on WhatsApp
                  </a>
                  <a href={`tel:${contactNumber.replace(/\s/g, "")}`} className="btn-outline">
                    Call {contactNumber}
                  </a>
                </>
              )}
              <Link href={`/projects/new?pro=${pro.id}`} className="btn-navy">
                Start a tracked project
              </Link>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Hire through a tracked project to pay safely stage by stage and to leave a review when
              the work is done.
            </p>
          </div>
        </aside>
      </div>
    </div>
    </>
  );
}
