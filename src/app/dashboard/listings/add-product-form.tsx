"use client";

import { useActionState, useEffect, useRef } from "react";
import { addProduct } from "@/app/actions/profile";
import { MATERIAL_CATEGORIES } from "@/lib/constants";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function AddProductForm() {
  const [state, action] = useActionState(addProduct, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="mt-4 space-y-3">
      <input name="name" required className="input" placeholder="e.g. Dangote 3X cement 42.5R" />
      <select name="category" required className="input" defaultValue="">
        <option value="" disabled>Category…</option>
        {MATERIAL_CATEGORIES.map((c) => (
          <option key={c.slug} value={c.slug}>{c.name}</option>
        ))}
      </select>
      <div className="grid grid-cols-3 gap-2">
        <input name="unit" required className="input" placeholder="Unit (bag)" />
        <input name="priceNaira" type="number" min={1} required className="input" placeholder="Price ₦" />
        <input name="stock" type="number" min={0} required className="input" placeholder="Stock" />
      </div>
      <textarea name="description" rows={3} className="input" placeholder="Brand, grade, size, delivery notes" />
      <input name="imageUrl" type="url" className="input" placeholder="Photo link (optional)" />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Listing…">List product</SubmitButton>
    </form>
  );
}
