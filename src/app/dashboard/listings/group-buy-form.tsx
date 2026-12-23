"use client";

import { useActionState } from "react";
import { createGroupBuy } from "@/app/actions/groupbuys";
import { formatNaira } from "@/lib/format";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function GroupBuyForm({ products }: { products: { id: string; name: string; priceNaira: number }[] }) {
  const [state, action] = useActionState(createGroupBuy, undefined);
  const min = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  return (
    <form action={action} className="mt-4 space-y-3">
      <select name="productId" required className="input" defaultValue="">
        <option value="" disabled>Product…</option>
        {products.map((p) => (
          <option key={p.id} value={p.id}>{p.name} (now {formatNaira(p.priceNaira)})</option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <input name="dealPriceNaira" type="number" min={1} required className="input" placeholder="Group price ₦" />
        <input name="targetQuantity" type="number" min={2} required className="input" placeholder="Target qty" />
      </div>
      <div>
        <label className="label" htmlFor="closesOn">Deal closes on</label>
        <input id="closesOn" name="closesOn" type="date" min={min} required className="input" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-navy w-full" pendingText="Starting…">Start group deal</SubmitButton>
    </form>
  );
}
