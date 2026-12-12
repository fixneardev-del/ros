import { NextResponse } from "next/server";
import { applyDeliveryEvent } from "@/lib/emails/delivery";
import { handleInboundEmail } from "@/lib/emails/inbound";
import {
  DELIVERY_EVENT_TYPES,
  INBOUND_EVENT_TYPE,
  getWebhookSecret,
  pickWebhookHeaders,
  verifyWebhookEvent,
} from "@/lib/emails/webhooks";

/**
 * The Resend webhook endpoint.
 *
 * Resend posts here when a message is delivered, delayed, bounced, complained
 * about, opened, clicked, suppressed, or received.
 *
 * The order of work matters: the signature is checked first, because until it
 * passes the request is just a stranger's post. The body is read as text, not
 * parsed as JSON, because the signature covers the exact bytes that were sent.
 */
export const maxDuration = 30;

export async function POST(request: Request) {
  const secret = getWebhookSecret();

  if (!secret) {
    // Refusing everything is the safe answer. A missing secret is a setup
    // fault, not a reason to accept unverified events.
    return NextResponse.json(
      { error: "The webhook signing secret is not configured." },
      { status: 503 },
    );
  }

  const headers = pickWebhookHeaders(request.headers);
  if (!headers) {
    return NextResponse.json(
      { error: "The signature headers are missing." },
      { status: 400 },
    );
  }

  const payload = await request.text();

  const verified = verifyWebhookEvent(payload, headers, secret);
  if (!verified.ok) {
    console.error(`[email] a webhook was refused: ${verified.reason}`);
    return NextResponse.json({ error: "The signature is not valid." }, { status: 401 });
  }

  const { type } = verified.event;

  if (type === INBOUND_EVENT_TYPE) {
    const emailId = verified.event.data?.email_id;
    if (!emailId) {
      return NextResponse.json({ ok: true, handled: "ignored" });
    }

    const result = await handleInboundEmail(emailId);

    if (result.failed) {
      // A fault rather than a policy, so Resend retries the event.
      return NextResponse.json(
        { error: "The inbound message could not be stored." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      handled: result.stored ? "stored" : "ignored",
      reason: result.reason,
    });
  }

  if (DELIVERY_EVENT_TYPES.has(type)) {
    const outcome = await applyDeliveryEvent(verified.event);

    if (outcome === "failed") {
      return NextResponse.json(
        { error: "The delivery event could not be recorded." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, handled: outcome });
  }

  // Anything else — a contact or domain change, an event this app does not
  // use — is acknowledged so Resend stops retrying it.
  return NextResponse.json({ ok: true, handled: "ignored" });
}
