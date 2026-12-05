/**
 * Where to send a person after they sign in.
 *
 * Only same-site paths are allowed. `//example.com` is rejected because a
 * browser would read it as a protocol relative URL and leave the site.
 */
export function safeNextPath(
  value: string | null | undefined,
  fallback = "/account",
) {
  if (!value) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//")) return fallback;
  if (value.startsWith("/\\")) return fallback;

  try {
    const base = new URL("https://same-origin.invalid");
    const resolved = new URL(value, base);
    if (resolved.origin !== base.origin) return fallback;
  } catch {
    return fallback;
  }

  return value;
}

export type AccountRole = "admin" | "user" | null;
export type ActiveDashboard = "customer" | "provider";

/**
 * Where a signed-in person lands.
 *
 * Sign-in opens the dashboard for the account's role: `/admin` for admins,
 * `/provide` for approved providers and `/jobs` for customers. `/account` is
 * settings, not a dashboard. A provider who switched to the customer dashboard
 * lands there until they switch back.
 */
export function landingPath(input: {
  role: AccountRole;
  isProvider: boolean;
  activeDashboard?: ActiveDashboard;
}) {
  if (input.role === "admin") return "/admin";
  if (input.isProvider && input.activeDashboard !== "customer") {
    return "/provide";
  }
  return "/jobs";
}

const AUTH_PATHS =
  /^\/(?:login|register|forgot-password|reset-password|auth)(?:\/|$)/;

/**
 * Where a successful sign-in should go.
 *
 * The role decides the default, but a requested page is honoured when the
 * account can actually open it. An admin always starts in the admin area. A
 * customer who has not started a provider application stays on the customer
 * dashboard: `/provide/apply` is the one provider path that is open to them,
 * because opening it is how they say they want to offer services. Once an
 * application exists, `/provide` is theirs to open even before approval.
 */
export function signInDestination(input: {
  requested?: string | null;
  role: AccountRole;
  isProvider: boolean;
  hasProviderApplication?: boolean;
  activeDashboard?: ActiveDashboard;
}) {
  const landing = landingPath(input);

  if (input.role === "admin") return landing;

  const requested = safeNextPath(input.requested, "");
  if (!requested) return landing;
  if (AUTH_PATHS.test(requested)) return landing;
  if (requested === "/admin" || requested.startsWith("/admin/")) {
    return landing;
  }

  const providerRoute =
    requested === "/provide" || requested.startsWith("/provide/");
  if (
    providerRoute &&
    !requested.startsWith("/provide/apply") &&
    !input.isProvider &&
    !input.hasProviderApplication
  ) {
    return landing;
  }

  return requested;
}
