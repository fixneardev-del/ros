import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatFromHeader,
  getEmailConfig,
  getEmailSettings,
  getWebhookConfig,
  isEmailConfigured,
  isPlaceholderDomain,
  parseEmailAddress,
} from "@/lib/emails/config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("email configuration", () => {
  it("accepts a real Resend key and verified-style sender", () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key_abcdefghijklmnop");
    vi.stubEnv("EMAIL_FROM", "Repairs and Other Services <hello@repairs.example.co.uk>");

    expect(getEmailConfig()).toEqual({ configured: true });
    expect(isEmailConfigured()).toBe(true);
  });

  it("rejects an empty key", () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "Repairs and Other Services <hello@repairs.example.co.uk>");

    expect(getEmailConfig()).toEqual({
      configured: false,
      reason: "RESEND_API_KEY is empty.",
    });
  });

  it("rejects placeholder sender domains", () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key_abcdefghijklmnop");
    vi.stubEnv("EMAIL_FROM", "Repairs and Other Services <hello@example.com>");

    expect(getEmailConfig()).toEqual({
      configured: false,
      reason: "EMAIL_FROM uses a placeholder domain.",
    });
  });

  it("rejects malformed sender addresses", () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key_abcdefghijklmnop");
    vi.stubEnv("EMAIL_FROM", "hello at example dot co dot uk");

    expect(isEmailConfigured()).toBe(false);
  });

  it("keeps the brand name when the address is a real domain", () => {
    vi.stubEnv("EMAIL_FROM", "Repairs and Other Services <hello@repairs.example.co.uk>");

    const settings = getEmailSettings();

    expect(settings.sender).toEqual({
      name: "Repairs and Other Services",
      address: "hello@repairs.example.co.uk",
    });
    expect(settings.from).toBe('"Repairs and Other Services" <hello@repairs.example.co.uk>');
  });

  it("lets the display name be overridden on its own", () => {
    vi.stubEnv("EMAIL_FROM", "Old Name <hello@repairs.example.co.uk>");
    vi.stubEnv("EMAIL_FROM_NAME", "Repairs and Other Services");

    expect(getEmailSettings().from).toBe(
      '"Repairs and Other Services" <hello@repairs.example.co.uk>',
    );
  });

  it("ignores a reply-to address that is not an address", () => {
    vi.stubEnv("EMAIL_REPLY_TO", "not an address");

    expect(getEmailSettings().replyTo).toBe("");
  });

  it("keeps a valid reply-to address", () => {
    vi.stubEnv("EMAIL_REPLY_TO", "Support <Support@Repairs.example.co.uk>");

    expect(getEmailSettings().replyTo).toBe("support@repairs.example.co.uk");
  });
});

describe("email address parsing", () => {
  it("splits a name and an address", () => {
    expect(parseEmailAddress("Repairs and Other Services <hello@repairs.example.co.uk>")).toEqual(
      {
        name: "Repairs and Other Services",
        address: "hello@repairs.example.co.uk",
      },
    );
  });

  it("accepts a bare address", () => {
    expect(parseEmailAddress("hello@repairs.example.co.uk")).toEqual({
      name: "",
      address: "hello@repairs.example.co.uk",
    });
  });

  it("rejects something that is not an address", () => {
    expect(parseEmailAddress("hello at example dot co dot uk")).toBeNull();
    expect(parseEmailAddress("")).toBeNull();
  });

  it("quotes a name that would break the header", () => {
    expect(
      formatFromHeader({ name: 'Repairs, "Other" Services', address: "hello@x.co.uk" }),
    ).toBe('"Repairs, \\"Other\\" Services" <hello@x.co.uk>');
  });
});

describe("placeholder domains", () => {
  it("recognises the domains that mean nobody set this up", () => {
    expect(isPlaceholderDomain("hello@example.com")).toBe(true);
    expect(isPlaceholderDomain("hello@mail.example.com")).toBe(true);
    expect(isPlaceholderDomain("hello@example.test")).toBe(true);
    expect(isPlaceholderDomain("hello@localhost")).toBe(true);
  });

  it("leaves a real domain alone", () => {
    expect(isPlaceholderDomain("hello@repairs.example.co.uk")).toBe(false);
    expect(isPlaceholderDomain("hello@repairsandotherservices.co.uk")).toBe(false);
  });
});

describe("webhook configuration", () => {
  it("refuses a missing signing secret", () => {
    vi.stubEnv("RESEND_WEBHOOK_SECRET", "");

    expect(getWebhookConfig()).toEqual({
      configured: false,
      reason: "RESEND_WEBHOOK_SECRET is empty.",
    });
  });

  it("refuses a secret that is not a webhook secret", () => {
    vi.stubEnv("RESEND_WEBHOOK_SECRET", "not-a-secret");

    expect(getWebhookConfig().configured).toBe(false);
  });

  it("accepts a webhook secret", () => {
    vi.stubEnv("RESEND_WEBHOOK_SECRET", "whsec_abcdefghijklmnop");

    expect(getWebhookConfig()).toEqual({ configured: true });
  });
});
