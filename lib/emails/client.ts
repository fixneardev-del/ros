import { Resend } from "resend";
import { getEmailSettings } from "@/lib/emails/config";

/**
 * The Resend transport.
 *
 * Everything that talks to the Resend API goes through this module. It owns
 * three things the rest of the email layer must not repeat:
 *
 * 1. A single client. Building a `Resend` instance per send works but
 *    throws away the connection reuse and makes the retry loop meaningless.
 * 2. Error classification. A validation error will never succeed on a
 *    second attempt; a rate limit always will. The outbox depends on that
 *    difference: a terminal error ends the attempt, a transient error leaves
 *    the row retryable.
 * 3. Retries that are safe. Every attempt reuses the same idempotency key,
 *    so a retry returns the original response instead of sending a second
 *    copy of the message.
 */

/** A failure that came from Resend or from the network. */
export class EmailTransportError extends Error {
  /** True when the same request could succeed if it were tried again. */
  readonly retryable: boolean;
  /** The HTTP status Resend returned, when there was one. */
  readonly statusCode: number | null;
  /** The Resend error code, for example `rate_limit_exceeded`. */
  readonly code: string | null;

  constructor(
    message: string,
    options: { retryable?: boolean; statusCode?: number | null; code?: string | null } = {},
  ) {
    super(message);
    this.name = "EmailTransportError";
    this.retryable = options.retryable ?? false;
    this.statusCode = options.statusCode ?? null;
    this.code = options.code ?? null;
  }
}

const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 300;
const TIMEOUT_MS = 10_000;

/**
 * Error codes that describe a temporary condition. Everything else — a
 * malformed address, a bad API key, an exhausted quota — is treated as
 * terminal for this attempt. The outbox still keeps those rows retryable, so
 * a quota problem is picked up by the next scheduled run rather than by an
 * immediate hot loop.
 */
const RETRYABLE_CODES = new Set([
  "rate_limit_exceeded",
  "internal_server_error",
  "application_error",
  "concurrent_idempotent_requests",
]);

export type ResendErrorShape = {
  message?: string;
  statusCode?: number | null;
  name?: string | null;
};

/**
 * Decides whether a Resend error is worth another attempt.
 *
 * The status code is the primary signal, because it is what the API actually
 * promised. The error name covers the cases where the status is missing.
 */
export function isRetryableError(error: ResendErrorShape | null | undefined) {
  if (!error) return false;

  const status = error.statusCode ?? null;
  if (status === 429) return true;
  if (status !== null && status >= 500) return true;

  if (error.name && RETRYABLE_CODES.has(error.name)) return true;

  return false;
}

/** The delay before attempt `n + 1`. Grows exponentially and jitters. */
export function nextDelayMs(attempt: number, random: () => number = Math.random) {
  const exponential = BASE_DELAY_MS * 2 ** Math.max(0, attempt - 1);
  // Jitter keeps many queued sends from retrying in the same millisecond.
  return Math.round(exponential * (0.5 + random() * 0.5));
}

let cachedClient: { key: string; client: Resend } | null = null;

/**
 * The shared client. Returns null when no key is configured, which is the
 * signal that email is switched off rather than broken.
 */
export function getResendClient(): Resend | null {
  const { apiKey } = getEmailSettings();
  if (!apiKey) return null;

  if (!cachedClient || cachedClient.key !== apiKey) {
    cachedClient = { key: apiKey, client: new Resend(apiKey) };
  }

  return cachedClient.client;
}

/** Test seam: drops the cached client so the next call rebuilds it. */
export function resetResendClient() {
  cachedClient = null;
}

export interface TransportSendOptions {
  /** Required. The same key on every attempt makes a retry safe. */
  idempotencyKey: string;
  /** How many attempts to make in total. */
  attempts?: number;
  /** Injected in tests so the retry loop does not actually wait. */
  sleep?: (ms: number) => Promise<void>;
}

export type TransportResult =
  | { ok: true; id: string }
  | { ok: false; error: EmailTransportError };

function defaultSleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Sends one email through Resend, retrying only the failures that could
 * succeed on a second try.
 *
 * The SDK reports API errors as a value rather than throwing, but a network
 * failure or the timeout still rejects, so both paths are handled.
 */
export async function sendViaResend(
  payload: Parameters<Resend["emails"]["send"]>[0],
  options: TransportSendOptions,
): Promise<TransportResult> {
  const client = getResendClient();
  if (!client) {
    return {
      ok: false,
      error: new EmailTransportError("Resend is not configured.", {
        retryable: false,
      }),
    };
  }

  const attempts = Math.max(1, options.attempts ?? MAX_ATTEMPTS);
  const sleep = options.sleep ?? defaultSleep;
  let lastError: EmailTransportError | null = null;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const { data, error } = await client.emails.send(
        payload,
        {
          idempotencyKey: options.idempotencyKey,
          // A hung API call must not hold the request open indefinitely.
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );

      if (error) {
        const retryable = isRetryableError(error);
        lastError = new EmailTransportError(error.message, {
          retryable,
          statusCode: error.statusCode ?? null,
          code: error.name ?? null,
        });

        if (!retryable || attempt === attempts) break;
      } else {
        return { ok: true, id: data?.id ?? "" };
      }
    } catch (error) {
      // A rejected promise means the request never got an answer. The message
      // may or may not have been accepted, which is exactly why the retry
      // reuses the idempotency key.
      lastError = new EmailTransportError(
        error instanceof Error ? error.message : "Email send failed.",
        { retryable: true },
      );

      if (attempt === attempts) break;
    }

    await sleep(nextDelayMs(attempt));
  }

  return {
    ok: false,
    error:
      lastError ??
      new EmailTransportError("Email send failed.", { retryable: false }),
  };
}
