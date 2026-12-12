import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildPayload, buildTags, sendEmail, sendEmailBatch } from "@/lib/emails/send";

const { sendViaResendMock, batchSendMock } = vi.hoisted(() => ({
  sendViaResendMock: vi.fn(),
  batchSendMock: vi.fn(),
}));

vi.mock("@/lib/emails/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/emails/client")>();
  return {
    ...actual,
    sendViaResend: sendViaResendMock,
    getResendClient: () => ({ batch: { send: batchSendMock } }),
  };
});

const message = {
  template: "provider.approved",
  to: "petra@example.com",
  subject: "You're approved",
  html: "<p>Approved</p>",
  text: "Approved",
  event: "provider.approved",
};

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re_test_key_abcdefghijklmnop");
  vi.stubEnv("EMAIL_FROM", "Repairs and Other Services <hello@repairs.example.co.uk>");
  vi.stubEnv("EMAIL_REPLY_TO", "support@repairs.example.co.uk");
  sendViaResendMock.mockReset();
  batchSendMock.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("tags", () => {
  it("normalises the template name, because a dot is not allowed in a tag", () => {
    const tags = buildTags({ ...message, template: "job.created.customer" });

    expect(tags[0]).toEqual({ name: "template", value: "job-created-customer" });
  });

  it("tags the event that produced the message", () => {
    const tags = buildTags(message);

    expect(tags).toContainEqual({ name: "event", value: "provider-approved" });
  });

  it("tags the preference category, so a send can be traced to a rule", () => {
    const tags = buildTags({ ...message, template: "offer.declined" });

    expect(tags).toContainEqual({ name: "category", value: "offer" });
  });

  it("keeps the tag count within what the provider keeps", () => {
    const tags = buildTags({ ...message, template: "offer.declined" });

    expect(tags.length).toBeLessThanOrEqual(3);
  });
});

describe("payload", () => {
  it("uses the configured sender and reply-to", () => {
    const payload = buildPayload(message);

    expect(payload.from).toBe('"Repairs and Other Services" <hello@repairs.example.co.uk>');
    expect(payload.replyTo).toBe("support@repairs.example.co.uk");
  });

  it("leaves the reply-to out when there is none", () => {
    vi.stubEnv("EMAIL_REPLY_TO", "");

    expect(buildPayload(message).replyTo).toBeUndefined();
  });
});

describe("sendEmail", () => {
  it("reports a skipped send when email is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");

    const result = await sendEmail({ ...message, idempotencyKey: "k" });

    expect(result).toMatchObject({ ok: true, skipped: true });
    expect(sendViaResendMock).not.toHaveBeenCalled();
  });

  it("returns the provider message id, which is how a delivery finds its row", async () => {
    sendViaResendMock.mockResolvedValue({ ok: true, id: "msg_1" });

    const result = await sendEmail({ ...message, idempotencyKey: "k" });

    expect(result).toEqual({ ok: true, skipped: false, providerMessageId: "msg_1" });
  });

  it("passes the idempotency key to the transport", async () => {
    sendViaResendMock.mockResolvedValue({ ok: true, id: "msg_1" });

    await sendEmail({ ...message, idempotencyKey: "notification/row-1" });

    expect(sendViaResendMock).toHaveBeenCalledWith(
      expect.objectContaining({ to: "petra@example.com" }),
      expect.objectContaining({ idempotencyKey: "notification/row-1" }),
    );
  });

  it("reports a failure and whether it is worth retrying", async () => {
    sendViaResendMock.mockResolvedValue({
      ok: false,
      error: { message: "Too many requests", retryable: true, code: "rate_limit_exceeded" },
    });

    const result = await sendEmail({ ...message, idempotencyKey: "k" });

    expect(result).toEqual({
      ok: false,
      error: "Too many requests",
      retryable: true,
      code: "rate_limit_exceeded",
    });
  });
});

describe("sendEmailBatch", () => {
  it("reports one result per message", async () => {
    batchSendMock.mockResolvedValue({
      data: { data: [{ id: "msg_1" }, { id: "msg_2" }], errors: [] },
      error: null,
    });

    const result = await sendEmailBatch([
      { ...message, idempotencyKey: "k1" },
      { ...message, to: "other@example.com", idempotencyKey: "k2" },
    ]);

    expect(result.ok).toBe(true);
    expect(result.items.map((item) => item.providerMessageId)).toEqual(["msg_1", "msg_2"]);
  });

  it("isolates a message that failed validation, so the others still go out", async () => {
    batchSendMock.mockResolvedValue({
      data: {
        data: [{ id: "msg_1" }],
        errors: [{ index: 1, message: "Invalid recipient" }],
      },
      error: null,
    });

    const result = await sendEmailBatch([
      { ...message, idempotencyKey: "k1" },
      { ...message, idempotencyKey: "k2" },
    ]);

    expect(result.items[0]).toMatchObject({ ok: true, providerMessageId: "msg_1" });
    expect(result.items[1]).toMatchObject({
      ok: false,
      providerMessageId: null,
      error: "Invalid recipient",
    });
  });

  it("uses permissive validation, so one bad recipient cannot cancel the batch", async () => {
    batchSendMock.mockResolvedValue({ data: { data: [], errors: [] }, error: null });

    await sendEmailBatch([{ ...message, idempotencyKey: "k1" }]);

    expect(batchSendMock).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ batchValidation: "permissive" }),
    );
  });

  it("carries the batch idempotency key, so a repeated run cannot duplicate", async () => {
    batchSendMock.mockResolvedValue({ data: { data: [], errors: [] }, error: null });

    await sendEmailBatch([{ ...message, idempotencyKey: "k1" }], {
      idempotencyKey: "batch-notification/abc",
    });

    expect(batchSendMock).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ idempotencyKey: "batch-notification/abc" }),
    );
  });

  it("does nothing when there is nothing to send", async () => {
    const result = await sendEmailBatch([]);

    expect(result).toEqual({ ok: true, items: [], error: null, retryable: false });
    expect(batchSendMock).not.toHaveBeenCalled();
  });
});
