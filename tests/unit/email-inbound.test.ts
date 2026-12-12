import { describe, expect, it } from "vitest";
import {
  isForInboundDomain,
  parseSender,
  plainTextBody,
  type InboundEmail,
} from "@/lib/emails/inbound";

const message = (overrides: Partial<InboundEmail> = {}): InboundEmail => ({
  id: "email_1",
  from: "Nina <nina@example.com>",
  to: ["support@repairs.example.co.uk"],
  subject: "Question about an offer",
  text: "How long does provider review take?",
  html: null,
  ...overrides,
});

describe("inbound body", () => {
  it("uses the plain text body when there is one", () => {
    expect(plainTextBody(message())).toBe("How long does provider review take?");
  });

  it("falls back to a readable version of the HTML body", () => {
    const body = plainTextBody(
      message({ text: null, html: "<p>Hello <b>there</b></p><p>Second line</p>" }),
    );

    expect(body).toBe("Hello there\nSecond line");
  });

  it("drops scripts and styles from an HTML body", () => {
    const body = plainTextBody(
      message({
        text: null,
        html: "<style>body{color:red}</style><script>alert(1)</script><p>Safe text</p>",
      }),
    );

    expect(body).toBe("Safe text");
    expect(body).not.toContain("alert");
  });

  it("keeps a long body within a sane limit", () => {
    const body = plainTextBody(message({ text: "x".repeat(50_000) }));

    expect(body.length).toBe(20_000);
  });
});

describe("inbound sender", () => {
  it("splits the name and the address", () => {
    expect(parseSender("Nina MacLeod <nina@example.com>")).toEqual({
      name: "Nina MacLeod",
      email: "nina@example.com",
    });
  });

  it("uses the address when there is no name", () => {
    expect(parseSender("nina@example.com")).toEqual({
      name: "nina@example.com",
      email: "nina@example.com",
    });
  });
});

describe("inbound domain", () => {
  it("accepts a message addressed to the inbound domain", () => {
    expect(isForInboundDomain(message(), "repairs.example.co.uk")).toBe(true);
  });

  it("accepts a subdomain of the inbound domain", () => {
    expect(
      isForInboundDomain(
        message({ to: ["help@mail.repairs.example.co.uk"] }),
        "repairs.example.co.uk",
      ),
    ).toBe(true);
  });

  it("refuses a message addressed elsewhere", () => {
    expect(isForInboundDomain(message({ to: ["someone@elsewhere.com"] }), "repairs.example.co.uk")).toBe(
      false,
    );
  });

  it("refuses everything when inbound is not switched on", () => {
    expect(isForInboundDomain(message(), "")).toBe(false);
  });
});
