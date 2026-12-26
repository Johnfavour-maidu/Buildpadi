"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { compressFormPhotos } from "@/lib/compress-image";
import { FormMessage } from "./submit-button";
import type { FormState } from "@/app/actions/auth";

/** A form whose photo fields are compressed in the browser before being sent to a server action. */
export function PhotoForm({
  action,
  children,
  submitLabel,
  submitClassName = "btn-primary w-full",
  className = "space-y-3",
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submitLabel: string;
  submitClassName?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const fd = await compressFormPhotos(new FormData(e.currentTarget));
    setBusy(false);
    startTransition(() => formAction(fd));
  }
  return (
    <form ref={formRef} onSubmit={onSubmit} className={className}>
      {children}
      <FormMessage state={state} />
      <button type="submit" disabled={busy || pending} className={submitClassName}>
        {busy || pending ? "Please wait…" : submitLabel}
      </button>
    </form>
  );
}

export function PhotoInput({ name = "photo", label = "Photo", required }: { name?: string; label?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        type="file"
        name={name}
        accept="image/*"
        capture="environment"
        required={required}
        className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-navy-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-navy-900"
      />
    </label>
  );
}
