import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv } from "@/lib/env";

const PROTECTED_PREFIXES = [
  "/post-job",
  "/jobs",
  "/account",
  "/provide",
  "/admin",
];

function isProtected(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

// /provide/apply is the public onboarding page reached from the site header.
// It is not part of the provider dashboard.
function isProviderApplyPath(pathname: string) {
  return pathname === "/provide/apply";
}

/**
 * The provider dashboard root. An account that has applied may open it to see
 * the status and edit the application.
 */
function isProviderDashboardPath(pathname: string) {
  return pathname === "/provide";
}

/**
 * The provider tools: matching jobs and the offers the provider sent. These
 * need an approved provider.
 */
function isProviderToolPath(pathname: string) {
  return (
    pathname.startsWith("/provide/") &&
    !isProviderApplyPath(pathname) &&
    !isProviderDashboardPath(pathname)
  );
}

// A job detail page is shared: its owner, an admin and a provider with a
// claim on it all need to open it. The job list and posting are customer only.
function isCustomerOnlyPath(pathname: string) {
  return pathname === "/jobs" || pathname.startsWith("/post-job");
}

// The account page is shared: every signed-in account has one, and the admin
// reaches the administration area from it.
function isAccountPath(pathname: string) {
  return pathname === "/account" || pathname.startsWith("/account/");
}

// A job detail page is shared. The job list above is not.
function isSharedJobPath(pathname: string) {
  return pathname.startsWith("/jobs/");
}

/**
 * Copies the session cookies onto a response that replaces the original one,
 * so a refreshed session is not lost by a redirect or a rewrite.
 */
function withCookies(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie);
  }
  return to;
}

/** The sign in page, with the page the visitor was trying to reach. */
function loginUrl(request: NextRequest) {
  const url = request.nextUrl.clone();
  const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", next);
  return url;
}

export async function updateSession(request: NextRequest) {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  const pathname = request.nextUrl.pathname;

  if (!supabaseUrl || !supabaseAnonKey) {
    // Without Supabase nobody can be signed in, so protected paths send the
    // visitor to sign in rather than rendering an empty account.
    if (isProtected(pathname)) {
      return NextResponse.redirect(loginUrl(request));
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtected(pathname)) {
    return withCookies(response, NextResponse.redirect(loginUrl(request)));
  }

  // Role checks run here, before anything renders. A redirect from a Suspense
  // boundary arrives after the dashboard shell has already streamed, and is
  // why the wrong dashboard flashed into view.
  if (user && isProtected(pathname)) {
    // The gates below are the same ones the server actions and pages use:
    // what the account may open is decided by the provider application, not
    // by whichever dashboard it last looked at.
    const [{ data: profile }, { data: providerProfile }] = await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase
        .from("provider_profiles")
        .select("user_id, status")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    const isAdmin = profile?.role === "admin";
    const isApprovedProvider = providerProfile?.status === "approved";
    const hasApplication = Boolean(providerProfile);

    if (isAdminPath(pathname) && !isAdmin) {
      const denied = NextResponse.rewrite(new URL("/admin-denied", request.url));
      return withCookies(response, denied);
    }

    // The admin area is the admin's own. They have no customer or provider
    // dashboard to be redirected to, but the account page is shared and is
    // where they reach the admin area from.
    if (
      isAdmin &&
      !isAdminPath(pathname) &&
      !isAccountPath(pathname) &&
      !isSharedJobPath(pathname)
    ) {
      const home = NextResponse.redirect(new URL("/admin", request.url));
      return withCookies(response, home);
    }

    if (isProviderToolPath(pathname)) {
      // The provider tools need an approved provider. Anyone else is sent to
      // the provider dashboard, where the application status is, or to their
      // own dashboard if they have never applied.
      if (!isApprovedProvider) {
        const home = NextResponse.redirect(
          new URL(hasApplication ? "/provide" : "/jobs", request.url),
        );
        return withCookies(response, home);
      }
    }

    if (isProviderDashboardPath(pathname) && !hasApplication) {
      // No application means no intent to offer services. The customer
      // dashboard is the right home.
      const home = NextResponse.redirect(new URL("/jobs", request.url));
      return withCookies(response, home);
    }

    // The customer dashboard is open to every signed-in account that is not
    // the admin. An approved provider is a customer too.
    if (isCustomerOnlyPath(pathname) && isAdmin) {
      const home = NextResponse.redirect(new URL("/admin", request.url));
      return withCookies(response, home);
    }
  }

  return response;
}
