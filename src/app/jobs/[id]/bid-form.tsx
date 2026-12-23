"use client";

import { useActionState } from "react";
import { submitBid } from "@/app/actions/jobs";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function BidForm({ jobId }: { jobId: string }) {
  const [state, action] = useActionState(submitBid, undefined);
  if (state?.ok) return <div className="mt-3"><FormMessage state={state} /></div>;
  return (
    <form action={action} className="mt-3 space-y-3">
      <input type="hidden" name="jobId" value={jobId} />
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="amountNaira">Your price (₦)</label>
          <input id="amountNaira" name="amountNaira" type="number" min={1000} step={1000} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="durationWeeks">Weeks</label>
          <input id="durationWeeks" name="durationWeeks" type="number" min={1} required className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="message">How you&apos;ll do it</label>
        <textarea id="message" name="message" rows={5} required className="input" placeholder="Your approach, team size, similar jobs you've done, what's included…" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Sending…">Send bid</SubmitButton>
    </form>
  );
}
