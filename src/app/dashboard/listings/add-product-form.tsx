"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addProduct } from "@/app/actions/profile";
import { MATERIAL_CATEGORIES, TRADES } from "@/lib/constants";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function AddProductForm() {
  const [state, action] = useActionState(addProduct, undefined);
  const ref = useRef<HTMLFormElement>(null);
  const [smart, setSmart] = useState(false);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      setSmart(false);
    }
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
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="isSmart" checked={smart} onChange={(e) => setSmart(e.target.checked)} className="accent-leaf-500" />
        This is a smart or energy-saving material
      </label>
      {smart && (
        <div className="space-y-2 rounded-lg bg-leaf-50 p-3">
          <textarea name="smartBenefit" rows={2} required className="input" placeholder="In plain words: what does it do and why is it better?" />
          <input name="smartSavings" className="input" placeholder="What it saves, e.g. cuts fuel spend on generator by half" />
          <select name="installTrade" className="input" defaultValue="">
            <option value="">Who installs it? (optional)</option>
            {TRADES.map((t) => (
              <option key={t.slug} value={t.slug}>{t.name}</option>
            ))}
          </select>
        </div>
      )}
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Listing…">List product</SubmitButton>
    </form>
  );
}
