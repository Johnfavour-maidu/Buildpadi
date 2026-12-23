"use client";

import { useActionState } from "react";
import { createCourse } from "@/app/actions/training";
import { CITIES, TRADES } from "@/lib/constants";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function CourseForm() {
  const [state, action] = useActionState(createCourse, undefined);
  return (
    <form action={action} className="mt-4 space-y-3">
      <input name="title" required className="input" placeholder="e.g. Reading electrical drawings" />
      <div className="grid grid-cols-2 gap-2">
        <select name="trade" required className="input" defaultValue="">
          <option value="" disabled>Trade…</option>
          {TRADES.map((t) => (
            <option key={t.slug} value={t.slug}>{t.name}</option>
          ))}
        </select>
        <select name="mode" required className="input" defaultValue="In person">
          <option>In person</option>
          <option>Online</option>
          <option>Blended</option>
        </select>
      </div>
      <input name="provider" required className="input" placeholder="Partner school or trainer" />
      <select name="city" required className="input" defaultValue="">
        <option value="" disabled>City…</option>
        {CITIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <textarea name="description" required rows={4} className="input" placeholder="What learners will be able to do afterwards" />
      <div className="grid grid-cols-3 gap-2">
        <input name="durationWeeks" type="number" min={1} required className="input" placeholder="Weeks" />
        <input name="feeNaira" type="number" min={0} required className="input" placeholder="Fee ₦" />
        <input name="capacity" type="number" min={1} required className="input" placeholder="Places" />
      </div>
      <div>
        <label className="label" htmlFor="startsOn">Starts on</label>
        <input id="startsOn" name="startsOn" type="date" required className="input" />
      </div>
      <input name="badgeLabel" required className="input" placeholder="Badge shown on profile, e.g. Reads electrical drawings" />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Publishing…">Publish course</SubmitButton>
    </form>
  );
}
