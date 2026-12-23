"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "./submit-button";
import type { FormState } from "@/app/actions/auth";

export function ReviewForm({
  action,
  hidden,
  subjectName,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  hidden: Record<string, string>;
  subjectName: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const [rating, setRating] = useState(0);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={formAction} className="space-y-3">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <input type="hidden" name="rating" value={rating} />
      <p className="text-sm font-medium text-navy-900">How was your experience with {subjectName}?</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={rating === i}
            aria-label={`${i} star${i > 1 ? "s" : ""}`}
            onClick={() => setRating(i)}
            className="p-0.5"
          >
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path
                d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.3 5.5 22l1.7-7.4-5.7-5 7.5-.7z"
                fill={i <= rating ? "#f5a524" : "#e2e8f0"}
              />
            </svg>
          </button>
        ))}
      </div>
      <textarea name="comment" rows={3} className="input" placeholder="What went well? What could be better?" />
      <FormMessage state={state} />
      <SubmitButton className="btn-navy" pendingText="Posting…">Post review</SubmitButton>
    </form>
  );
}
