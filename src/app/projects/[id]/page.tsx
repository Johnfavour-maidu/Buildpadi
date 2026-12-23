import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SERVICES, tradeName } from "@/lib/constants";
import { formatForeign, getFxRates } from "@/lib/fx";
import { formatDate, formatDateTime, formatNaira, whatsappLink } from "@/lib/format";
import { SetupNotice, StatusPill } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ReviewForm } from "@/components/review-form";
import { TestModeBanner } from "@/components/test-mode-banner";
import {
  approveMilestone,
  fundMilestone,
  rejectMilestone,
  reviewProject,
  setMilestoneProgress,
} from "@/app/actions/projects";
import { UpdateForm } from "./update-form";
import { ProjectTabs } from "@/components/project-tabs";
import { AddStageForm } from "./add-stage-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(`/projects/${id}`);
  const { projects, milestones, projectUpdates, users, proProfiles, reviews } = schema;

  const project = await db().query.projects.findFirst({ where: eq(projects.id, id) });
  if (!project || (project.ownerId !== user.id && project.proId !== user.id)) notFound();
  const isOwner = project.ownerId === user.id;
  const canReport = project.proId === user.id || (isOwner && !project.proId);

  const [stages, updates, pro, owner, myReview, services, fx] = await Promise.all([
    db().select().from(milestones).where(eq(milestones.projectId, id)).orderBy(asc(milestones.position)),
    db()
      .select({ update: projectUpdates, authorName: users.name })
      .from(projectUpdates)
      .innerJoin(users, eq(users.id, projectUpdates.authorId))
      .where(eq(projectUpdates.projectId, id))
      .orderBy(desc(projectUpdates.createdAt))
      .limit(50),
    project.proId
      ? db()
          .select({ id: users.id, name: users.name, phone: users.phone, trade: proProfiles.trade, whatsapp: proProfiles.whatsapp })
          .from(users)
          .innerJoin(proProfiles, eq(proProfiles.userId, users.id))
          .where(eq(users.id, project.proId))
          .then((r) => r[0] ?? null)
      : Promise.resolve(null),
    db().query.users.findFirst({ where: eq(users.id, project.ownerId) }),
    db().query.reviews.findFirst({ where: and(eq(reviews.projectId, id), eq(reviews.reviewerId, user.id)) }),
    isOwner
      ? db().select().from(schema.serviceRequests).where(eq(schema.serviceRequests.projectId, id)).orderBy(desc(schema.serviceRequests.createdAt))
      : Promise.resolve([]),
    project.fromAbroad ? getFxRates() : Promise.resolve(null),
  ]);
  const currency = project.fromAbroad ? (project.homeCurrency ?? "USD") : null;
  const rate = currency && fx ? fx[currency].rate : null;
  const foreign = (n: number) => (currency && rate ? formatForeign(n, currency, rate) : null);

  const planned = stages.reduce((t, s) => t + s.amountNaira, 0);
  const paidOut = stages.filter((s) => s.status === "approved").reduce((t, s) => t + s.amountNaira, 0);
  const held = stages
    .filter((s) => ["funded", "in_progress", "submitted"].includes(s.status))
    .reduce((t, s) => t + s.amountNaira, 0);
  const done = stages.filter((s) => s.status === "approved").length;
  const pct = stages.length ? Math.round((done / stages.length) * 100) : 0;
  const contact = isOwner ? pro && { name: pro.name, phone: pro.whatsapp ?? pro.phone } : owner && { name: owner.name, phone: owner.phone };

  return (
    <div className="container-bp py-10">
      <Link href="/projects" className="text-sm text-slate-500 hover:text-navy-900">← My projects</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{project.title}</h1>
          <p className="text-slate-500">{project.location}</p>
        </div>
        <StatusPill status={project.status} />
      </div>

      <ProjectTabs projectId={project.id} active="" />

      {project.status === "completed" && isOwner && (
        <Link href={`/projects/${project.id}/handover`} className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-leaf-100 bg-leaf-50 p-4 text-sm">
          <span><strong className="text-navy-900">Your building is complete.</strong> <span className="text-slate-600">Save the drawings, warranties and contacts, and set up upkeep reminders.</span></span>
          <span className="font-semibold text-leaf-700">Handover →</span>
        </Link>
      )}

      {project.fromAbroad && rate && (
        <p className="mt-3 inline-flex rounded-full bg-navy-50 px-3 py-1 text-xs font-medium text-navy-700">
          Building from abroad · amounts also shown in {currency} at an indicative ₦{rate.toLocaleString()} per {currency}
        </p>
      )}

      {/* Summary */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Progress", `${pct}%`, `${done} of ${stages.length} stages approved`],
          ["Budget", formatNaira(project.budgetNaira), foreign(project.budgetNaira) ? `≈ ${foreign(project.budgetNaira)}` : planned !== project.budgetNaira ? `${formatNaira(planned)} planned in stages` : "All planned in stages"],
          ["Held safely", formatNaira(held), foreign(held) ? `≈ ${foreign(held)} · waiting for approval` : "Paid in, waiting for approval"],
          ["Paid out", formatNaira(paidOut), foreign(paidOut) ? `≈ ${foreign(paidOut)} · approved stages` : "Released for approved stages"],
        ].map(([label, value, sub]) => (
          <div key={label} className="card p-4">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{label}</p>
            <p className="mt-1 text-xl font-bold text-navy-900">{value}</p>
            <p className="text-xs text-slate-500">{sub}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-leaf-500" style={{ width: `${pct}%` }} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-8">
          {/* Stages */}
          <section>
            <h2 className="text-lg font-semibold text-navy-900">Stages</h2>
            <p className="text-sm text-slate-500">
              Pay each stage into safe hold before work starts. Release it when you&apos;re happy with the work.
            </p>
            {stages.length === 0 ? (
              <p className="card mt-3 p-5 text-sm text-slate-500">No stages yet. Add your first stage below.</p>
            ) : (
              <ol className="mt-4 space-y-3">
                {stages.map((s, i) => (
                  <li key={s.id} className="card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                            s.status === "approved" ? "bg-leaf-500 text-white" : "bg-navy-50 text-navy-700"
                          }`}
                        >
                          {s.status === "approved" ? "✓" : i + 1}
                        </span>
                        <div>
                          <p className="font-medium text-navy-900">{s.title}</p>
                          <p className="text-xs text-slate-500">
                            {formatNaira(s.amountNaira)}
                            {foreign(s.amountNaira) ? ` (≈ ${foreign(s.amountNaira)})` : ""}
                            {s.dueDate ? ` · due ${formatDate(s.dueDate)}` : ""}
                          </p>
                        </div>
                      </div>
                      <StatusPill status={s.status} />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
                      {isOwner && s.status === "not_started" && (
                        <form action={fundMilestone}>
                          <input type="hidden" name="milestoneId" value={s.id} />
                          <SubmitButton className="btn-primary py-2">Pay {formatNaira(s.amountNaira)} into safe hold</SubmitButton>
                        </form>
                      )}
                      {canReport && s.status === "funded" && (
                        <form action={setMilestoneProgress}>
                          <input type="hidden" name="milestoneId" value={s.id} />
                          <input type="hidden" name="next" value="in_progress" />
                          <SubmitButton className="btn-outline py-2">Start this stage</SubmitButton>
                        </form>
                      )}
                      {canReport && ["funded", "in_progress"].includes(s.status) && (
                        <form action={setMilestoneProgress}>
                          <input type="hidden" name="milestoneId" value={s.id} />
                          <input type="hidden" name="next" value="submitted" />
                          <SubmitButton className="btn-navy py-2">Mark stage as done</SubmitButton>
                        </form>
                      )}
                      {isOwner && s.status === "submitted" && (
                        <>
                          <form action={approveMilestone}>
                            <input type="hidden" name="milestoneId" value={s.id} />
                            <SubmitButton className="btn-primary py-2">Approve &amp; release payment</SubmitButton>
                          </form>
                          <form action={rejectMilestone}>
                            <input type="hidden" name="milestoneId" value={s.id} />
                            <SubmitButton className="btn-outline py-2">Not finished yet</SubmitButton>
                          </form>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {isOwner && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-semibold text-leaf-600">+ Add a stage</summary>
                <AddStageForm projectId={project.id} />
              </details>
            )}
          </section>

          {/* Updates */}
          <section>
            <h2 className="text-lg font-semibold text-navy-900">Site updates</h2>
            <p className="text-sm text-slate-500">Each update is stamped with the time it was posted and, when allowed, the location.</p>
            {updates.length === 0 ? (
              <p className="card mt-3 p-5 text-sm text-slate-500">No updates yet.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {updates.map(({ update: u, authorName }) => {
                  const stage = stages.find((s) => s.id === u.milestoneId);
                  return (
                    <li key={u.id} className="card overflow-hidden">
                      {u.photoUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={u.photoUrl} alt="Site photo" className="max-h-[420px] w-full object-cover" />
                      )}
                      <div className="p-4">
                        <p className="text-sm whitespace-pre-line text-slate-700">{u.note}</p>
                        <p className="mt-2 flex flex-wrap gap-x-2 text-xs text-slate-500">
                          <span className="font-medium text-navy-900">{authorName}</span>
                          <span>· {formatDateTime(u.createdAt)}</span>
                          {stage && <span>· {stage.title}</span>}
                          {u.latitude && u.longitude && (
                            <a
                              href={`https://www.google.com/maps?q=${u.latitude},${u.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-leaf-600 hover:underline"
                            >
                              · 📍 View location
                            </a>
                          )}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <TestModeBanner />
          <div className="card p-5">
            <p className="text-sm font-semibold text-navy-900">Post a site update</p>
            <UpdateForm projectId={project.id} stages={stages.map((s) => ({ id: s.id, title: s.title }))} />
          </div>
          <div className="card p-5 text-sm">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              {isOwner ? "Your professional" : "Client"}
            </p>
            {isOwner && !pro ? (
              <div className="mt-2">
                <p className="text-slate-600">No professional assigned yet.</p>
                <Link href="/pros" className="btn-outline mt-3 w-full">Find a professional</Link>
              </div>
            ) : (
              contact && (
                <div className="mt-2">
                  <p className="font-semibold text-navy-900">{contact.name}</p>
                  {isOwner && pro && <p className="text-slate-500">{tradeName(pro.trade)}</p>}
                  {contact.phone && (
                    <a href={whatsappLink(contact.phone, `Hello, about our project "${project.title}" on Buildpadi`)} target="_blank" rel="noopener noreferrer" className="btn-outline mt-3 w-full">
                      WhatsApp
                    </a>
                  )}
                </div>
              )
            )}
          </div>
          {isOwner && (
            <div className="card p-5 text-sm">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                {project.fromAbroad ? "Eyes on your site" : "Helpful services"}
              </p>
              {services.length > 0 && (
                <ul className="mt-2 space-y-2">
                  {services.map((r) => (
                    <li key={r.id}>
                      <Link href={`/requests/${r.id}`} className="flex items-center justify-between gap-2 hover:underline">
                        <span className="text-navy-900">{SERVICES[r.type].name}</span>
                        <StatusPill status={r.status} label={r.status === "submitted" ? "Received" : undefined} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 grid gap-2">
                <Link href={`/services/site-inspection?project=${project.id}`} className={project.fromAbroad ? "btn-primary" : "btn-outline"}>
                  Book an independent inspection
                </Link>
                <Link href={`/services/quality-testing?project=${project.id}`} className="btn-outline">Test materials on site</Link>
                <Link href={`/financing/apply?project=${project.id}`} className="btn-outline">Finance this project</Link>
                {project.status === "completed" ? (
                  <>
                    <Link href={`/services/cleanup?project=${project.id}`} className="btn-outline">Book cleanup</Link>
                    <Link href={`/leftovers/new?project=${project.id}`} className="btn-outline">Sell leftover materials</Link>
                  </>
                ) : (
                  <Link href={`/services/trucks?project=${project.id}`} className="btn-outline">Book a truck</Link>
                )}
              </div>
            </div>
          )}
          {isOwner && pro && done > 0 && !myReview && (
            <div className="card p-5">
              <ReviewForm action={reviewProject} hidden={{ projectId: project.id }} subjectName={pro.name} />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
