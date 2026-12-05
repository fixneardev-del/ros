"use client";

import {
  useEffect,
  useRef,
  type FormHTMLAttributes,
  type ReactNode,
} from "react";

/**
 * React 19 resets a form's uncontrolled fields after a server action runs, and
 * it does that whether the action succeeded or refused the input. A refused
 * action therefore wipes everything the person typed, which on the long forms
 * means losing a job description or a provider bio.
 *
 * This cancels that reset, so the values survive a refusal. A successful
 * action still clears the form, done here rather than by React, so the
 * outcome matches what a person expects from a finished form.
 */
export function PreservedForm({
  action,
  state,
  children,
  ...rest
}: Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "onReset"> & {
  action: (formData: FormData) => void;
  state?: { ok: boolean } | null;
  children: ReactNode;
}) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const clearing = useRef(false);

  useEffect(() => {
    if (!state?.ok) return;

    const form = formRef.current;
    if (!form) return;

    // The reset event is cancelled below, so a finished form is cleared by
    // this deliberate call instead.
    clearing.current = true;
    form.reset();
    clearing.current = false;
  }, [state]);

  return (
    <form
      {...rest}
      ref={formRef}
      action={action}
      onReset={(event) => {
        if (clearing.current) return;
        event.preventDefault();
      }}
    >
      {children}
    </form>
  );
}
