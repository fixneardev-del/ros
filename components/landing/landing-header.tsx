import Link from "next/link";
import type { ReactNode } from "react";
import {
  Briefcase,
  ClipboardList,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  User,
  UserPlus,
  Wrench,
  X,
} from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { RosLogo } from "@/components/landing/ros-logo";

type HeaderNavLink = {
  href: string;
  label: string;
  Icon?: ReactNode;
};

/**
 * The site header.
 *
 * One header for the whole site: the landing page, the public pages and the
 * three dashboards. It is the landing page's design, so a dashboard never
 * looks like a different product.
 *
 * The mobile menu uses a details element rather than state, so it opens
 * before the page hydrates and still works if the script never loads.
 */
export function LandingHeader({
  user,
  isProvider,
  hideAuthLinks,
  nav,
  navLabel,
  actions,
  mobileActions,
  badge,
}: {
  user: { email?: string | null } | null;
  isProvider?: boolean;
  hideAuthLinks?: boolean;
  /**
   * Replaces the navigation. Used by the dashboards.
   *
   * `undefined` keeps the public menu, `null` removes the navigation
   * altogether, which is what the admin area does: it has its own section
   * navigation below the header.
   */
  nav?: ReactNode | null;
  /** The name of the navigation landmark, for the dashboards. */
  navLabel?: string;
  /** Replaces the account links on the right. */
  actions?: ReactNode;
  /** Extra entries for the mobile menu. */
  mobileActions?: ReactNode;
  /** A small label beside the brand, such as "Admin". */
  badge?: string;
}) {
  // The admin area has its own navigation. It is not part of the public menu.
  const links: HeaderNavLink[] = [
    { href: "/search", label: "Find help", Icon: <Search className="h-4 w-4" /> },
    { href: "/post-job", label: "Post a job", Icon: <Briefcase className="h-4 w-4" /> },
    {
      href: "/provide/apply",
      label: "Offer your services",
      Icon: <Wrench className="h-4 w-4" />,
    },
    { href: "/community", label: "Community", Icon: <MessageCircle className="h-4 w-4" /> },
  ];

  // The same navigation serves the header row and the mobile menu, so the two
  // never drift apart.
  const navigation =
    nav === undefined ? (
      links.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className="inline-flex items-center gap-2">
          {Icon}
          <span>{label}</span>
        </Link>
      ))
    ) : (
      nav
    );

  const accountLinks: HeaderNavLink[] = user
    ? [
        { href: "/account", label: "Account", Icon: <User className="h-4 w-4" /> },
        { href: "/jobs", label: "My jobs", Icon: <ClipboardList className="h-4 w-4" /> },
        ...(isProvider ? [{ href: "/provide", label: "Provider dashboard", Icon: <LayoutDashboard className="h-4 w-4" /> }] : []),
      ]
    : hideAuthLinks
      ? []
      : [
          { href: "/login", label: "Log in", Icon: <LogIn className="h-4 w-4" /> },
          { href: "/register", label: "Create account", Icon: <UserPlus className="h-4 w-4" /> },
        ];

  return (
    <header className="l-header" style={{ fontFamily: "var(--font-landing), ui-sans-serif, system-ui, sans-serif" }}>
      <div className="l-container l-header-row">
        <Link
          href="/"
          className="l-brand"
          aria-label={badge ? `ROS home, ${badge}` : "ROS home"}
        >
          <RosLogo />
          {badge ? <span className="l-brand-badge">{badge}</span> : null}
        </Link>

        {navigation ? (
          <nav className="l-nav" aria-label={navLabel ?? "Main"}>
            {navigation}
          </nav>
        ) : null}

        <div className="l-header-actions">
          {actions ?? (
            <>
              {user ? (
                <>
                  <Link href="/account" className="inline-flex items-center gap-2">
                    <User className="h-4 w-4" aria-hidden="true" />
                    <span>Account</span>
                  </Link>
                  <Link href="/jobs" className="inline-flex items-center gap-2">
                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                    <span>My jobs</span>
                  </Link>
                  {isProvider ? (
                    <Link href="/provide" className="l-btn l-btn-sm inline-flex items-center gap-2">
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                      <span>Provider dashboard</span>
                    </Link>
                  ) : null}
                  <form action={signOut}>
                    <button type="submit" className="l-signout inline-flex items-center gap-2" aria-label="Sign out">
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </form>
                </>
              ) : hideAuthLinks ? null : (
                <>
                  <Link href="/login" className="inline-flex items-center gap-2">
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Log in</span>
                  </Link>
                  <Link href="/register" className="l-btn l-btn-sm inline-flex items-center gap-2">
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Create account</span>
                  </Link>
                </>
              )}
            </>
          )}
        </div>

        <details className="l-menu">
          <summary className="l-menu-button" aria-label="Menu">
            <Menu className="l-menu-icon-open size-5" aria-hidden />
            <X className="l-menu-icon-close size-5" aria-hidden />
          </summary>
          <div className="l-menu-panel">
            <nav aria-label="Mobile">
              {navigation}
              {accountLinks.map(({ href, label, Icon }) => (
                <Link key={href} href={href} className="inline-flex items-center gap-2">
                  {Icon}
                  <span>{label}</span>
                </Link>
              ))}
              {mobileActions}
              {user ? (
                <form action={signOut}>
                  <button type="submit" className="l-signout inline-flex items-center gap-2" aria-label="Sign out">
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </form>
              ) : null}
            </nav>
          </div>
        </details>
      </div>
    </header>
  );
}
