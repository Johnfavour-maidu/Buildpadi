"use client";

import { useActionState, useState } from "react";
import { pledge } from "@/app/actions/groupbuys";
import { formatNaira } from "@/lib/format";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function PledgeForm({ groupBuyId, unit, price }: { groupBuyId: string; unit: string; price: number }) {
  const [state, action] = useActionState(pledge, undefined);
  const [qty, setQty] = useState(10);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="groupBuyId" value={groupBuyId} />
      <p className="text-sm font-semibold text-navy-900">Join this deal</p>
      <div>
        <label className="label" htmlFor="quantity">How many {unit}s?</label>
        <input id="quantity" name="quantity" type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="deliveryAddress">Delivery address</label>
        <textarea id="deliveryAddress" name="deliveryAddress" rows={2} required className="input" />
      </div>
      <p className="flex justify-between text-sm"><span className="text-slate-600">If the deal goes ahead</span><strong className="text-navy-900">{formatNaira(qty * price)}</strong></p>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Joining…">Join — pay nothing now</SubmitButton>
    </form>
  );
}
