import { describe, expect, it, vi } from "vitest";
import { signUpFailure } from "@/lib/sign-up-error";

describe("signUpFailure", () => {
  it("explains a hosted email rate limit instead of blaming the details", () => {
    const result = signUpFailure({
      message: "email rate limit exceeded",
      code: "over_email_send_rate_limit",
      status: 429,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("SIGN_UP_TEMPORARILY_UNAVAILABLE");
      expect(result.error.message).toMatch(/temporarily busy/i);
    }
  });

  it("points an existing account at sign in", () => {
    const result = signUpFailure({ message: "User already registered" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("EMAIL_IN_USE");
      expect(result.error.fields?.email).toMatch(/already uses that email/i);
    }
  });

  it("attaches invalid-email and weak-password errors to their fields", () => {
    const email = signUpFailure({
      code: "email_address_invalid",
      message: 'Email address "nope" is invalid',
    });
    const password = signUpFailure({
      code: "weak_password",
      message: "Weak password",
    });

    expect(email.ok).toBe(false);
    expect(password.ok).toBe(false);
    if (!email.ok) expect(email.error.fields?.email).toBeTruthy();
    if (!password.ok) expect(password.error.fields?.password).toBeTruthy();
  });

  it("logs unknown failures for diagnosis", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = signUpFailure({ message: "database error saving new user" });

    expect(result.ok).toBe(false);
    expect(spy).toHaveBeenCalledWith(
      "[auth] registration failed",
      expect.objectContaining({ message: "database error saving new user" }),
    );
    spy.mockRestore();
  });
});
