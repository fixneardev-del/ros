/**
 * Email configuration.
 *
 * Every value the email layer needs is resolved here, so a send never reads
 * the environment directly. This module also owns the "is email really
 * configured" decision: a placeholder key or a placeholder domain must never
 * look like a working setup, because a send that cannot happen has to stay
 * visible in the outbox rather than being quietly marked as sent.
 */

const EMAIL_ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_KEY = /^re_[A-Za-z0-9_-]{16,}$/;

/** Domains that mean "nobody set this up yet". */
const PLACEHOLDER_DOMAINS = [
  "example.com",
  "example.org",
  "example.net",
  "example.test",
  "localhost",
];

export interface EmailConfigResult {
  configured: boolean;
  reason?: string;
}

export interface EmailAddress {
  /** The display name, without the angle brackets. */
  name: string;
  /** The lowercased address. */
  address: string;
}

export interface EmailSettings {
  /** The Resend API key. Empty when email is not configured. */
  apiKey: string;
  /** The full From header, for example `Repairs and Other Services <hello@example.co.uk>`. */
  from: string;
  /** The parsed sender, used for domain checks and tagging. */
  sender: EmailAddress | null;
  /** The reply-to address, or an empty string when it is not set. */
  replyTo: string;
  /** Where admin notifications go. */
  adminEmail: string;
  /** The public support mailbox. */
  supportEmail: string;
  /** The signing secret used to verify inbound webhooks. */
  webhookSecret: string;
  /** The domain that receives inbound mail. */
  inboundDomain: string;
}

/**
 * Splits a `Name <address>` header into its parts.
 *
 * The address is validated, so a malformed value returns null instead of
 * producing a sender that Resend would reject later.
 */
export function parseEmailAddress(value: string): EmailAddress | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const bracketed = trimmed.match(/<([^<>]+)>/);
  const address = (bracketed ? bracketed[1] : trimmed).trim();
  if (!EMAIL_ADDRESS.test(address)) return null;

  // Without the angle brackets there is no display name to read: the whole
  // value is the address.
  const name = bracketed
    ? trimmed
        .replace(/<[^<>]*>/, "")
        .replace(/^["']\s*/, "")
        .replace(/["']\s*$/, "")
        .trim()
    : "";

  return { name, address: address.toLowerCase() };
}

/** True when the address belongs to a domain that was never really set up. */
export function isPlaceholderDomain(address: string) {
  const domain = address.split("@")[1] ?? "";
  return PLACEHOLDER_DOMAINS.some(
    (placeholder) => domain === placeholder || domain.endsWith(`.${placeholder}`),
  );
}

/**
 * Quotes a display name so that a name containing a quote or a backslash
 * cannot break the From header.
 *
 * Inside a quoted string only the quote and the backslash are special, so a
 * comma is left alone and the header still reads the way it was written.
 */
export function formatFromHeader(sender: EmailAddress) {
  if (!sender.name) return sender.address;
  const escaped = sender.name.replace(/([\\"])/g, "\\$1");
  return `"${escaped}" <${sender.address}>`;
}

function readSettings(): EmailSettings {
  const rawFrom = process.env.EMAIL_FROM || "";
  const sender = parseEmailAddress(rawFrom);

  // A separate name override keeps the brand name editable without editing
  // the address, and it wins over whatever name the From header carries.
  const nameOverride = (process.env.EMAIL_FROM_NAME || "").trim();
  const effectiveSender: EmailAddress | null = sender
    ? { name: nameOverride || sender.name, address: sender.address }
    : null;

  const replyTo = parseEmailAddress(process.env.EMAIL_REPLY_TO || "");

  return {
    apiKey: process.env.RESEND_API_KEY || "",
    from: effectiveSender
      ? formatFromHeader(effectiveSender)
      : rawFrom || "Repairs and Other Services <hello@example.com>",
    sender: effectiveSender,
    replyTo: replyTo ? replyTo.address : "",
    adminEmail: (process.env.ADMIN_NOTIFICATION_EMAIL || "").trim(),
    supportEmail: (process.env.SUPPORT_EMAIL || "").trim(),
    webhookSecret: (process.env.RESEND_WEBHOOK_SECRET || "").trim(),
    inboundDomain: (process.env.RESEND_INBOUND_DOMAIN || "").trim(),
  };
}

/** The resolved email settings. Safe to call when email is not configured. */
export function getEmailSettings(): EmailSettings {
  return readSettings();
}

/**
 * Checks enough of the configuration to avoid pretending a placeholder setup
 * can send.
 *
 * The check is deliberately conservative: it never calls Resend and it never
 * throws at import time, so a local build is unaffected.
 */
export function getEmailConfig(): EmailConfigResult {
  const settings = readSettings();

  if (!settings.apiKey) {
    return { configured: false, reason: "RESEND_API_KEY is empty." };
  }

  if (!RESEND_KEY.test(settings.apiKey)) {
    return {
      configured: false,
      reason: "RESEND_API_KEY is not a valid Resend key.",
    };
  }

  if (!settings.sender) {
    return {
      configured: false,
      reason: "EMAIL_FROM does not contain a valid email address.",
    };
  }

  if (isPlaceholderDomain(settings.sender.address)) {
    return {
      configured: false,
      reason: "EMAIL_FROM uses a placeholder domain.",
    };
  }

  return { configured: true };
}

export function isEmailConfigured() {
  return getEmailConfig().configured;
}

/**
 * Whether inbound delivery events can be trusted.
 *
 * Without the signing secret the webhook endpoint refuses every request, so
 * a missing secret must not look like "no events configured" — it looks like
 * a broken setup.
 */
export function getWebhookConfig(): { configured: boolean; reason?: string } {
  const { webhookSecret } = readSettings();

  if (!webhookSecret) {
    return {
      configured: false,
      reason: "RESEND_WEBHOOK_SECRET is empty.",
    };
  }

  if (!webhookSecret.startsWith("whsec_")) {
    return {
      configured: false,
      reason: "RESEND_WEBHOOK_SECRET is not a valid webhook secret.",
    };
  }

  return { configured: true };
}
