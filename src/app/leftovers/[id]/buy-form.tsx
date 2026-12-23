"use client";

import { useActionState } from "react";
import { buyLeftover } from "@/app/actions/leftovers";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function BuyLeftoverForm({ leftoverId }: { leftoverId: string }) {
  const [state, action] = useActionState(buyLeftover, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="leftoverId" value={leftoverId} />
      <div>
        <label className="label" htmlFor="deliveryAddress">Delivery address, or &ldquo;I&apos;ll pick it up&rdquo;</label>
        <input id="deliveryAddress" name="deliveryAddress" required className="input" defaultValue="I'll pick it up" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Reserving…">Buy with safe payment</SubmitButton>
      <p className="text-xs text-slate-500">The lot is reserved for you. The seller is paid only after you confirm you&apos;ve collected it.</p>
    </form>
  );
}
