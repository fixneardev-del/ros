import { Suspense } from "react";
import {
  canSwitchDashboard,
  canUseProviderDashboard,
  dashboardRole,
  getSessionContext,
  hasProviderApplication,
} from "@/lib/permissions";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { studioSans } from "@/lib/fonts";
import { DashHeader } from "@/components/dash/dash-header";
import { DashFooter } from "@/components/dash/dash-footer";
import { RosLogo } from "@/components/landing/ros-logo";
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
 * The chrome follows the dashboard of the page being viewed, not the
 * dashboard the account last used. Reading the role here, inside Suspense,
 * keeps shared pages such as /account from showing another dashboard's
 * navigation.
 */
async function Header({ variant }: { variant: DashVariant }) {
  const context = await getSessionContext();
  const unreadCount = context.user
    ? await getUnreadNotificationCount(context.user.id)
    : 0;

  return (
    <DashHeader
      user={context.user}
      name={context.profile?.full_name}
      unreadCount={unreadCount}
      variant={resolveVariant(variant, context)}
      canSwitch={canSwitchDashboard(context)}
      canUseProviderDashboard={canUseProviderDashboard(context)}
      hasProviderApplication={hasProviderApplication(context)}
    />
  );
}

async function Footer({ variant }: { variant: DashVariant }) {
  const context = await getSessionContext();
  return <DashFooter variant={resolveVariant(variant, context)} />;
}

function HeaderFallback() {
  return (
    <header className="dash-header">
      <div className="dash-header-inner">
        <span className="dash-brand">
          <RosLogo />
          Repairs &amp; Other Services
        </span>
        <span className="dash-loading">Loading dashboard…</span>
      </div>
    </header>
  );
}

/**
 * Shell for the customer, provider and admin dashboards. It uses the frontend
 * design system, the same one the public and studio pages use.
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

          <Suspense fallback={null}>
            <Footer variant={variant} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
