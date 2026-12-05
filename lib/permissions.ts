import { cache } from "react";
import { forbidden, redirect } from "next/navigation";
import { connection } from "next/server";
import { readDashboardCookieForUser } from "@/lib/dashboard-cookie";
import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Profile, ProviderProfile } from "@/lib/types";

export {
  availableDashboards,
  canSwitchDashboard,
  canUseCustomerDashboard,
  canUseProviderDashboard,
  dashboardRole,
  hasProviderApplication,
  isActiveDashboard,
  isApprovedProvider,
} from "@/lib/dashboard-role";
export type { DashboardRole } from "@/lib/dashboard-role";

type ServerSupabase = Awaited<ReturnType<typeof createServerSupabase>>;

/**
 * The session is read once per request. The layout and the page both need it,
 * and React's cache keeps that to a single round trip.
 *
 * `connection()` stops the prerender here. The auth client checks the session
 * expiry against the current time, and a value that changes between renders
 * cannot be baked into a static shell.
 */
export const getSessionContext = cache(async () => {
  await connection();

  const supabase = isSupabaseConfigured()
    ? await createServerSupabase()
    : (null as unknown as ServerSupabase);

  if (!isSupabaseConfigured()) {
    return { supabase, user: null, profile: null, providerProfile: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null, providerProfile: null };
  }

  const [{ data: profile }, { data: providerProfile }, savedFromCookie] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("provider_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
      readDashboardCookieForUser(user.id),
    ]);

  // A switch made before the hosted migration exists lives only in the cookie.
  const profileWithChoice = profile
    ? ({
        ...profile,
        active_dashboard: savedFromCookie ?? profile.active_dashboard,
      } as Profile)
    : null;

  return {
    supabase,
    user,
    profile: profileWithChoice,
    providerProfile: (providerProfile as ProviderProfile | null) ?? null,
  };
});

export async function requireUser(next = "/") {
  const context = await getSessionContext();

  if (!context.user) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  if (context.profile?.is_suspended) {
    redirect("/account?error=suspended");
  }

  return {
    ...context,
    user: context.user,
    profile: context.profile as Profile,
  };
}

export async function requireAdmin() {
  const context = await requireUser("/admin");

  // A signed-in non-admin gets a real 403 on every admin route. An anonymous
  // visitor is sent to sign in first.
  if (context.profile?.role !== "admin") {
    forbidden();
  }

  return context;
}

/**
 * The provider dashboard.
 *
 * The gate is the application, not the saved dashboard preference: an
 * account with no provider profile has never said it wants to offer services,
 * so it belongs on the customer dashboard. An account that has applied is
 * welcome here whatever the review outcome, because this is where it sees
 * the status and edits the application.
 */
export async function requireProvider() {
  const context = await requireUser("/provide");

  if (context.profile?.role === "admin") redirect("/admin");
  if (!context.providerProfile) redirect("/jobs");

  return { ...context, providerProfile: context.providerProfile as ProviderProfile };
}

/**
 * Customer-only pages and actions.
 *
 * The gate is the account, not the saved dashboard preference. An approved
 * provider is a customer too and may post jobs and accept offers, so nothing
 * here blocks them. Only the admin is sent elsewhere.
 */
export async function requireCustomer(next = "/account") {
  const context = await requireUser(next);

  if (context.profile?.role === "admin") redirect("/admin");

  return context;
}

/**
 * The provider tools: matching jobs and the offers the provider sent. These
 * only make sense once the provider is approved.
 */
export async function requireApprovedProvider() {
  const context = await requireProvider();

  if (context.providerProfile.status !== "approved") {
    redirect("/provide?error=not-approved");
  }

  return context;
}
