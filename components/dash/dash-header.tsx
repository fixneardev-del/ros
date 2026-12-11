"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  Bell,
  Briefcase,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";
import { switchDashboard } from "@/lib/actions/account";
import { signOut } from "@/lib/actions/auth";
import { initials } from "@/lib/initials";
import { RosLogo } from "@/components/landing/ros-logo";

type DashVariant = "customer" | "provider" | "admin";

type NavLink = {
  href: string;
  label: string;
  Icon: typeof Briefcase;
};

function isActive(pathname: string, href: string) {
  if (href === "/admin") {
    return pathname === "/admin" || pathname.startsWith("/admin/");
  }

  // "/jobs" and "/provide" are section roots, so their tab should not stay
  // selected while the user is on a child page such as /provide/jobs.
  if (href === "/jobs" || href === "/provide") {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashHeader({
  user,
  name,
  unreadCount = 0,
  variant = "customer",
  canSwitch = false,
  canUseProviderDashboard = false,
  hasProviderApplication = false,
}: {
  user: { email?: string | null } | null;
  name?: string | null;
  unreadCount?: number;
  variant?: DashVariant;
  canSwitch?: boolean;
  canUseProviderDashboard?: boolean;
  hasProviderApplication?: boolean;
}) {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);
  const email = user?.email ?? null;

  // The header survives soft navigations, so the mobile menu would otherwise
  // stay open over the page the user just navigated to.
  useEffect(() => {
    if (menuRef.current?.open) {
      menuRef.current.open = false;
    }
  }, [pathname]);

  // Every entry has to lead somewhere the account can actually open. The
  // provider tools need an approved provider, so an applicant is never shown
  // a link that would bounce them.
  const links: NavLink[] =
    variant === "provider"
      ? [
          ...(canUseProviderDashboard
            ? [
                { href: "/provide/jobs", label: "Find work", Icon: Briefcase },
                { href: "/provide/offers", label: "My offers", Icon: MessageSquare },
              ]
            : []),
          { href: "/provide", label: "My provider profile", Icon: Wrench },
        ]
      : variant === "customer"
        ? [
            { href: "/jobs", label: "Jobs I've posted", Icon: Briefcase },
            { href: "/search", label: "Find help", Icon: Search },
            // Applicants can see their application status from the provider page.
            ...(!canSwitch && hasProviderApplication
              ? [{ href: "/provide", label: "Provider application", Icon: Wrench }]
              : []),
          ]
        : [];

  // The admin area has its own section navigation, so it stays out of the
  // main menu. The account page still links to it.

  // Approved providers can switch between customer and provider views without
  // signing in again. The active view is made clear by the nav labels.
  const showSwitchToProvider = canSwitch && variant === "customer";
  const showSwitchToCustomer = canSwitch && variant === "provider";

  return (
    <header className="dash-header">
      <div className="dash-header-inner">
        <Link href="/" className="dash-brand">
          <RosLogo />
          Repairs &amp; Other Services
          {variant === "admin" ? (
            <span className="dash-brand-chip">Admin</span>
          ) : null}
        </Link>

        {variant !== "admin" ? (
          <nav aria-label="Dashboard" className="dash-header-nav">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
                className={
                  (link.label === "Find help" || link.label === "Find work")
                    ? "font-bold"
                    : undefined
                }
              >
                {link.label}
              </Link>
            ))}
            {showSwitchToProvider ? (
              <form action={switchDashboard}>
                <input type="hidden" name="dashboard" value="provider" />
                <button type="submit">Switch to provider view</button>
              </form>
            ) : null}
            {showSwitchToCustomer ? (
              <form action={switchDashboard}>
                <input type="hidden" name="dashboard" value="customer" />
                <button type="submit">Switch to customer view</button>
              </form>
            ) : null}
          </nav>
        ) : null}

        <div className="dash-header-actions">
          {variant === "provider" && canUseProviderDashboard ? (
            <Link href="/provide/jobs" className="dash-action-primary">
              <Search className="size-3.5" aria-hidden />
              Find work
            </Link>
          ) : null}
          {variant === "customer" ? (
            <>
              <Link href="/search" className="dash-action-primary">
                <Search className="size-3.5" aria-hidden />
                Find help
              </Link>
              <Link href="/post-job" className="dash-action-primary" style={{ background: "transparent", color: "inherit", border: "1px solid currentColor" }}>
                <Plus className="size-3.5" aria-hidden />
                Post a job
              </Link>
            </>
          ) : null}
          <Link
            href="/account/notifications"
            className="dash-icon-button dash-notification-button"
            aria-label={
              unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : "Notifications"
            }
          >
            <Bell className="size-4" aria-hidden />
            {unreadCount > 0 ? (
              <span className="dash-notification-count" aria-hidden>
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            ) : null}
          </Link>

          <Link
            href="/account"
            className="dash-avatar"
            aria-label={`Your account${email ? `, signed in as ${email}` : ""}`}
          >
            {initials(name, email)}
          </Link>

          <form action={signOut}>
            <button
              type="submit"
              className="dash-icon-button"
              aria-label="Sign out"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </form>

          <details className="dash-menu" ref={menuRef}>
            <summary aria-label="Open dashboard menu">
              <Menu className="dash-menu-icon-open size-4" aria-hidden />
              <X className="dash-menu-icon-close size-4" aria-hidden />
            </summary>
            <div className="dash-menu-panel">
              <nav aria-label="Dashboard menu">
                {variant !== "admin"
                  ? links.map((link) => (
                      <Link key={link.href} href={link.href}>
                        <link.Icon className="size-4" aria-hidden />
                        {link.label}
                      </Link>
                    ))
                  : null}

                {variant === "customer" ? (
                  <Link href="/post-job">
                    <Plus className="size-4" aria-hidden />
                    Post a job
                  </Link>
                ) : null}
                {showSwitchToProvider ? (
                  <form action={switchDashboard}>
                    <input type="hidden" name="dashboard" value="provider" />
                    <button type="submit">
                      <span className="size-4" aria-hidden />
                      Switch to provider view
                    </button>
                  </form>
                ) : null}
                {showSwitchToCustomer ? (
                  <form action={switchDashboard}>
                    <input type="hidden" name="dashboard" value="customer" />
                    <button type="submit">
                      <span className="size-4" aria-hidden />
                      Switch to customer view
                    </button>
                  </form>
                ) : null}
                <Link href="/account/notifications">
                  <Bell className="size-4" aria-hidden />
                  Notifications
                  {unreadCount > 0 ? (
                    <span className="dash-notification-count" aria-hidden>
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  ) : null}
                </Link>
                <Link href="/account">
                  <ShieldCheck className="size-4" aria-hidden />
                  Account
                </Link>
                <form action={signOut}>
                  <button type="submit" className="dash-menu-signout">
                    <LogOut className="size-4" aria-hidden />
                    Sign out
                  </button>
                </form>
              </nav>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
