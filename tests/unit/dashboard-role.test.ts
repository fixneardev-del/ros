import { describe, expect, it } from "vitest";
import {
  availableDashboards,
  canSwitchDashboard,
  canUseCustomerDashboard,
  canUseProviderDashboard,
  dashboardRole,
  hasProviderApplication,
  isActiveDashboard,
} from "@/lib/dashboard-role";

const customer = {
  profile: { role: "user", active_dashboard: "customer" } as never,
  providerProfile: undefined,
};

const applicant = {
  profile: { role: "user", active_dashboard: "customer" } as never,
  providerProfile: { status: "pending" } as never,
};

const approved = {
  profile: { role: "user", active_dashboard: "provider" } as never,
  providerProfile: { status: "approved" } as never,
};

describe("dashboardRole", () => {
  it("gives an admin only the admin dashboard", () => {
    const context = {
      profile: { role: "admin", active_dashboard: "provider" } as never,
      providerProfile: { status: "approved" } as never,
    };

    expect(dashboardRole(context)).toBe("admin");
    expect(availableDashboards(context)).toEqual(["admin"]);
  });

  it("uses the provider dashboard when an approved provider has selected it", () => {
    expect(dashboardRole(approved)).toBe("provider");
  });

  it("keeps an approved provider on the customer dashboard until they switch", () => {
    const context = {
      profile: { role: "user", active_dashboard: "customer" } as never,
      providerProfile: { status: "approved" } as never,
    };

    expect(dashboardRole(context)).toBe("customer");
    expect(canSwitchDashboard(context)).toBe(true);
  });

  it("opens the provider dashboard when the saved choice is unavailable", () => {
    expect(
      dashboardRole({
        profile: { role: "user", active_dashboard: undefined } as never,
        providerProfile: { status: "approved" } as never,
      }),
    ).toBe("provider");
  });

  it("does not open the provider dashboard for an unapproved application", () => {
    for (const status of ["pending", "rejected", "suspended"]) {
      const context = {
        profile: { role: "user", active_dashboard: "provider" } as never,
        providerProfile: { status } as never,
      };

      expect(dashboardRole(context)).toBe("customer");
      expect(canSwitchDashboard(context)).toBe(false);
    }
  });

  it("gives everyone else the customer dashboard", () => {
    expect(dashboardRole(customer)).toBe("customer");
    expect(dashboardRole({})).toBe("customer");
  });
});

describe("hasProviderApplication", () => {
  it("is the intent signal, and only an application counts", () => {
    expect(hasProviderApplication(customer)).toBe(false);
    expect(hasProviderApplication({})).toBe(false);
    expect(hasProviderApplication(applicant)).toBe(true);
    expect(hasProviderApplication(approved)).toBe(true);
  });
});

describe("canUseProviderDashboard", () => {
  it("needs an approved provider", () => {
    expect(canUseProviderDashboard(approved)).toBe(true);
    expect(canUseProviderDashboard(applicant)).toBe(false);
    expect(canUseProviderDashboard(customer)).toBe(false);
  });

  it("is closed to an admin", () => {
    expect(
      canUseProviderDashboard({
        profile: { role: "admin" } as never,
        providerProfile: { status: "approved" } as never,
      }),
    ).toBe(true);
  });
});

describe("canUseCustomerDashboard", () => {
  it("is open to every account that is not the admin", () => {
    expect(canUseCustomerDashboard(customer)).toBe(true);
    expect(canUseCustomerDashboard(applicant)).toBe(true);
    expect(canUseCustomerDashboard(approved)).toBe(true);
    expect(canUseCustomerDashboard({})).toBe(true);
  });

  it("is closed to an admin", () => {
    expect(
      canUseCustomerDashboard({
        profile: { role: "admin" } as never,
      }),
    ).toBe(false);
  });
});

describe("isActiveDashboard", () => {
  it("accepts only the two dashboards", () => {
    expect(isActiveDashboard("customer")).toBe(true);
    expect(isActiveDashboard("provider")).toBe(true);
    expect(isActiveDashboard("admin")).toBe(false);
    expect(isActiveDashboard(null)).toBe(false);
  });
});
