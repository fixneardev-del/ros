"use client";

import { useEffect, useRef, type FormEvent } from "react";

/**
 * React 19 clears a form's uncontrolled fields after every server action, and
 * it does that whether the action succeeded or refused the input. A person
 * who mistypes one field loses everything else they typed, which matters most
 * on the long forms: the job request, the provider application and the
 * contact message.
 *
 * Cancelling the reset keeps the values on screen. The form is still cleared
 * once the action has succeeded, so a second submission starts from empty.
 */
export function usePreservedForm<S extends { ok: boolean } | null>(state: S) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const clearing = useRef(false);

  useEffect(() => {
    if (!state?.ok) return;

    const form = formRef.current;
    if (!form) return;

    // The reset event is cancelled above, so a successful submission clears
    // the form through this deliberate call instead.
    clearing.current = true;
    form.reset();
    clearing.current = false;
  }, [state]);

  function onReset(event: FormEvent<HTMLFormElement>) {
    if (clearing.current) return;
    event.preventDefault();
  }

  return { formRef, onReset };
}
