"use client";

import { useActionState } from "react";
import { joinWaitlist } from "@/lib/actions/search";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/mend/form-message";
import { SubmitButton } from "@/components/mend/submit-button";

export function WaitlistForm({
  postcode = "",
  services = [],
}: {
  postcode?: string;
  services?: string[];
}) {
  const [state, action] = useActionState(joinWaitlist, null);

  return (
    <form action={action} className="space-y-4">
      <FormMessage
        error={state && !state.ok ? state.error : null}
        success={
          state?.ok
            ? "Thanks. We will email you when we reach your area."
            : null
        }
      />
      <Field label="Email" htmlFor="waitlist-email">
        <Input
          id="waitlist-email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </Field>
      <Field label="Postcode" htmlFor="waitlist-postcode">
        <Input
          id="waitlist-postcode"
          name="postcode"
          defaultValue={postcode}
          autoComplete="postal-code"
          required
        />
      </Field>
      {services.length > 0 ? (
        <Field
          label="What do you need help with? (optional)"
          htmlFor="waitlist-service"
          hint="This helps us plan where to open next."
        >
          <select
            id="waitlist-service"
            name="service"
            defaultValue=""
            className="block w-full rounded-control border border-line-strong bg-surface px-3 py-3 text-base text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">Not sure yet</option>
            {services.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
      <SubmitButton
        label="Tell me when you arrive"
        pendingLabel="Saving your interest"
      />
    </form>
  );
}
