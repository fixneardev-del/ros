import { describe, expect, it } from "vitest";
import { landingPath, safeNextPath, signInDestination } from "@/lib/next-path";

describe("safeNextPath", () => {
  it("keeps a same-site path", () => {
    expect(safeNextPath("/jobs")).toBe("/jobs");
    expect(safeNextPath("/jobs/123?created=1")).toBe("/jobs/123?created=1");
  });

  it("falls back when there is nothing to go to", () => {
    expect(safeNextPath(undefined)).toBe("/account");
    expect(safeNextPath(null)).toBe("/account");
    expect(safeNextPath("")).toBe("/account");
  });

  it("refuses an absolute url", () => {
    expect(safeNextPath("https://example.com")).toBe("/account");
    expect(safeNextPath("http://example.com")).toBe("/account");
  });

  it("refuses a protocol relative url", () => {
    expect(safeNextPath("//example.com")).toBe("/account");
    expect(safeNextPath("///example.com")).toBe("/account");
  });

  it("refuses a backslash trick", () => {
    expect(safeNextPath("/\\example.com")).toBe("/account");
  });

  it("refuses control characters that the URL parser strips", () => {
    expect(safeNextPath("/\t/example.com")).toBe("/account");
    expect(safeNextPath("/\n/example.com")).toBe("/account");
    expect(safeNextPath("/\r\n/example.com")).toBe("/account");
  });

  it("refuses a path that resolves to another origin", () => {
    expect(safeNextPath("/\t//example.com")).toBe("/account");
  });

  it("uses the fallback it is given", () => {
    expect(safeNextPath("//example.com", "/jobs")).toBe("/jobs");
  });
});

describe("landingPath", () => {
  it("sends an admin to the admin dashboard", () => {
    expect(
      landingPath({
        role: "admin",
        isProvider: false,
        activeDashboard: "customer",
      }),
    ).toBe("/admin");
    // An admin who also has a provider profile still lands in the admin area.
    expect(
      landingPath({
        role: "admin",
        isProvider: true,
        activeDashboard: "provider",
      }),
    ).toBe("/admin");
  });

  it("sends an approved provider to their saved dashboard", () => {
    expect(
      landingPath({
        role: "user",
        isProvider: true,
        activeDashboard: "provider",
      }),
    ).toBe("/provide");
    expect(
      landingPath({
        role: "user",
        isProvider: true,
        activeDashboard: "customer",
      }),
    ).toBe("/jobs");
  });

  it("sends a customer to the customer dashboard", () => {
    expect(
      landingPath({
        role: "user",
        isProvider: false,
        activeDashboard: "customer",
      }),
    ).toBe("/jobs");
    expect(
      landingPath({
        role: null,
        isProvider: false,
        activeDashboard: "customer",
      }),
    ).toBe("/jobs");
  });
});

describe("signInDestination", () => {
  const customer = {
    role: "user" as const,
    isProvider: false,
    hasProviderApplication: false,
    activeDashboard: "customer" as const,
  };

  const applicant = {
    role: "user" as const,
    isProvider: false,
    hasProviderApplication: true,
    activeDashboard: "customer" as const,
  };

  const provider = {
    role: "user" as const,
    isProvider: true,
    hasProviderApplication: true,
    activeDashboard: "provider" as const,
  };

  it("falls back to the role's dashboard when nothing was requested", () => {
    expect(signInDestination(customer)).toBe("/jobs");
    expect(signInDestination(applicant)).toBe("/jobs");
    expect(signInDestination(provider)).toBe("/provide");
    expect(
      signInDestination({
        ...customer,
        role: "admin",
        activeDashboard: "provider",
      }),
    ).toBe("/admin");
  });

  it("carries a customer into the provider application they asked for", () => {
    expect(
      signInDestination({ ...customer, requested: "/provide/apply" }),
    ).toBe("/provide/apply");
  });

  it("keeps a plain customer off the provider dashboard", () => {
    expect(signInDestination({ ...customer, requested: "/provide" })).toBe(
      "/jobs",
    );
    expect(
      signInDestination({ ...customer, requested: "/provide/jobs" }),
    ).toBe("/jobs");
  });

  it("lets an applicant or an approved provider open the provider page", () => {
    expect(signInDestination({ ...applicant, requested: "/provide" })).toBe(
      "/provide",
    );
    expect(signInDestination({ ...provider, requested: "/provide" })).toBe(
      "/provide",
    );
  });

  it("keeps an admin in the admin area whatever was requested", () => {
    const admin = { ...provider, role: "admin" as const };
    expect(signInDestination({ ...admin, requested: "/provide" })).toBe(
      "/admin",
    );
    expect(signInDestination({ ...admin, requested: "/admin/jobs" })).toBe(
      "/admin",
    );
    expect(signInDestination({ ...admin, requested: "/jobs" })).toBe("/admin");
  });

  it("honours an ordinary page for a customer", () => {
    expect(signInDestination({ ...customer, requested: "/jobs/123" })).toBe(
      "/jobs/123",
    );
    expect(signInDestination({ ...provider, requested: "/jobs/123" })).toBe(
      "/jobs/123",
    );
  });

  it("ignores unsafe and auth destinations", () => {
    expect(
      signInDestination({ ...customer, requested: "https://example.com" }),
    ).toBe("/jobs");
    expect(signInDestination({ ...customer, requested: "//example.com" })).toBe(
      "/jobs",
    );
    expect(signInDestination({ ...customer, requested: "/login" })).toBe(
      "/jobs",
    );
    expect(
      signInDestination({ ...customer, requested: "/reset-password" }),
    ).toBe("/jobs");
  });
});
