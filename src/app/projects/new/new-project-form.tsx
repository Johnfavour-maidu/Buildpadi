"use client";

import { useActionState } from "react";
import { createProject } from "@/app/actions/projects";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function NewProjectForm({ pro }: { pro: { id: string; name: string; trade: string } | null }) {
  const [state, action] = useActionState(createProject, undefined);
  return (
    <form action={action} className="card mt-6 space-y-4 p-6">
      {pro && (
        <div className="rounded-lg bg-leaf-50 px-4 py-3 text-sm text-leaf-700">
          Working with <strong>{pro.name}</strong> ({pro.trade}). They&apos;ll be able to post updates on this project.
          <input type="hidden" name="proId" value={pro.id} />
        </div>
      )}
      <div>
        <label className="label" htmlFor="title">Project name</label>
        <input id="title" name="title" required className="input" placeholder="e.g. 3-bedroom bungalow at Ibeju-Lekki" />
      </div>
      <div>
        <label className="label" htmlFor="location">Site location</label>
        <input id="location" name="location" required className="input" placeholder="Area, city" />
      </div>
      <div>
        <label className="label" htmlFor="budgetNaira">Total budget (₦)</label>
        <input id="budgetNaira" name="budgetNaira" type="number" min={10000} step={1000} required className="input" placeholder="25000000" />
      </div>
      <div>
        <label className="label" htmlFor="description">Notes (optional)</label>
        <textarea id="description" name="description" rows={3} className="input" placeholder="Anything your builder should know" />
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm">
        <input type="checkbox" name="useTemplate" defaultChecked className="mt-0.5 accent-leaf-500" />
        <span>
          <span className="font-medium text-navy-900">Start with typical house stages</span>
          <span className="block text-slate-500">
            Foundation, blockwork, roofing, plastering &amp; services, finishing. Your budget is split
            across them, and you can add more stages later.
          </span>
        </span>
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Creating…">Create project</SubmitButton>
    </form>
  );
}
