import { Resend } from "resend";
import { getEmailSettings, getWebhookConfig } from "@/lib/emails/config";

/**
 * Webhook verification.
 *
 * A webhook is a stranger's request that claims to be Resend. Nothing it says
 * can be trusted until the signature has been checked against the signing
 * secret, so verification happens before the payload is even parsed.
 *
 * The signature covers the exact bytes that were signed, which is why the
 * route reads the body as text instead of calling `request.json()`.
 */

export interface WebhookHeaders {
  id: string;
  timestamp: string;
  signature: string;
}

/**
 * The provider events that describe what happened to a sent message.
 *
 * `email.sent` is not in this list on purpose. It only confirms that the
 * message left the application, which the outbox already knows.
 */
export const DELIVERY_EVENT_TYPES = new Set([
  "email.delivered",
  "email.delivery_delayed",
  "email.bounced",
  "email.complained",
  "email.failed",
  "email.suppressed",
  "email.opened",
  "email.clicked",
]);

/** The event that carries an inbound message. */
export const INBOUND_EVENT_TYPE = "email.received";

/**
 * Reads the signature headers.
 *
 * Resend has used two header families over time — the older `svix-*` names
 * and the current `webhook-*` names. Both are accepted, because a webhook
 * that fails to verify for a naming reason looks exactly like a forged one.
 */
export function pickWebhookHeaders(headers: Headers): WebhookHeaders | null {
  const id = headers.get("webhook-id") ?? headers.get("svix-id");
  const timestamp = headers.get("webhook-timestamp") ?? headers.get("svix-timestamp");
  const signature = headers.get("webhook-signature") ?? headers.get("svix-signature");

  if (!id || !timestamp || !signature) return null;

  return { id, timestamp, signature };
}

export interface VerifiedEvent {
  type: string;
  created_at?: string;
  data?: {
    email_id?: string;
    created_at?: string;
    [key: string]: unknown;
  };
}

export type VerifyResult =
  | { ok: true; event: VerifiedEvent }
  | { ok: false; reason: string };

let verifier: Resend | null = null;

function getVerifier() {
  if (!verifier) {
    // Checking a signature never calls the API, so the key is only there
    // because the client insists on having one. The placeholder is never
    // sent anywhere.
    verifier = new Resend(getEmailSettings().apiKey || "re_signature_verifier");
  }
  return verifier;
}

/**
 * Checks the signature of a webhook payload.
 *
 * A failed check is not an error to investigate; it is the expected answer
 * for a request that did not come from Resend.
 */
export function verifyWebhookEvent(
  payload: string,
  headers: WebhookHeaders,
  secret: string,
): VerifyResult {
  try {
    const event = getVerifier().webhooks.verify({
      payload,
      headers: {
        id: headers.id,
        timestamp: headers.timestamp,
        signature: headers.signature,
      },
      webhookSecret: secret,
    });

    return { ok: true, event: event as unknown as VerifiedEvent };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : "The signature could not be verified.",
    };
  }
}

/** The signing secret, if one is configured. */
export function getWebhookSecret() {
  const config = getWebhookConfig();
  return config.configured ? getEmailSettings().webhookSecret : "";
}
