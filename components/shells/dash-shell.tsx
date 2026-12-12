import { Suspense } from "react";
import Link from "next/link";
import {
  Bell,
  Briefcase,
  MessageSquare,
  Plus,
  Search,
  Wrench,
} from "lucide-react";
import {
  canSwitchDashboard,
  canUseProviderDashboard,
  dashboardRole,
  getSessionContext,
  hasProviderApplication,
} from "@/lib/permissions";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { studioSans } from "@/lib/fonts";
import { LandingHeader } from "@/components/landing/landing-header";
import { DashNavLinks, type DashNavItem } from "@/components/dash/dash-nav-links";
import { RosLogo } from "@/components/landing/ros-logo";
import { initials } from "@/lib/initials";
import { signOut } from "@/lib/actions/auth";
import { switchDashboard } from "@/lib/actions/account";

/*
 * The dashboard loads the same design system as the landing page and the
 * public pages. The shared `.l-*` classes style the header, the buttons and
 * the forms, and `app/dash.css` adds the dashboard layouts on top. Without
 * these two files the dashboard chrome has no styles at all.
 */
import "@/app/design-system.css";
import "@/app/ros-landing.css";
import "@/app/dash.css";

/**
 * Which dashboard the chrome belongs to.
 *
 * A page that belongs to one dashboard always shows that dashboard's
 * navigation, so a customer page never shows provider links and a provider
 * page never shows customer links. "shared" is for the pages both sides open
 * (a job detail, the account page); those follow whichever dashboard the
 * account is currently working in.
 */
export type DashVariant = "customer" | "provider" | "admin" | "shared";

function resolveVariant(
  requested: DashVariant,
  context: Awaited<ReturnType<typeof getSessionContext>>,
): "customer" | "provider" | "admin" {
  if (requested !== "shared") return requested;
  return dashboardRole(context);
}

/**
 * The navigation for each dashboard, in the landing page's style.
 */
function navFor(
  variant: "customer" | "provider" | "admin",
  options: {
    canSwitch: boolean;
    canUseProviderDashboard: boolean;
    hasProviderApplication: boolean;
  },
): DashNavItem[] {
  if (variant === "provider") {
    return [
      ...(options.canUseProviderDashboard
        ? [
            {
              href: "/provide/jobs",
              label: "Find work",
              Icon: <Search className="h-4 w-4" />,
            },
            {
              href: "/provide/offers",
              label: "My offers",
              Icon: <MessageSquare className="h-4 w-4" />,
            },
          ]
        : []),
      {
        href: "/provide",
        label: "My provider profile",
        Icon: <Wrench className="h-4 w-4" />,
      },
    ];
  }

  if (variant === "customer") {
    return [
      {
        href: "/jobs",
        label: "Jobs I've posted",
        Icon: <Briefcase className="h-4 w-4" />,
      },
      {
        href: "/search",
        label: "Find help",
        Icon: <Search className="h-4 w-4" />,
      },
      // The provider entry depends on where the account is: an account that
      // has never applied is invited to apply, an applicant can see where
      // the application stands, and an approved provider has the switch to
      // the provider dashboard instead.
      ...(!options.canSwitch
        ? [
            options.hasProviderApplication
              ? {
                  href: "/provide",
                  label: "Provider application",
                  Icon: <Wrench className="h-4 w-4" />,
                }
              : {
                  href: "/provide/apply",
                  label: "Offer your services",
                  Icon: <Wrench className="h-4 w-4" />,
                },
          ]
        : []),
    ];
  }

  // The admin area has its own navigation below the header.
  return [];
}

/**
 * Shell for the customer, provider and admin dashboards. It uses the
 * frontend design system in `.context/frontend/landing.md` — the same system
 * the landing page and the public pages use — and remaps the application
 * tokens to it. The shape language is the landing one: 2px ink outlines,
 * hard offset shadows, pill controls and heavy, tightly tracked headings.
 *
 * There is no footer. A signed-in page is a working page, not a brochure:
 * the header carries the navigation and the notification bell, and the
 * content ends where the work ends.
 */
export function DashShell({
  children,
  variant = "shared",
}: {
  children: React.ReactNode;
  variant?: DashVariant;
}) {
  return (
    <div className={`dash ${studioSans.variable}`} style={{ ["--font-landing" as string]: "var(--font-studio-sans)" }}>
      <div className="dash-shell">
        <Suspense fallback={<HeaderFallback />}>
          <Header variant={variant} />
        </Suspense>

        <div className="dash-inner">
          <main id="main" className="dash-main">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

async function Header({ variant }: { variant: DashVariant }) {
  const context = await getSessionContext();
  const resolved = resolveVariant(variant, context);
  const unreadCount = context.user
    ? await getUnreadNotificationCount(context.user.id)
    : 0;

  const canSwitch = canSwitchDashboard(context);
  const canUseProvider = canUseProviderDashboard(context);
  const hasApplication = hasProviderApplication(context);
  const nav = navFor(resolved, {
    canSwitch,
    canUseProviderDashboard: canUseProvider,
    hasProviderApplication: hasApplication,
  });

  const showSwitchToProvider = canSwitch && resolved === "customer";

  const actions = (
    <>
      {resolved === "provider" && canUseProvider ? (
        <Link href="/provide/jobs" className="l-btn l-btn-sm">
          Find work
        </Link>
      ) : null}

      {resolved === "customer" ? (
        <>
          <Link href="/post-job" className="l-btn l-btn-sm">
            <Plus className="h-4 w-4" aria-hidden />
            Post a job
          </Link>
          {/* An approved provider is a customer too. The customer dashboard
              is where they switch into the provider view; the provider
              dashboard keeps provider links only. */}
          {showSwitchToProvider ? (
            <form action={switchDashboard}>
              <input type="hidden" name="dashboard" value="provider" />
              <button type="submit" className="l-btn l-btn-sm">
                Provide services
              </button>
            </form>
          ) : null}
        </>
      ) : null}

      {resolved === "admin" ? null : (
        <Link
          href="/account/notifications"
          className="l-icon-button"
          aria-label={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
        >
          <Bell className="h-4 w-4" aria-hidden />
          {unreadCount > 0 ? (
            <span className="l-icon-badge" aria-hidden>
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </Link>
      )}

      <Link
        href="/account"
        className="l-icon-avatar"
        aria-label={`Your account${context.user?.email ? `, signed in as ${context.user.email}` : ""}`}
      >
        {initials(context.profile?.full_name, context.user?.email)}
      </Link>

      <form action={signOut}>
        <button type="submit" className="l-signout" aria-label="Sign out">
          Sign out
        </button>
      </form>
    </>
  );

  const mobileActions = (
    <>
      {/* The header actions are hidden on a phone, so the menu carries the
          notification bell as well. Without this the unread count is only
          reachable by going to the account page. */}
      {resolved === "admin" ? null : (
        <Link
          href="/account/notifications"
          className="dash-notification-link"
          aria-label={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
        >
          <Bell className="h-4 w-4" aria-hidden />
          <span>Notifications</span>
          {unreadCount > 0 ? (
            <span className="l-icon-badge" aria-hidden>
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </Link>
      )}

      {/* The provider dashboard keeps provider links only, so the mobile menu
          offers the same switch as the header row. The way back to the
          customer side is on /account. */}
      {showSwitchToProvider ? (
        <form action={switchDashboard}>
          <input type="hidden" name="dashboard" value="provider" />
          <button type="submit">Provide services</button>
        </form>
      ) : null}
    </>
  );

  return (
    <LandingHeader
      user={context.user}
      isProvider={Boolean(context.providerProfile)}
      badge={resolved === "admin" ? "Admin" : undefined}
      nav={resolved === "admin" ? null : <DashNavLinks links={nav} />}
      navLabel="Dashboard"
      actions={actions}
      mobileActions={mobileActions}
    />
  );
}

function HeaderFallback() {
  return (
    <header className="l-header">
      <div className="l-container l-header-row">
        <span className="l-brand">
          <RosLogo />
          Repairs &amp; Other Services
        </span>
        <span className="l-signout">Loading dashboard…</span>
      </div>
    </header>
  );
}
