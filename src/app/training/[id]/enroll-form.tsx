"use client";

import { useActionState } from "react";
import { enroll } from "@/app/actions/training";
import { FormMessage, SubmitButton } from "@/components/submit-button";

export function EnrollForm({ courseId }: { courseId: string }) {
  const [state, action] = useActionState(enroll, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="courseId" value={courseId} />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Enrolling…">Enrol</SubmitButton>
    </form>
  );
}
