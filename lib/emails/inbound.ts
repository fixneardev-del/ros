import { getResendClient } from "@/lib/emails/client";
import { getEmailSettings } from "@/lib/emails/config";
import { createAdminSupabase } from "@/lib/supabase/admin";

/**
 * Inbound mail.
 *
 * A message that arrives by email is untrusted input from a stranger. It is
 * therefore only ever treated as data:
 *
 * - The body is stored in the support inbox and shown to an administrator.
 * - Nothing in the body is executed, interpreted or answered automatically.
 * - Only mail addressed to the configured inbound domain is accepted, so the
 *   endpoint cannot be used to launder mail from anywhere else.
 * - The body is trimmed to a sane length, so one enormous message cannot fill
 *   the database.
 */

/** The longest body that is stored. A support message never needs more. */
const MAX_BODY_LENGTH = 20_000;
const MAX_SUBJECT_LENGTH = 300;
const MAX_NAME_LENGTH = 200;

export interface InboundEmail {
  id: string;
  from: string;
  to: string[];
  subject: string;
  text: string | null;
  html: string | null;
}

export interface InboundResult {
  stored: boolean;
  /** True when the message could not be handled because of a fault, not a policy. */
  failed?: boolean;
  reason?: string;
}

/**
 * The plain text body of an inbound message.
 *
 * The HTML body is ignored on purpose. It can carry markup and tracking
 * pixels, and an administrator only needs to read the message.
 */
export function plainTextBody(email: InboundEmail) {
  const text = (email.text ?? "").trim();
  const source = text || stripHtml(email.html ?? "");
  return source.slice(0, MAX_BODY_LENGTH);
}

/** A readable text version of an HTML body, used only when there is no text. */
export function stripHtml(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** The sender's name and address, split apart for the support inbox. */
export function parseSender(from: string) {
  const bracketed = from.match(/<([^<>]+)>/);
  const address = (bracketed ? bracketed[1] : from).trim().toLowerCase();
  const name = from
    .replace(/<[^<>]*>/, "")
    .replace(/^["']\s*/, "")
    .replace(/["']\s*$/, "")
    .trim()
    .slice(0, MAX_NAME_LENGTH);

  return { name: name || address, email: address };
}

/**
 * Whether the message was addressed to the inbound domain.
 *
 * An empty inbound domain means inbound is not switched on, so nothing is
 * accepted.
 */
export function isForInboundDomain(email: InboundEmail, domain: string) {
  if (!domain) return false;

  return email.to.some((recipient) => {
    const address = recipient.match(/<([^<>]+)>/);
    const value = (address ? address[1] : recipient).trim().toLowerCase();
    const host = value.split("@")[1] ?? "";
    return host === domain.toLowerCase() || host.endsWith(`.${domain.toLowerCase()}`);
  });
}

/**
 * Reads an inbound message from Resend.
 *
 * The webhook only carries the metadata; the body has to be fetched with the
 * API key.
 */
export async function fetchInboundEmail(emailId: string): Promise<InboundEmail | null> {
  const client = getResendClient();
  if (!client) return null;

  const { data, error } = await client.emails.receiving.get(emailId, {
    html_format: "cid",
  });

  if (error || !data) {
    console.error(`[email] could not read the inbound message: ${error?.message ?? "unknown error"}`);
    return null;
  }

  return {
    id: data.id,
    from: data.from,
    to: data.to,
    subject: data.subject ?? "",
    text: data.text,
    html: data.html,
  };
}

function pickInboundRecipient(to: string[], domain: string) {
  const normalisedDomain = domain.toLowerCase();
  for (const recipient of to) {
    const bracketed = recipient.match(/<([^<>]+)>/);
    const value = (bracketed ? bracketed[1] : recipient).trim().toLowerCase();
    const host = value.split("@")[1] ?? "";
    if (host === normalisedDomain || host.endsWith(`.${normalisedDomain}`)) return value;
  }
  return to[0]?.match(/<([^<>]+)>/)?.[1]?.toLowerCase() ?? to[0]?.toLowerCase() ?? null;
}

/**
 * Stores an inbound message in the support inbox.
 *
 * The row is written with the service role, so the message belongs to the
 * administrator rather than to whoever sent it.
 */
export async function storeInboundEmail(email: InboundEmail): Promise<InboundResult> {
  const { inboundDomain } = getEmailSettings();

  if (!isForInboundDomain(email, inboundDomain)) {
    return { stored: false, reason: "The message was not addressed to the inbound domain." };
  }

  const admin = createAdminSupabase();
  if (!admin) {
    return { stored: false, failed: true, reason: "Supabase is not configured." };
  }

  const sender = parseSender(email.from);
  const subject = email.subject.slice(0, MAX_SUBJECT_LENGTH) || "(no subject)";
  const message = plainTextBody(email);

  if (!message) {
    return { stored: false, reason: "The message had no readable body." };
  }

  const { error } = await admin.from("contact_messages").insert({
    name: sender.name,
    email: sender.email,
    from_name: sender.name,
    to_email: pickInboundRecipient(email.to, inboundDomain),
    subject,
    message,
    status: "new",
    source: "email",
  });

  if (error) {
    console.error(`[email] could not store the inbound message: ${error.message}`);
    return { stored: false, failed: true, reason: "The message could not be stored." };
  }

  return { stored: true };
}

/**
 * Handles an inbound message end to end: read it, check it and store it.
 *
 * Nothing is ever sent back. A reply is the administrator's decision, made
 * from the dashboard.
 */
export async function handleInboundEmail(emailId: string): Promise<InboundResult> {
  const email = await fetchInboundEmail(emailId);
  if (!email) {
    return { stored: false, reason: "The message could not be read." };
  }

  return storeInboundEmail(email);
}
