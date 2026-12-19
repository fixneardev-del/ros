import { describe, expect, it } from "vitest";
import {
  assertNoContactDetails,
  containsContactDetails,
  CONTACT_DETAILS_MESSAGE,
} from "@/lib/contact-guard";

describe("containsContactDetails", () => {
  it("catches an email address", () => {
    expect(containsContactDetails("Email me at sam@example.co.uk")).toBe(true);
  });

  it("catches a web address", () => {
    expect(containsContactDetails("See https://example.com/my-repair")).toBe(true);
    expect(containsContactDetails("Find me at www.example.com")).toBe(true);
  });

  it("catches a phone number with a country code", () => {
    expect(containsContactDetails("Call +44 7700 900123")).toBe(true);
  });

  it("catches a phone number with its leading zero", () => {
    expect(containsContactDetails("Call 07700 900123")).toBe(true);
    expect(containsContactDetails("Call 02079460958")).toBe(true);
    expect(containsContactDetails("Call 079123456789")).toBe(true);
  });

  it("catches a phone number written in groups", () => {
    expect(containsContactDetails("Call 020 7946 0958")).toBe(true);
  });

  it("does not catch a long run of digits that is not a phone number", () => {
    // An order number, a reference and a timestamp are all digits, and all
    // of them are legitimate in a job title.
    expect(containsContactDetails("QA outside pilot 1797685250440-1")).toBe(false);
    expect(containsContactDetails("Order 20241231235959")).toBe(false);
    expect(containsContactDetails("Ref 9876543210987")).toBe(false);
  });

  it("does not catch an ordinary title", () => {
    expect(containsContactDetails("Replace a sofa cushion cover")).toBe(false);
    expect(containsContactDetails("Fix a dripping kitchen tap")).toBe(false);
    expect(containsContactDetails("Flat 2, 44 Oak Street")).toBe(false);
  });

  it("treats empty text as nothing to check", () => {
    expect(containsContactDetails("   ")).toBe(false);
  });
});

describe("assertNoContactDetails", () => {
  it("returns the message when there is contact details", () => {
    expect(assertNoContactDetails("Call 07700 900123")).toBe(CONTACT_DETAILS_MESSAGE);
  });

  it("returns null when there are none", () => {
    expect(assertNoContactDetails("Fix a dripping kitchen tap")).toBeNull();
  });
});
