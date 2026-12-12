import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/email/webhook/route";

const { applyDeliveryEventMock, handleInboundEmailMock } = vi.hoisted(() => ({
  applyDeliveryEventMock: vi.fn(),
  handleInboundEmailMock: vi.fn(),
}));

vi.mock("@/lib/emails/delivery", () => ({
  applyDeliveryEvent: applyDeliveryEventMock,
}));

vi.mock("@/lib/emails/inbound", () => ({
  handleInboundEmail: handleInboundEmailMock,
}));

const SECRET = "whsec_dGVzdHNlY3JldHRlc3RzZWNyZXR0ZXN0MTIz";

/**
 * The same signature Resend sends: an HMAC over the message id, the
 * timestamp and the exact payload bytes.
 */
function sign(id: string, timestamp: string, payload: string) {
  const key = Buffer.from(SECRET.replace(/^whsec_/, ""), "base64");
  const mac = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${payload}`)
    .digest("base64");
  return `v1,${mac}`;
}

function webhookRequest(
  body: unknown,
  options: { secret?: string; tamper?: boolean } = {},
) {
  const payload = JSON.stringify(body);
  const id = "msg_1";
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = sign(id, timestamp, payload);

  const headers = new Headers({
    "webhook-id": id,
    "webhook-timestamp": timestamp,
    "webhook-signature": options.tamper ? "v1,not-the-right-signature" : signature,
  });

  return new Request("http://localhost:3011/api/email/webhook", {
    method: "POST",
    headers,
    body: payload,
  });
}

const delivered = {
  type: "email.delivered",
  created_at: "2026-12-12T10:00:00.000Z",
  data: { email_id: "email_1", created_at: "2026-12-12T10:00:00.000Z" },
};

beforeEach(() => {
  vi.stubEnv("RESEND_WEBHOOK_SECRET", SECRET);
  applyDeliveryEventMock.mockReset();
  handleInboundEmailMock.mockReset();
  applyDeliveryEventMock.mockResolvedValue("applied");
  handleInboundEmailMock.mockResolvedValue({ stored: true });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the Resend webhook endpoint", () => {
  it("refuses everything when no signing secret is configured", async () => {
    vi.stubEnv("RESEND_WEBHOOK_SECRET", "");

    const response = await POST(webhookRequest(delivered));

    expect(response.status).toBe(503);
    expect(applyDeliveryEventMock).not.toHaveBeenCalled();
  });

  it("refuses a request with a signature that does not match", async () => {
    const response = await POST(webhookRequest(delivered, { tamper: true }));

    expect(response.status).toBe(401);
    expect(applyDeliveryEventMock).not.toHaveBeenCalled();
  });

  it("refuses a request with no signature headers at all", async () => {
    const response = await POST(
      new Request("http://localhost:3011/api/email/webhook", {
        method: "POST",
        body: "{}",
      }),
    );

    expect(response.status).toBe(400);
  });

  it("records a delivery event", async () => {
    const response = await POST(webhookRequest(delivered));

    expect(response.status).toBe(200);
    expect(applyDeliveryEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "email.delivered" }),
    );
  });

  it("asks for a retry when the delivery event could not be recorded", async () => {
    applyDeliveryEventMock.mockResolvedValue("failed");

    const response = await POST(webhookRequest(delivered));

    expect(response.status).toBe(500);
  });

  it("stores an inbound message", async () => {
    const response = await POST(
      webhookRequest({ type: "email.received", data: { email_id: "email_2" } }),
    );

    expect(response.status).toBe(200);
    expect(handleInboundEmailMock).toHaveBeenCalledWith("email_2");
  });

  it("asks for a retry when the inbound message could not be stored", async () => {
    handleInboundEmailMock.mockResolvedValue({ stored: false, failed: true });

    const response = await POST(
      webhookRequest({ type: "email.received", data: { email_id: "email_2" } }),
    );

    expect(response.status).toBe(500);
  });

  it("acknowledges an event it does not use, so Resend stops retrying it", async () => {
    const response = await POST(
      webhookRequest({ type: "contact.created", data: { email: "nina@example.com" } }),
    );

    expect(response.status).toBe(200);
    expect(applyDeliveryEventMock).not.toHaveBeenCalled();
    expect(handleInboundEmailMock).not.toHaveBeenCalled();
  });
});
