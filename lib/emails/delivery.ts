import { createAdminSupabase } from "@/lib/supabase/admin";

/**
 * Delivery state.
 *
 * The outbox records two different things, and they are kept apart on
 * purpose:
 *
 * - `status` is the lifecycle of the row. It is `queued` until the send is
 *   accepted, then `sent`, or `failed` when the send did not happen. This is
 *   the column the retry route reads.
 * - `delivery_status` is the verdict from the receiving mail server. It is
 *   `delivered` when the message arrived, `bounced` when the address was
 *   rejected, and so on.
 *
 * Mixing the two would make a hard bounce look like a row that can still be
 * retried, and a soft delay look like a failure.
 */

export const DELIVERY_STATUSES = [
  "delivered",
  "delayed",
  "bounced",
  "complained",
  "suppressed",
  "failed",
] as const;

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export interface DeliveryEvent {
  type: string;
  created_at?: string;
  data?: {
    email_id?: string;
    created_at?: string;
    [key: string]: unknown;
  };
}

/**
 * The delivery state a provider event implies. Engagement events have no
 * verdict, so they return null and only record a timestamp.
 */
export function deliveryStatusForEvent(type: string): DeliveryStatus | null {
  switch (type) {
    case "email.delivered":
      return "delivered";
    case "email.delivery_delayed":
      return "delayed";
    case "email.bounced":
      return "bounced";
    case "email.complained":
      return "complained";
    case "email.suppressed":
      return "suppressed";
    case "email.failed":
      return "failed";
    default:
      return null;
  }
}

/** Events that only record engagement, not a verdict. */
export function isEngagementEvent(type: string) {
  return type === "email.opened" || type === "email.clicked";
}

/**
 * What happened to a provider event.
 *
 * - `applied` — the event was recorded against a row.
 * - `ignored` — the event was valid but belongs to no row in the outbox.
 * - `failed` — the event could not be recorded, so it is worth retrying.
 */
export type DeliveryEventOutcome = "applied" | "ignored" | "failed";

/**
 * Records a provider event against the outbox row it belongs to.
 *
 * The row is found by the provider message id that was stored when the send
 * was accepted, so a delivery is only ever attached to the message it came
 * from. Every write is safe to repeat, because Resend retries a webhook it
 * could not deliver: the timestamps are set only once and the verdict is
 * simply written again.
 */
export async function applyDeliveryEvent(
  event: DeliveryEvent,
): Promise<DeliveryEventOutcome> {
  const emailId = event.data?.email_id;
  if (!emailId) return "ignored";

  const admin = createAdminSupabase();
  if (!admin) {
    console.error(
      "[email] SUPABASE_SECRET_KEY is not set; the delivery event was not recorded.",
    );
    return "failed";
  }

  const at = event.data?.created_at || event.created_at || new Date().toISOString();
  const status = deliveryStatusForEvent(event.type);

  const patch: Record<string, unknown> = { last_event_at: at };

  if (status) patch.delivery_status = status;
  if (status === "delivered") patch.delivered_at = at;
  if (status === "bounced") patch.bounced_at = at;
  if (status === "complained") patch.complained_at = at;

  const { error, data } = await admin
    .from("notification_deliveries")
    .update(patch)
    .eq("provider_message_id", emailId)
    .select("id");

  if (error) {
    console.error(
      `[email] could not record ${event.type} for ${emailId}: ${error.message}`,
    );
    return "failed";
  }

  if ((data ?? []).length === 0) {
    // The message was sent outside the outbox, or the row was already
    // removed. Nothing to attach the event to.
    return "ignored";
  }

  if (isEngagementEvent(event.type)) {
    // Only the first open or click is kept, so a repeated event cannot move
    // the timestamp forward.
    const column = event.type === "email.opened" ? "opened_at" : "clicked_at";
    await admin
      .from("notification_deliveries")
      .update({ [column]: at })
      .eq("provider_message_id", emailId)
      .is(column, null);
  }

  return "applied";
}

/**
 * A delivery summary for the last `days` days.
 *
 * It reads the outbox rather than the Resend API, so it also covers the
 * messages that were sent before a webhook was configured.
 */
export async function getDeliverySummary(days = 30) {
  const admin = createAdminSupabase();
  if (!admin) return null;

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await admin
    .from("notification_deliveries")
    .select("status, delivery_status, to_email")
    .gte("created_at", since);

  if (error) {
    console.error(`[email] could not read the delivery summary: ${error.message}`);
    return null;
  }

  const summary = {
    total: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
    queued: 0,
    delivered: 0,
    delayed: 0,
    bounced: 0,
    complained: 0,
    suppressed: 0,
    opened: 0,
    clicked: 0,
  };

  for (const row of (data ?? []) as Array<{
    status: string;
    delivery_status: string | null;
  }>) {
    summary.total += 1;

    if (row.status === "sent") summary.sent += 1;
    else if (row.status === "failed") summary.failed += 1;
    else if (row.status === "skipped") summary.skipped += 1;
    else if (row.status === "queued") summary.queued += 1;

    if (row.delivery_status === "delivered") summary.delivered += 1;
    else if (row.delivery_status === "delayed") summary.delayed += 1;
    else if (row.delivery_status === "bounced") summary.bounced += 1;
    else if (row.delivery_status === "complained") summary.complained += 1;
    else if (row.delivery_status === "suppressed") summary.suppressed += 1;
  }

  return summary;
}
