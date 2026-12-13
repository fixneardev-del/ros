import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/permissions";
import { getPublicEnv } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { buildEmailMessages } from "@/lib/emails/templates";
import {
  emailCategoryForTemplate,
  eventForTemplate,
  matchesOutboxRow,
} from "@/lib/emails/events";
import {
  emailTemplateKeysForEvent,
  getEmailTemplateOverrides,
} from "@/lib/emails/settings";
import { isEmailAllowed } from "@/lib/notifications";
import { sendEmailBatch } from "@/lib/emails/send";
import { isCronRequest } from "@/lib/cron-auth";

export const maxDuration = 60;

const MAX_RETRIES_PER_RUN = 5;

interface DeliveryRow {
  id: string;
  user_id: string | null;
  to_email: string;
  template: string;
  payload: Record<string, unknown>;
  status: string;
  error: string | null;
  attempt_count: number;
}

const MAX_DELIVERY_ATTEMPTS = 5;
const STALE_QUEUED_AFTER_MS = 10 * 60 * 1000;

/**
 * The idempotency key for a batch of retries.
 *
 * A batch carries one key rather than one per message, so it is derived from
 * the rows it contains. The same set of rows therefore produces the same key,
 * which means a repeated run returns the original response instead of sending
 * a second copy of a message that may already have gone out.
 */
function batchIdempotencyKey(rows: DeliveryRow[]) {
  const ids = rows.map((row) => row.id).sort().join("-");
  const digest = createHash("sha256").update(ids).digest("hex").slice(0, 32);
  return `batch-notification/${digest}`;
}

async function retry() {
  const admin = createAdminSupabase();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase service role is not configured." },
      { status: 503 },
    );
  }

  const { siteUrl } = getPublicEnv();
  const staleQueuedBefore = new Date(
    Date.now() - STALE_QUEUED_AFTER_MS,
  ).toISOString();
  const { data, error } = await admin
    .from("notification_deliveries")
    .select(
      "id, user_id, to_email, template, payload, status, error, attempt_count",
    )
    .in("status", ["queued", "failed"])
    .or(`status.eq.failed,created_at.lt.${staleQueuedBefore}`)
    .order("updated_at", { ascending: true })
    .limit(MAX_RETRIES_PER_RUN);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  // A retry must rebuild the same message that was first queued, including an
  // admin-managed subject, body or sender. Load every override the rows can
  // use in one query before the loop.
  const overrideKeys = [
    ...new Set(
      ((data ?? []) as DeliveryRow[]).flatMap((row) => {
        const event = eventForTemplate(row.template);
        return event ? emailTemplateKeysForEvent(event) : [];
      }),
    ),
  ];
  const overrides = await getEmailTemplateOverrides(overrideKeys);

  /** The rows that can be sent, with the message rebuilt for each one. */
  const ready: Array<{
    row: DeliveryRow;
    message: ReturnType<typeof buildEmailMessages>[number];
    idempotencyKey: string;
  }> = [];

  for (const notification of (data ?? []) as DeliveryRow[]) {
    if (notification.attempt_count >= MAX_DELIVERY_ATTEMPTS) {
      skipped += 1;
      await admin
        .from("notification_deliveries")
        .update({
          status: "skipped",
          error: "The delivery retry limit was reached.",
          updated_at: new Date().toISOString(),
        })
        .eq("id", notification.id);
      continue;
    }

    const category = emailCategoryForTemplate(notification.template);
    if (category && notification.user_id) {
      const { data: preference, error: preferenceError } = await admin
        .from("notification_preferences")
        .select("email_enabled, job_updates, offer_updates")
        .eq("user_id", notification.user_id)
        .maybeSingle();

      if (preferenceError) {
        console.error(
          `[notifications] could not read preferences for ${notification.user_id}: ${preferenceError.message}`,
        );
        skipped += 1;
        await admin
          .from("notification_deliveries")
          .update({
            status: "skipped",
            error: "Notification preferences could not be verified.",
            updated_at: new Date().toISOString(),
          })
          .eq("id", notification.id);
        continue;
      }

      if (preference && !isEmailAllowed(preference, category)) {
        skipped += 1;
        await admin
          .from("notification_deliveries")
          .update({
            status: "skipped",
            error: "Suppressed by notification preferences.",
            updated_at: new Date().toISOString(),
          })
          .eq("id", notification.id);
        continue;
      }
    }

    const event = eventForTemplate(notification.template);
    if (!event) {
      skipped += 1;
      await admin
        .from("notification_deliveries")
        .update({
          status: "skipped",
          error: "This template cannot be rebuilt for a retry.",
          updated_at: new Date().toISOString(),
        })
        .eq("id", notification.id);
      continue;
    }

    const messages = buildEmailMessages(
      event,
      notification.payload,
      siteUrl,
      overrides,
    );
    const message = messages.find((candidate) =>
      matchesOutboxRow(candidate, notification),
    );

    if (!message) {
      skipped += 1;
      await admin
        .from("notification_deliveries")
        .update({
          status: "skipped",
          error: "The original email message could not be rebuilt.",
          updated_at: new Date().toISOString(),
        })
        .eq("id", notification.id);
      continue;
    }

    ready.push({
      row: notification,
      message,
      // The outbox row is the natural identity of this send, so a retry
      // returns the original Resend response instead of a second email.
      idempotencyKey: `notification/${notification.id}`,
    });
  }

  if (ready.length === 0) {
    return NextResponse.json({ sent, failed, skipped });
  }

  // The retries go out as one batch. Batch validation is permissive, so a
  // single bad recipient does not cancel the others.
  const result = await sendEmailBatch(
    ready.map((item) => ({
      ...item.message,
      idempotencyKey: item.idempotencyKey,
    })),
    { idempotencyKey: batchIdempotencyKey(ready.map((item) => item.row)) },
  );

  for (let index = 0; index < ready.length; index += 1) {
    const item = ready[index];
    const outcome = result.ok ? result.items[index] : undefined;

    if (outcome?.ok) {
      sent += 1;
      await admin
        .from("notification_deliveries")
        .update({
          status: "sent",
          error: null,
          sent_at: new Date().toISOString(),
          attempt_count: item.row.attempt_count + 1,
          provider_message_id: outcome.providerMessageId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", item.row.id);
      continue;
    }

    failed += 1;
    await admin
      .from("notification_deliveries")
      .update({
        // A row that could not be sent stays retryable, including the case
        // where email is not configured at all.
        status: "failed",
        error: outcome?.error ?? result.error ?? "The email could not be sent.",
        attempt_count: item.row.attempt_count + 1,
        sent_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", item.row.id);
  }

  return NextResponse.json({ sent, failed, skipped });
}

export async function POST(request: Request) {
  if (!isCronRequest(request)) {
    const context = await getSessionContext();
    if (!context.user || context.profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  return retry();
}

export async function GET(request: Request) {
  return POST(request);
}
