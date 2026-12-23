"use client";

import { useActionState } from "react";
import { requestVerification } from "@/app/actions/profile";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function VerificationForm({ role }: { role: string }) {
  const [state, action] = useActionState(requestVerification, undefined);
  return (
    <form action={action} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
      <p className="text-sm font-medium text-navy-900">Request a check</p>
      <select name="type" className="input" defaultValue="id" aria-label="Check type">
        <option value="id">ID check (NIN)</option>
        <option value="business">Business registration (CAC)</option>
        {role === "pro" && <option value="professional_body">Professional body (COREN, ARCON, NIOB…)</option>}
        {role === "pro" && <option value="skills_test">Skills test</option>}
      </select>
      <input name="label" required className="input" placeholder={role === "pro" ? "e.g. COREN registered engineer" : "e.g. CAC registered business"} />
      <FormMessage state={state} />
      <SubmitButton className="btn-navy" pendingText="Sending…">Request check</SubmitButton>
    </form>
  );
}
