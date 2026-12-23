"use client";

import { useActionState, useState } from "react";
import { signup } from "@/app/actions/auth";
import { CITIES } from "@/lib/constants";
import { FormMessage, SubmitButton } from "@/components/submit-button";

const ROLES = [
  { value: "client", title: "I'm building", body: "Buy materials, hire pros, track my project" },
  { value: "pro", title: "I'm a professional", body: "Architect, engineer, builder or artisan" },
  { value: "supplier", title: "I sell materials", body: "List products and receive orders" },
] as const;

export function SignupForm({ initialRole, next }: { initialRole: string; next?: string }) {
  const [state, action] = useActionState(signup, undefined);
  const [role, setRole] = useState(initialRole);
  return (
    <form action={action} className="mt-6 space-y-4">
      <fieldset>
        <legend className="label">I want to</legend>
        <div className="grid gap-2">
          {ROLES.map((r) => (
            <label
              key={r.value}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                role === r.value ? "border-leaf-500 bg-leaf-50" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                name="role"
                value={r.value}
                checked={role === r.value}
                onChange={() => setRole(r.value)}
                className="mt-1 accent-leaf-500"
              />
              <span>
                <span className="block text-sm font-semibold text-navy-900">{r.title}</span>
                <span className="block text-xs text-slate-500">{r.body}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="name">Full name</label>
        <input id="name" name="name" className="input" required autoComplete="name" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="phone">Phone (WhatsApp)</label>
          <input id="phone" name="phone" className="input" required inputMode="tel" placeholder="0803 000 0000" />
        </div>
        <div>
          <label className="label" htmlFor="city">City</label>
          <select id="city" name="city" className="input" required defaultValue="">
            <option value="" disabled>Choose…</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" />
      </div>
      {next && <input type="hidden" name="next" value={next} />}
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
