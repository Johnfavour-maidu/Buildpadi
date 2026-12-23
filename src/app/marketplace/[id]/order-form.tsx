"use client";

import { useActionState, useState } from "react";
import { createOrder } from "@/app/actions/orders";
import { formatNaira } from "@/lib/format";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function OrderForm({
  productId,
  unit,
  price,
  max,
}: {
  productId: string;
  unit: string;
  price: number;
  max: number;
}) {
  const [state, action] = useActionState(createOrder, undefined);
  const [qty, setQty] = useState(1);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="productId" value={productId} />
      <div>
        <label className="label" htmlFor="quantity">Quantity ({unit}s)</label>
        <input
          id="quantity"
          name="quantity"
          type="number"
          min={1}
          max={max}
          value={qty}
          onChange={(e) => setQty(Math.max(1, Math.min(max, Number(e.target.value) || 1)))}
          className="input"
        />
      </div>
      <div>
        <label className="label" htmlFor="deliveryAddress">Delivery address</label>
        <textarea id="deliveryAddress" name="deliveryAddress" rows={2} required className="input" placeholder="Site address, landmark" />
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-sm text-slate-600">Total</span>
        <span className="text-xl font-bold text-navy-900">{formatNaira(qty * price)}</span>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Placing order…">
        Order with safe payment
      </SubmitButton>
      <p className="text-xs leading-relaxed text-slate-500">
        You pay Buildpadi, not the seller. We release the money only after you confirm the materials arrived.
      </p>
    </form>
  );
}
