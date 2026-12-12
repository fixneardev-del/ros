"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonVariant } from "@/components/ui/button";

export function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
  className,
  icon,
}: {
  label: string;
  pendingLabel?: string;
  variant?: ButtonVariant;
  className?: string;
  icon?: ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant={variant}
      className={className}
      disabled={pending}
      aria-busy={pending}
    >
      {!pending && icon ? <span aria-hidden="true" className="shrink-0">{icon}</span> : null}
      {pending ? (pendingLabel ?? label) : label}
    </Button>
  );
}
