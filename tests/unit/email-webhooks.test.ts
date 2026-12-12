import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DELIVERY_EVENT_TYPES,
  INBOUND_EVENT_TYPE,
  pickWebhookHeaders,
  verifyWebhookEvent,
} from "@/lib/emails/webhooks";
import {
  deliveryStatusForEvent,
  isEngagementEvent,
} from "@/lib/emails/delivery";

const { verifyMock } = vi.hoisted(() => ({ verifyMock: vi.fn() }));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: vi.fn() };
    batch = { send: vi.fn() };
    webhooks = { verify: verifyMock };
  },
}));

beforeEach(() => {
  verifyMock.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("webhook headers", () => {
  it("reads the current header names", () => {
    const headers = new Headers({
      "webhook-id": "msg_1",
      "webhook-timestamp": "1700000000",
      "webhook-signature": "v1,abc",
    });

    expect(pickWebhookHeaders(headers)).toEqual({
      id: "msg_1",
      timestamp: "1700000000",
      signature: "v1,abc",
    });
  });

  it("reads the older svix header names, because a naming change must not look like a forgery", () => {
    const headers = new Headers({
      "svix-id": "msg_2",
      "svix-timestamp": "1700000001",
      "svix-signature": "v1,def",
    });

    expect(pickWebhookHeaders(headers)).toEqual({
      id: "msg_2",
      timestamp: "1700000001",
      signature: "v1,def",
    });
  });

  it("returns nothing when the signature headers are missing", () => {
    expect(pickWebhookHeaders(new Headers())).toBeNull();
    expect(
      pickWebhookHeaders(new Headers({ "webhook-id": "msg_3", "webhook-timestamp": "1" })),
    ).toBeNull();
  });
});

describe("webhook verification", () => {
  const headers = { id: "msg_1", timestamp: "1700000000", signature: "v1,abc" };

  it("accepts a payload with a valid signature", () => {
    verifyMock.mockReturnValue({ type: "email.delivered", data: { email_id: "e_1" } });

    const result = verifyWebhookEvent('{"type":"email.delivered"}', headers, "whsec_x");

    expect(result).toEqual({
      ok: true,
      event: { type: "email.delivered", data: { email_id: "e_1" } },
    });
  });

  it("passes the raw payload and the headers to the verifier", () => {
    verifyMock.mockReturnValue({ type: "email.delivered" });

    verifyWebhookEvent('{"type":"email.delivered"}', headers, "whsec_x");

    expect(verifyMock).toHaveBeenCalledWith({
      payload: '{"type":"email.delivered"}',
      headers: {
        id: "msg_1",
        timestamp: "1700000000",
        signature: "v1,abc",
      },
      webhookSecret: "whsec_x",
    });
  });

  it("refuses a payload with a bad signature", () => {
    verifyMock.mockImplementation(() => {
      throw new Error("No matching signature found");
    });

    const result = verifyWebhookEvent("{}", headers, "whsec_x");

    expect(result).toEqual({ ok: false, reason: "No matching signature found" });
  });
});

describe("delivery events", () => {
  it("maps a provider event to a delivery state", () => {
    expect(deliveryStatusForEvent("email.delivered")).toBe("delivered");
    expect(deliveryStatusForEvent("email.delivery_delayed")).toBe("delayed");
    expect(deliveryStatusForEvent("email.bounced")).toBe("bounced");
    expect(deliveryStatusForEvent("email.complained")).toBe("complained");
    expect(deliveryStatusForEvent("email.suppressed")).toBe("suppressed");
    expect(deliveryStatusForEvent("email.failed")).toBe("failed");
  });

  it("has no state for an event that only reports engagement", () => {
    expect(deliveryStatusForEvent("email.opened")).toBeNull();
    expect(deliveryStatusForEvent("email.clicked")).toBeNull();
    expect(isEngagementEvent("email.opened")).toBe(true);
    expect(isEngagementEvent("email.clicked")).toBe(true);
    expect(isEngagementEvent("email.delivered")).toBe(false);
  });

  it("knows which events carry a delivery state", () => {
    expect(DELIVERY_EVENT_TYPES.has("email.delivered")).toBe(true);
    expect(DELIVERY_EVENT_TYPES.has("email.bounced")).toBe(true);
    expect(DELIVERY_EVENT_TYPES.has("email.opened")).toBe(true);
    expect(DELIVERY_EVENT_TYPES.has("email.sent")).toBe(false);
    expect(INBOUND_EVENT_TYPE).toBe("email.received");
  });
});
