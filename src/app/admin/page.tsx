import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { desc, eq, inArray } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import { PageHeader, SetupNotice, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin" };

async function decideVerification(formData: FormData) {
  "use server";
  const user = await requireUser();
  if (user.role !== "admin") return;
  const id = String(formData.get("id"));
  const decision = formData.get("decision") === "verify" ? "verified" : "rejected";
  await db()
    .update(schema.verifications)
    .set({ status: decision, verifiedAt: decision === "verified" ? new Date() : null })
    .where(eq(schema.verifications.id, id));
  revalidatePath("/admin");
}

export default async function AdminPage() {
  if (!hasDatabase()) return <SetupNotice />;
  const user = await requireUser("/admin");
  if (user.role !== "admin") notFound();
  const { verifications, users, orders } = schema;

  const [pending, disputes] = await Promise.all([
    db()
      .select({ v: verifications, name: users.name, email: users.email, phone: users.phone, role: users.role })
      .from(verifications)
      .innerJoin(users, eq(users.id, verifications.userId))
      .where(eq(verifications.status, "pending"))
      .orderBy(desc(verifications.id)),
    db().select().from(orders).where(inArray(orders.status, ["disputed"])).orderBy(desc(orders.updatedAt)),
  ]);

  return (
    <>
      <PageHeader eyebrow="Admin" title="Buildpadi admin" />
      <div className="container-bp space-y-10 py-8">
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Verification requests ({pending.length})</h2>
          {pending.length === 0 ? (
            <p className="card mt-3 p-5 text-sm text-slate-500">No pending requests.</p>
          ) : (
            <div className="card mt-3 divide-y divide-slate-100">
              {pending.map(({ v, name, email, phone, role }) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium text-navy-900">{v.label}</p>
                    <p className="text-xs text-slate-500">{name} · {role} · {email} · {phone}</p>
                  </div>
                  <div className="flex gap-2">
                    <form action={decideVerification}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="decision" value="verify" />
                      <button className="btn-primary py-1.5">Mark verified</button>
                    </form>
                    <form action={decideVerification}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="decision" value="reject" />
                      <button className="btn-outline py-1.5">Reject</button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">Open disputes ({disputes.length})</h2>
          {disputes.length === 0 ? (
            <p className="card mt-3 p-5 text-sm text-slate-500">No disputes.</p>
          ) : (
            <div className="card mt-3 divide-y divide-slate-100">
              {disputes.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                  <div>
                    <p className="font-medium text-navy-900">Order #{o.id.slice(0, 8)} · {formatNaira(o.totalNaira)}</p>
                    <p className="text-slate-600">{o.disputeReason}</p>
                  </div>
                  <StatusPill status={o.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
