"use client";

import { useActionState, useState } from "react";
import { applyForFinance } from "@/app/actions/finance";
import { INCOME_BANDS } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function ApplyForm({
  initialType,
  order,
  project,
}: {
  initialType: "materials" | "project";
  order: { id: string; total: number } | null;
  project: { id: string; title: string; budget: number } | null;
}) {
  const [state, action] = useActionState(applyForFinance, undefined);
  const [type, setType] = useState(initialType);
  const tenors = type === "materials" ? [1, 2, 3, 6, 9, 12] : [6, 12, 18, 24, 36, 48, 60];
  return (
    <form action={action} className="card mt-6 space-y-4 p-6">
      {order && (
        <div className="rounded-lg bg-leaf-50 px-3 py-2 text-sm text-leaf-700">
          For your materials order of <strong>{formatNaira(order.total)}</strong>
          <input type="hidden" name="orderId" value={order.id} />
        </div>
      )}
      {project && (
        <div className="rounded-lg bg-leaf-50 px-3 py-2 text-sm text-leaf-700">
          For your project <strong>{project.title}</strong>
          <input type="hidden" name="projectId" value={project.id} />
        </div>
      )}
      <fieldset>
        <legend className="label">What do you need?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["materials", "project"] as const).map((t) => (
            <label key={t} className={`cursor-pointer rounded-lg border p-3 text-sm ${type === t ? "border-leaf-500 bg-leaf-50" : "border-slate-200"}`}>
              <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
              <span className="font-semibold text-navy-900">{t === "materials" ? "Pay later for materials" : "Project financing"}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="amountNaira">Amount (₦)</label>
          <input id="amountNaira" name="amountNaira" type="number" min={50000} step={10000} required className="input" defaultValue={order?.total ?? project?.budget ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="tenorMonths">Pay back over</label>
          <select id="tenorMonths" name="tenorMonths" className="input" defaultValue={String(tenors[2])} key={type}>
            {tenors.map((m) => (
              <option key={m} value={m}>{m} month{m > 1 ? "s" : ""}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="purpose">What is it for?</label>
        <textarea id="purpose" name="purpose" required rows={3} className="input" placeholder={type === "materials" ? "e.g. 400 bags of cement and rods for a client job in Ajah, client pays in 3 months" : "e.g. Roofing and plastering stages of my 4-bedroom bungalow"} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="employment">Work</label>
          <select id="employment" name="employment" required className="input" defaultValue="">
            <option value="" disabled>Choose…</option>
            <option>Salaried</option>
            <option>Self-employed</option>
            <option>Business owner</option>
            <option>Other</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="monthlyIncomeBand">Monthly income</label>
          <select id="monthlyIncomeBand" name="monthlyIncomeBand" required className="input" defaultValue="">
            <option value="" disabled>Choose…</option>
            {INCOME_BANDS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm text-slate-600">
        <input type="checkbox" name="consent" required className="mt-1 accent-leaf-500" />
        I agree that Buildpadi can share this application and my contact details with its partner lenders so they can assess it.
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Sending…">Send application</SubmitButton>
      <p className="text-xs text-slate-500">Buildpadi is not a lender. Partner lenders set their own rates, fees and eligibility, and you&apos;ll see the full terms before you accept.</p>
    </form>
  );
}
