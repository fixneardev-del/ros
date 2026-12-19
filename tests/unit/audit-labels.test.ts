import { describe, expect, it } from "vitest";
import {
  auditActionLabel,
  auditDetails,
  auditEntityHref,
  auditEntityLabel,
} from "@/lib/audit-labels";

describe("auditActionLabel", () => {
  it("uses the written label for a known action", () => {
    expect(auditActionLabel("provider.approved")).toBe("Approved a provider");
  });

  it("falls back to a readable form for an action it does not know", () => {
    expect(auditActionLabel("widget.reticulated")).toBe("Widget reticulated");
  });

  it("never throws on an empty or odd action", () => {
    expect(auditActionLabel("")).toBe("");
    expect(typeof auditActionLabel("...")).toBe("string");
  });
});

describe("auditEntityLabel", () => {
  it("uses the written label for a known entity", () => {
    expect(auditEntityLabel("site_setting")).toBe("Public setting");
  });

  it("falls back to a readable form for an entity it does not know", () => {
    expect(auditEntityLabel("gadget")).toBe("Gadget");
  });
});

describe("auditEntityHref", () => {
  it("links to the record for each entity that has a page", () => {
    expect(auditEntityHref("provider", "abc")).toBe("/admin/providers/abc");
    expect(auditEntityHref("job", "abc")).toBe("/jobs/abc");
    expect(auditEntityHref("user", "abc")).toBe("/admin/users");
    expect(auditEntityHref("contact_message", "abc")).toBe("/admin/messages");
  });

  it("links a review through the job it is about", () => {
    expect(auditEntityHref("review", "abc", { job_id: "job-1" })).toBe(
      "/jobs/job-1",
    );
  });

  it("returns nothing for a review with no job", () => {
    expect(auditEntityHref("review", "abc", {})).toBeNull();
    expect(auditEntityHref("review", "abc", null)).toBeNull();
  });

  it("returns nothing when there is no id", () => {
    expect(auditEntityHref("provider", "")).toBeNull();
  });

  it("returns nothing for an entity with no page", () => {
    expect(auditEntityHref("widget", "abc")).toBeNull();
  });
});

describe("auditDetails", () => {
  it("lists the details it knows and leaves out the rest", () => {
    expect(
      auditDetails({
        label: "Plumbing",
        status: "approved",
        reason: "Missing insurance",
        rating: 4,
        job_id: "1234567890abcdef",
        extraChecksConfirmed: true,
        somethingElse: "ignored",
      }),
    ).toEqual([
      "Plumbing",
      "status set to approved",
      "Missing insurance",
      "4 out of 5",
      "job 12345678",
      "extra evidence confirmed",
    ]);
  });

  it("says when the extra evidence was not confirmed", () => {
    expect(auditDetails({ extraChecksConfirmed: false })).toEqual([
      "extra evidence not confirmed",
    ]);
  });

  it("returns nothing for no metadata", () => {
    expect(auditDetails(null)).toEqual([]);
    expect(auditDetails(undefined)).toEqual([]);
  });
});
