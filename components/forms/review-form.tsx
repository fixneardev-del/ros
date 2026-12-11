"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { submitReview } from "@/lib/actions/reviews";
import { Field, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/mend/form-message";
import { SubmitButton } from "@/components/mend/submit-button";

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Below expectations",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

export function ReviewForm({
  jobId,
  revieweeName,
}: {
  jobId: string;
  revieweeName: string;
}) {
  const router = useRouter();
  const [state, action] = useActionState(submitReview, null);
  const [rating, setRating] = useState(0);

  useEffect(() => {
    // The form unmounts itself once the review is saved (the job page swaps
    // in the saved review), which resets the selected rating. Only the
    // refresh is needed here.
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage
        error={state && !state.ok ? state.error.message : null}
        fields={state && !state.ok ? state.error.fields : undefined}
        success={state?.ok ? "Thank you. Your review has been published." : null}
      />
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="rating" value={rating || ""} />

      <fieldset className="space-y-2">
        <legend className="text-base font-bold">
          How was {revieweeName}?
        </legend>
        <p className="text-sm text-muted">
          Your rating is shown on their ROS profile with your review.
        </p>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Rating out of 5">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-pressed={rating === value}
              aria-label={`${value} star${value === 1 ? "" : "s"} — ${RATING_LABELS[value]}`}
              className={`inline-flex size-11 items-center justify-center rounded-control border transition-colors ${
                rating >= value
                  ? "border-primary bg-info-bg text-primary"
                  : "border-line-strong bg-surface text-muted hover:bg-info-bg"
              }`}
            >
              <Star
                className={`size-5 ${rating >= value ? "fill-current" : ""}`}
                aria-hidden
              />
            </button>
          ))}
          {rating > 0 ? (
            <span className="ml-2 text-sm font-bold text-foreground">
              {rating} out of 5 — {RATING_LABELS[rating]}
            </span>
          ) : null}
        </div>
      </fieldset>

      <Field
        label="Your review"
        htmlFor="comment"
        hint="Tell others what happened. Keep it honest and about the job."
      >
        <Textarea
          id="comment"
          name="comment"
          minLength={5}
          maxLength={1200}
          required
          placeholder="What was the work like? Were you happy with how it went?"
        />
      </Field>

      <SubmitButton label="Publish review" pendingLabel="Publishing review" />
    </form>
  );
}
