import { emailCategoryForTemplate } from "@/lib/emails/events";
import { getEmailConfig, getEmailSettings } from "@/lib/emails/config";
import {
  EmailTransportError,
  getResendClient,
  sendViaResend,
  type TransportSendOptions,
} from "@/lib/emails/client";
import type { EmailMessage } from "@/lib/emails/templates";

/**
 * The send layer.
 *
 * This is the only place that turns a template into a Resend request. It
 * resolves the sender, attaches the tags that make a delivery traceable and
 * hands the request to the transport, which owns the retry rules.
 */

export interface SendEmailInput extends EmailMessage {
  /**
   * Required. Resend keeps an idempotency key for 24 hours, so a retry with
   * the same key returns the first response instead of sending a second copy.
   */
  idempotencyKey: string;
  /** Optional sender override (must be a verified sender identity). */
  from?: string;
  /** Optional reply-to override. */
  replyTo?: string;
}

export type SendEmailResult =
  | { ok: true; skipped: false; providerMessageId: string }
  | { ok: true; skipped: true; reason: string }
  | { ok: false; error: string; retryable: boolean; code: string | null };

export interface BatchItemResult {
  idempotencyKey: string;
  ok: boolean;
  providerMessageId: string | null;
  error: string | null;
  retryable: boolean;
}

export type BatchSendResult = {
  /** True when Resend accepted the batch request. */
  ok: boolean;
  items: BatchItemResult[];
  error: string | null;
  retryable: boolean;
};

const reportedReasons = new Set<string>();

function reportSkip(reason?: string) {
  if (!reason || reportedReasons.has(reason)) return;
  reportedReasons.add(reason);
  console.error(`[email] email disabled: ${reason}`);
}

/**
 * Resend accepts only letters, numbers, underscores and dashes in a tag
 * value. Template names use dots, so they are normalised first.
 */
export function tagValue(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 256);
}

/**
 * The tags that make a delivery traceable in the Resend dashboard.
 *
 * Resend keeps the most recent three tags, so only the three that actually
 * answer a question are sent: which template, which event, and which
 * preference category the message belonged to.
 */
export function buildTags(message: EmailMessage) {
  const tags = [{ name: "template", value: tagValue(message.template) }];

  if (message.event) {
    tags.push({ name: "event", value: tagValue(message.event) });
  }

  const category = emailCategoryForTemplate(message.template);
  if (category) {
    tags.push({ name: "category", value: tagValue(category) });
  }

  return tags;
}

/** The payload Resend expects, built from a template and the settings. */
export function buildPayload(message: EmailMessage & { from?: string; replyTo?: string }) {
  const settings = getEmailSettings();
  const from = message.from?.trim() || settings.from;
  const replyTo = (message.replyTo?.trim() || settings.replyTo) || undefined;

  return {
    from,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
    replyTo,
    tags: buildTags(message),
  };
}

/**
 * Sends one email.
 *
 * When email is not configured the result is `skipped` rather than a failure,
 * so the caller can keep the outbox row retryable instead of claiming the
 * message was delivered.
 */
export async function sendEmail(
  input: SendEmailInput,
  options: { attempts?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<SendEmailResult> {
  const config = getEmailConfig();

  if (!config.configured) {
    reportSkip(config.reason);
    return { ok: true, skipped: true, reason: config.reason ?? "Email is not configured." };
  }

  const transportOptions: TransportSendOptions = {
    idempotencyKey: input.idempotencyKey,
    attempts: options.attempts,
    sleep: options.sleep,
  };

  const result = await sendViaResend(buildPayload(input), transportOptions);

  if (result.ok) {
    return { ok: true, skipped: false, providerMessageId: result.id };
  }

  return {
    ok: false,
    error: result.error.message,
    retryable: result.error.retryable,
    code: result.error.code,
  };
}

/**
 * Sends several emails in one request.
 *
 * Batch validation is permissive, so one bad recipient does not cancel the
 * whole run: Resend accepts the good ones and reports the failed index, and
 * the caller learns which row to retry. The batch request is atomic, so it is
 * only used for messages that need neither an attachment nor a schedule.
 */
export async function sendEmailBatch(
  messages: SendEmailInput[],
  options: { idempotencyKey?: string; sleep?: (ms: number) => Promise<void> } = {},
): Promise<BatchSendResult> {
  const config = getEmailConfig();

  if (!config.configured) {
    reportSkip(config.reason);
    return {
      ok: false,
      items: [],
      error: config.reason ?? "Email is not configured.",
      retryable: false,
    };
  }

  if (messages.length === 0) {
    return { ok: true, items: [], error: null, retryable: false };
  }

  const client = getResendClient();
  if (!client) {
    return {
      ok: false,
      items: [],
      error: "Resend is not configured.",
      retryable: false,
    };
  }

  const payload = messages.map((message) => buildPayload(message));

  try {
    const { data, error } = await client.batch.send(payload, {
      batchValidation: "permissive" as const,
      idempotencyKey: options.idempotencyKey,
    });

    if (error) {
      return {
        ok: false,
        items: [],
        error: error.message,
        retryable: error.name === "rate_limit_exceeded" || (error.statusCode ?? 0) >= 500,
      };
    }

    const items: BatchItemResult[] = messages.map((message, index) => {
      const failure = data.errors?.find((entry) => entry.index === index);

      if (failure) {
        return {
          idempotencyKey: message.idempotencyKey,
          ok: false,
          providerMessageId: null,
          error: failure.message,
          retryable: false,
        };
      }

      return {
        idempotencyKey: message.idempotencyKey,
        ok: true,
        providerMessageId: data.data[index]?.id ?? null,
        error: null,
        retryable: false,
      };
    });

    return { ok: true, items, error: null, retryable: false };
  } catch (error) {
    return {
      ok: false,
      items: [],
      error: error instanceof Error ? error.message : "Batch send failed.",
      retryable: true,
    };
  }
}

/** Re-exported so callers can narrow a failure without importing the client. */
export { EmailTransportError };
