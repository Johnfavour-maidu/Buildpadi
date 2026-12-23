"use client";

import { useActionState, useEffect, useRef } from "react";
import { FormMessage, SubmitButton } from "./submit-button";
import type { FormState } from "@/app/actions/auth";

/** A server-action form that shows its result and clears itself after success. */
export function ResetForm({
  action,
  children,
  submitLabel,
  submitClassName = "btn-navy",
  className = "space-y-3",
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submitLabel: string;
  submitClassName?: string;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      <FormMessage state={state} />
      <SubmitButton className={submitClassName} pendingText="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}
