import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isRetryableError,
  nextDelayMs,
  resetResendClient,
  sendViaResend,
} from "@/lib/emails/client";

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
    batch = { send: vi.fn() };
    webhooks = { verify: vi.fn() };
  },
}));

const payload = { from: "a@b.co.uk", to: ["c@d.co.uk"], subject: "Hi", html: "<p>Hi</p>" };

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re_test_key_abcdefghijklmnop");
  vi.stubEnv("EMAIL_FROM", "Support <hello@repairs.example.co.uk>");
  sendMock.mockReset();
  resetResendClient();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("error classification", () => {
  it("retries a rate limit", () => {
    expect(isRetryableError({ statusCode: 429, name: "rate_limit_exceeded" })).toBe(true);
  });

  it("retries a server fault", () => {
    expect(isRetryableError({ statusCode: 500, name: "internal_server_error" })).toBe(true);
    expect(isRetryableError({ statusCode: 503, name: "application_error" })).toBe(true);
  });

  it("does not retry a validation error", () => {
    expect(isRetryableError({ statusCode: 422, name: "validation_error" })).toBe(false);
  });

  it("does not retry a rejected key or sender", () => {
    expect(isRetryableError({ statusCode: 401, name: "invalid_api_key" })).toBe(false);
    expect(isRetryableError({ statusCode: 403, name: "security_error" })).toBe(false);
  });

  it("does not retry an exhausted quota", () => {
    // The quota does not come back within one attempt, so the outbox keeps
    // the row and a later run tries again.
    expect(isRetryableError({ statusCode: 402, name: "daily_quota_exceeded" })).toBe(false);
  });

  it("treats a missing error as final", () => {
    expect(isRetryableError(null)).toBe(false);
    expect(isRetryableError(undefined)).toBe(false);
  });
});

describe("retry backoff", () => {
  it("grows with each attempt", () => {
    expect(nextDelayMs(1, () => 1)).toBeLessThan(nextDelayMs(2, () => 1));
    expect(nextDelayMs(2, () => 1)).toBeLessThan(nextDelayMs(3, () => 1));
  });

  it("jitters, so queued sends do not retry together", () => {
    expect(nextDelayMs(1, () => 0)).not.toBe(nextDelayMs(1, () => 1));
  });
});

describe("sendViaResend", () => {
  it("returns the provider message id", async () => {
    sendMock.mockResolvedValue({ data: { id: "msg_1" }, error: null });

    const result = await sendViaResend(payload, { idempotencyKey: "k" });

    expect(result).toEqual({ ok: true, id: "msg_1" });
  });

  it("retries a rate limit and succeeds on the second attempt", async () => {
    sendMock
      .mockResolvedValueOnce({
        data: null,
        error: { message: "Too many requests", statusCode: 429, name: "rate_limit_exceeded" },
      })
      .mockResolvedValueOnce({ data: { id: "msg_2" }, error: null });

    const result = await sendViaResend(payload, {
      idempotencyKey: "k",
      sleep: async () => {},
    });

    expect(result).toEqual({ ok: true, id: "msg_2" });
    expect(sendMock).toHaveBeenCalledTimes(2);
  });

  it("uses the same idempotency key on every attempt, so a retry cannot duplicate", async () => {
    sendMock
      .mockResolvedValueOnce({
        data: null,
        error: { message: "Too many requests", statusCode: 429, name: "rate_limit_exceeded" },
      })
      .mockResolvedValueOnce({ data: { id: "msg_3" }, error: null });

    await sendViaResend(payload, { idempotencyKey: "notification/row-1", sleep: async () => {} });

    const keys = sendMock.mock.calls.map((call) => call[1]?.idempotencyKey);
    expect(keys).toEqual(["notification/row-1", "notification/row-1"]);
  });

  it("does not retry a validation error", async () => {
    sendMock.mockResolvedValue({
      data: null,
      error: { message: "Invalid from address", statusCode: 422, name: "validation_error" },
    });

    const result = await sendViaResend(payload, {
      idempotencyKey: "k",
      sleep: async () => {},
    });

    expect(result.ok).toBe(false);
    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  it("reports the error code so the caller can tell the cases apart", async () => {
    sendMock.mockResolvedValue({
      data: null,
      error: { message: "Invalid from address", statusCode: 422, name: "validation_error" },
    });

    const result = await sendViaResend(payload, { idempotencyKey: "k" });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "validation_error", retryable: false, statusCode: 422 },
    });
  });

  it("retries a rejected request, because it may never have arrived", async () => {
    sendMock
      .mockRejectedValueOnce(new Error("socket hang up"))
      .mockResolvedValueOnce({ data: { id: "msg_4" }, error: null });

    const result = await sendViaResend(payload, {
      idempotencyKey: "k",
      sleep: async () => {},
    });

    expect(result).toEqual({ ok: true, id: "msg_4" });
  });

  it("gives up after the configured number of attempts", async () => {
    sendMock.mockResolvedValue({
      data: null,
      error: { message: "Too many requests", statusCode: 429, name: "rate_limit_exceeded" },
    });

    const result = await sendViaResend(payload, {
      idempotencyKey: "k",
      attempts: 2,
      sleep: async () => {},
    });

    expect(result.ok).toBe(false);
    expect(sendMock).toHaveBeenCalledTimes(2);
  });

  it("refuses to send without a key", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    resetResendClient();

    const result = await sendViaResend(payload, { idempotencyKey: "k" });

    expect(result).toMatchObject({ ok: false });
    expect(sendMock).not.toHaveBeenCalled();
  });
});
