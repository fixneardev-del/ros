import Link from "next/link";
import { Briefcase, Menu, MessageCircle, Search, Wrench, X } from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { RosLogo } from "@/components/landing/ros-logo";

/**
 * The mobile menu uses a details element rather than state, so it opens
 * before the page hydrates and still works if the script never loads.
 */
export function LandingHeader({
  user,
  isProvider,
  hideAuthLinks,
}: {
  user: { email?: string | null } | null;
  isProvider?: boolean;
  hideAuthLinks?: boolean;
}) {
  // The admin area has its own navigation. It is not part of the public menu.
  const links = [
    { href: "/search", label: "Find help", Icon: Search },
    { href: "/post-job", label: "Post a job", Icon: Briefcase },
    { href: "/provide/apply", label: "Offer your services", Icon: Wrench },
    { href: "/community", label: "Community", Icon: MessageCircle },
  ];

  const accountLinks = user
    ? [
        { href: "/account", label: "Account" },
        { href: "/jobs", label: "My jobs" },
        ...(isProvider
          ? [{ href: "/provide", label: "Provider dashboard" }]
          : []),
      ]
    : hideAuthLinks
      ? []
      : [
          { href: "/login", label: "Log in" },
          { href: "/register", label: "Create account" },
        ];

  return (
    <header className="l-header" style={{ fontFamily: "var(--font-landing), ui-sans-serif, system-ui, sans-serif" }}>
      <div className="l-container l-header-row">
        <Link href="/" className="l-brand">
          <RosLogo />
          Repairs &amp; Other Services
        </Link>

        <nav className="l-nav" aria-label="Main">
          {links.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className="inline-flex items-center gap-2">
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="l-header-actions">
          {user ? (
            <>
              <Link href="/account">Account</Link>
              <Link href="/jobs">My jobs</Link>
              {isProvider ? (
                <Link href="/provide" className="l-btn l-btn-sm">
                  Provider dashboard
                </Link>
              ) : null}
              <form action={signOut}>
                <button type="submit" className="l-signout">
                  Sign out
                </button>
              </form>
            </>
          ) : hideAuthLinks ? null : (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/register" className="l-btn l-btn-sm">
                Create account
              </Link>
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
              {links.map(({ href, label, Icon }) => (
                <Link key={href} href={href} className="inline-flex items-center gap-2">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              ))}
              {accountLinks.map((link) => (
                <Link key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
              {user ? (
                <form action={signOut}>
                  <button type="submit" className="l-signout">
                    Sign out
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
