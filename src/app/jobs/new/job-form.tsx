"use client";

import { useActionState } from "react";
import { postJob } from "@/app/actions/jobs";
import { CITIES, TRADES } from "@/lib/constants";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function JobForm() {
  const [state, action] = useActionState(postJob, undefined);
  const minDate = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="card mt-6 space-y-4 p-6">
      <div>
        <label className="label" htmlFor="title">Job title</label>
        <input id="title" name="title" required className="input" placeholder="e.g. Build a 4-bedroom duplex to roof level" />
      </div>
      <div>
        <label className="label" htmlFor="description">What needs to be done</label>
        <textarea id="description" name="description" required rows={5} className="input" placeholder="Scope of work, size of the building, what's already done, materials you'll supply…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="trade">Who do you need?</label>
          <select id="trade" name="trade" required className="input" defaultValue="">
            <option value="" disabled>Choose…</option>
            {TRADES.map((t) => (
              <option key={t.slug} value={t.slug}>{t.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="city">City</label>
          <select id="city" name="city" required className="input" defaultValue="">
            <option value="" disabled>Choose…</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="location">Site area</label>
        <input id="location" name="location" required className="input" placeholder="e.g. Ajah, Lekki" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="budgetMinNaira">Budget from (₦)</label>
          <input id="budgetMinNaira" name="budgetMinNaira" type="number" min={0} step={1000} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="budgetMaxNaira">Budget up to (₦)</label>
          <input id="budgetMaxNaira" name="budgetMaxNaira" type="number" min={0} step={1000} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="closesOn">Bids close on</label>
          <input id="closesOn" name="closesOn" type="date" min={minDate} required className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="drawingsUrl">Link to drawings or bill of quantities (optional)</label>
        <input id="drawingsUrl" name="drawingsUrl" type="url" className="input" placeholder="https://drive.google.com/…" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Posting…">Post job</SubmitButton>
    </form>
  );
}
