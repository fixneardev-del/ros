import type {
  ActiveDashboard,
  Profile,
  ProviderProfile,
} from "@/lib/types";

export type DashboardRole = "admin" | "provider" | "customer";

type RoleContext = {
  profile?: Pick<Profile, "role" | "active_dashboard"> | null;
  providerProfile?: Pick<ProviderProfile, "status"> | null;
};

/**
 * A provider profile only opens the provider dashboard once it is approved.
 */
export function isApprovedProvider(
  context: Pick<RoleContext, "providerProfile">,
) {
  return context.providerProfile?.status === "approved";
}

/**
 * Whether the account has started the provider application.
 *
 * This is the intent signal. An account that has never applied is a plain
 * customer: it is never shown the provider dashboard and never shown provider
 * navigation. The application is what says the person wants to offer services.
 */
export function hasProviderApplication(
  context: Pick<RoleContext, "providerProfile">,
) {
  return Boolean(context.providerProfile);
}

/**
 * The provider dashboard needs an approved provider profile. A pending,
 * rejected or suspended application is not enough.
 */
export function canUseProviderDashboard(context: RoleContext) {
  return isApprovedProvider(context);
}

/**
 * The customer dashboard needs a signed-in account that is not the admin.
 *
 * Every account can ask for help, an approved provider included, so approval
 * is not a barrier here. The admin has their own area and no customer
 * dashboard.
 */
export function canUseCustomerDashboard(context: RoleContext) {
  return context.profile?.role !== "admin";
}

/**
 * The dashboards this account is allowed to open.
 */
export function availableDashboards(context: RoleContext): DashboardRole[] {
  if (context.profile?.role === "admin") return ["admin"];
  if (!isApprovedProvider(context)) return ["customer"];
  return ["customer", "provider"];
}

/**
 * The dashboard currently in use.
 *
 * This is a saved preference, not a permission. It decides where sign-in
 * lands and which navigation a shared page shows. It never decides whether
 * an account may open a dashboard: that is the capability helpers above.
 */
export function dashboardRole(context: RoleContext): DashboardRole {
  if (context.profile?.role === "admin") return "admin";
  if (!isApprovedProvider(context)) return "customer";
  if (context.profile?.active_dashboard === "customer") return "customer";
  return "provider";
}

export function canSwitchDashboard(context: RoleContext) {
  return availableDashboards(context).length > 1;
}

export function isActiveDashboard(value: unknown): value is ActiveDashboard {
  return value === "customer" || value === "provider";
}
