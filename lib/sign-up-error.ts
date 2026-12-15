import { fail, type ActionResult } from "@/lib/actions/result";

/** The bits of a Supabase auth error we need to explain a failed sign-up. */
export interface SignUpError {
  message?: string;
  code?: string | number;
  status?: number;
}

/**
 * Turns a Supabase registration error into a message the person can act on.
 *
 * The raw errors are useful for diagnosis but too blunt for the form. In
 * particular, a hosted project's email send limit is not a problem with the
 * details someone typed, so telling them to check those details sends them
 * around in circles.
 */
export function signUpFailure(error: SignUpError): ActionResult<never> {
  const message = error.message ?? "";
  const code = String(error.code ?? "");

  if (/already registered|already exists/i.test(message)) {
    return fail(
      "EMAIL_IN_USE",
      "An account already uses that email. Sign in instead.",
      { email: "An account already uses that email." },
    );
  }

  if (
    error.status === 429 ||
    /over_email_send_rate_limit|email rate limit exceeded/i.test(message) ||
    code === "over_email_send_rate_limit"
  ) {
    return fail(
      "SIGN_UP_TEMPORARILY_UNAVAILABLE",
      "Sign-ups are temporarily busy. Try again in a few minutes.",
    );
  }

  if (
    code === "email_address_invalid" ||
    /email address .* is invalid/i.test(message)
  ) {
    return fail("VALIDATION", "Enter a valid email address.", {
      email: "Enter a valid email address.",
    });
  }

  if (code === "weak_password" || /weak password|password.*too short/i.test(message)) {
    return fail("VALIDATION", "Choose a longer password and try again.", {
      password: "Choose a longer password and try again.",
    });
  }

  // Keep the cause in the server logs. The generic message stays for errors
  // we cannot explain, but it must never hide a diagnosable failure again.
  console.error("[auth] registration failed", {
    code,
    status: error.status,
    message,
  });

  return fail(
    "SIGN_UP_FAILED",
    "We couldn't create your account. Check your details and try again.",
  );
}
