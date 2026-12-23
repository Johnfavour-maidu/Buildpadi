"use client";

import { useActionState } from "react";
import { addMilestone } from "@/app/actions/projects";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function AddStageForm({ projectId }: { projectId: string }) {
  const [state, action] = useActionState(addMilestone, undefined);
  return (
    <form action={action} className="card mt-3 grid gap-3 p-4 sm:grid-cols-[1fr_160px_160px_auto]">
      <input type="hidden" name="projectId" value={projectId} />
      <input name="title" required placeholder="Stage name" className="input" />
      <input name="amountNaira" type="number" min={0} step={1000} required placeholder="Amount ₦" className="input" />
      <input name="dueDate" type="date" className="input" aria-label="Due date" />
      <SubmitButton className="btn-navy">Add</SubmitButton>
      <div className="sm:col-span-4 empty:hidden"><FormMessage state={state} /></div>
    </form>
  );
}
